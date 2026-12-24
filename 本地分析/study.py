import sys,json,os,math
from pathlib import Path
import numpy as np
import soundfile as sf
import soxr,mido
import onnxruntime as ort
base=Path(__file__).resolve().parent
folder=Path(sys.argv[1])
src=folder/sys.argv[2]
def status(stage,done=0,total=0):
 print(json.dumps(dict(stage=stage,done=done,total=total)),flush=True)
def save(obj):
 tmp=folder/'result.tmp'
 tmp.write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':')),encoding='utf8')
 os.replace(tmp,folder/'result.json')
def model(name):
 opt=ort.SessionOptions()
 opt.intra_op_num_threads=4
 opt.inter_op_num_threads=1
 opt.log_severity_level=3
 return ort.InferenceSession(str(base/'models'/name),opt,providers=['CPUExecutionProvider'])
def midi():
 m=mido.MidiFile(str(src),clip=True)
 if m.type==2 or m.ticks_per_beat<=0:raise ValueError('MIDI_TIMING')
 ppq=m.ticks_per_beat
 tracks=[];tempos={0:500000};meters={0:[4,4]};last=0
 for ix,tr in enumerate(m.tracks):
  tick=0;opened={};rows={};programs={};name=''
  for msg in tr:
   tick+=msg.time
   if msg.type=='track_name':
    name=msg.name[:100]
    for codec in ('utf8','gb18030','shift_jis'):
     try:name=name.encode('latin1').decode(codec);break
     except UnicodeError:pass
   elif msg.type=='set_tempo' and msg.tempo:tempos[tick]=msg.tempo
   elif msg.type=='time_signature':meters[tick]=[msg.numerator,msg.denominator]
   elif msg.type=='program_change':programs[msg.channel]=msg.program
   elif msg.type in ('note_off','note_on'):
    key=(msg.channel,msg.note)
    if key in opened:
     start,vel=opened.pop(key)
     rows.setdefault(msg.channel,[]).append([msg.note,start,max(1,tick-start),vel])
    if msg.type=='note_on' and msg.velocity:opened[key]=(tick,msg.velocity)
  last=max(tick,last)
  for ch,notes in rows.items():
   tracks.append(dict(name=(name or '音轨 '+str(ix+1))+(' · CH'+str(ch+1) if len(rows)>1 else ''),channel=ch+1,program=programs.get(ch),notes=notes,drum=ch==9))
 if not tracks:raise ValueError('EMPTY_MIDI')
 points=sorted(tempos);times=[0.]
 for i in range(1,len(points)):times.append(times[-1]+(points[i]-points[i-1])*tempos[points[i-1]]/ppq/1e6)
 import bisect
 def sec(t):
  i=bisect.bisect_right(points,t)-1
  return times[i]+(t-points[i])*tempos[points[i]]/ppq/1e6
 for tr in tracks:
  tr['notes']=[[n,round(sec(t),5),round(sec(t+d)-sec(t),5),v,round(t/ppq,5),round(d/ppq,5)] for n,t,d,v in sorted(tr['notes'],key=lambda r:r[1])]
 save(dict(type='midi',tracks=tracks,duration=sec(last),bpm=round(6e7/tempos[0],3),meter=meters[0],tempoMap=[[round(k/ppq,5),round(6e7/tempos[k],4)] for k in points],meterMap=[[round(k/ppq,5),v] for k,v in sorted(meters.items())],ppq=ppq))
def waveform(x):
 return [round(float(v),4) for v in np.max(np.abs(np.pad(x,(0,(-len(x))%1000)).reshape(1000,-1)),axis=1)]
def rhythm(y,sr):
 # Onset strength from positive changes in energy in short windows.
 frames=y[:len(y)//441*441].reshape(-1,441)
 env=np.sqrt(np.mean(frames**2,1))
 attack=np.maximum(0,np.diff(env,prepend=0))
 if len(env)<250 or np.max(attack)<.0005:return None,[]
 v=attack-attack.mean()
 size=1<<(2*len(v)-1).bit_length()
 ac=np.fft.irfft(abs(np.fft.rfft(v,size))**2,size)[:111]
 lo,hi=31,110
 p=int(lo+np.argmax(ac[lo:hi]))
 peaks=np.where((attack[1:-1]>attack[:-2])&(attack[1:-1]>=attack[2:])&(attack[1:-1]>max(.001,attack.mean()*2)))[0]+1
 hits=[]
 for t in peaks:
  if not hits or t/100-hits[-1][1]>.085:hits.append([36,round(t/100,3),.08,min(127,int(55+attack[t]*220))])
 return (round(6000/p,1) if ac[p]>max(1e-10,ac[0]*.045) else None),hits
def transcribe(ortsession,x):
 y=soxr.resample(x,44100,22050)
 if len(y)<1200 or abs(y).max()<.001:return []
 y=y/max(.1,float(abs(y).max()))
 frames=[];ons=[]
 # 172 model frames per window, trim 15 frames from both edges.
 step=142*256
 y=np.pad(y,(15*256,43844))
 for i in range(0,len(y)-43844,step):
  part=y[i:i+43844][None,:,None].astype('float32')
  prob,on=ortsession.run(['StatefulPartitionedCall:1','StatefulPartitionedCall:2'],{'serving_default_input_2:0':part})
  frames.append(prob[0,15:-15]);ons.append(on[0,15:-15])
 f=np.concatenate(frames);o=np.concatenate(ons);result=[]
 end=min(len(f),math.ceil((len(y)-43844-15*256)/256))
 for j in range(88):
  a=f[:end,j];b=o[:end,j]
  candidates=np.where((b>.45)&(b>=np.roll(b,1))&(b>np.roll(b,-1)))[0]
  starts=np.where((a>.37)&(np.r_[0,a[:-1]]<=.37))[0]
  startPoints=sorted(set([int(v) for v in candidates]+[int(v) for v in starts if not np.any(b[max(0,v-4):v+5]>.45)]))
  for idx,t in enumerate(startPoints):
   limit=startPoints[idx+1] if idx+1<len(startPoints) else end
   u=t;gap=0
   while u<limit:
    gap=gap+1 if a[u]<.24 else 0
    u+=1
    if gap>=6:break
   u-=gap
   if u-t>=7:
    result.append([j+21,round(t*256/22050,4),round((u-t)*256/22050,4),max(30,min(122,int(np.mean(a[t:u])*125)))])
 return sorted(result,key=lambda x:x[1])
def aac():
 import av
 tmp=folder/'aac.wav'
 with av.open(str(src),format='mov',options={'protocol_whitelist':'file'}) as container:
  if not container.streams.audio:raise ValueError('UNSUPPORTED')
  converter=av.AudioResampler(format='fltp',layout='stereo',rate=44100)
  frames=0
  with sf.SoundFile(str(tmp),'w',44100,2,subtype='PCM_16') as file:
   for frame in container.decode(audio=0):
    for f in converter.resample(frame):
     frames+=f.samples
     if frames>900*44100:raise ValueError('LIMIT')
     file.write(f.to_ndarray().T)
   for f in converter.resample(None):file.write(f.to_ndarray().T)
 return tmp
def audio():
 global src
 if src.suffix=='.m4a':src=aac()
 meta=sf.info(str(src))
 if meta.duration>900 or meta.channels>8 or meta.duration<=0 or meta.samplerate>192000:raise ValueError('LIMIT')
 x,sr=sf.read(str(src),dtype='float32',always_2d=True)
 if not np.isfinite(x).all():raise ValueError('UNSUPPORTED')
 if x.shape[1]==1:x=np.repeat(x,2,axis=1)
 x=soxr.resample(x[:,:2],sr,44100) if sr!=44100 else x[:,:2]
 n=len(x);mono=x.mean(1)
 bpm,_=rhythm(mono,44100)
 data=dict(type='audio',rate=sr,channels=meta.channels,encoding=meta.subtype,duration=meta.duration,wave=waveform(mono),bpm=bpm,tracks=[])
 if sys.argv[3]=='info':
  save(data);return
 status('转写原曲中的音高')
 bp=model('basic.onnx')
 data['tracks'].append(dict(name='混合音频 · 参考音高',notes=transcribe(bp,mono)))
 if sys.argv[3]=='pitch':
  save(data);return
 status('加载四声部分离模型')
 dem=model('demucs.onnx')
 length=343980;overlap=85995;stride=length-overlap
 count=max(1,math.ceil((n-overlap)/stride));fade=np.linspace(0,1,overlap,dtype=np.float32)
 names=['drums','bass','other','vocals']
 avg=float(mono.mean());std=max(.0001,float(mono.std()))
 files=[sf.SoundFile(str(folder/(k+'.wav')),mode='w',samplerate=44100,channels=2,subtype='PCM_16') for k in names]
 previous=None
 try:
  for k in range(count):
   status('分离人声、鼓、贝斯与其他伴奏',k,count)
   offset=k*stride
   chunk=(x[offset:offset+length]-avg)/std
   if len(chunk)<length:chunk=np.pad(chunk,((0,length-len(chunk)),(0,0)))
   pred=dem.run(None,{'mix':np.ascontiguousarray(chunk.T[None],dtype='float32')})[0][0].transpose(0,2,1)*std+avg/4
   if not np.isfinite(pred).all():raise ValueError('INFERENCE')
   if previous is not None:pred[:,:overlap]=pred[:,:overlap]*fade[:,None]+previous*(1-fade[:,None])
   previous=pred[:,stride:].copy()
   size=min(n-offset,length if k==count-1 else stride)
   for i,w in enumerate(files):w.write(pred[i,:size])
  status('分离完成',count,count)
 finally:
  for w in files:w.close()
 del dem
 for i,k in enumerate(names):
  status('提取各声部的音符和节奏',i,4)
  a=sf.read(str(folder/(k+'.wav')),dtype='float32',always_2d=True)[0].mean(1)
  if np.std(a)<max(1e-7,std*.005):notes=[]
  elif not i:
   speed,notes=rhythm(a,44100)
   if speed:data['drumBpm']=speed
  else:notes=transcribe(bp,a)
  data['tracks'].append(dict(name=['鼓 · 击打位置','贝斯','其他伴奏','人声'][i],stem=k,level=round(float(np.std(a)/std),4),wave=waveform(a),notes=notes,drum=i==0))
 save(data)
try:
 status('读取文件')
 if src.suffix in ('.mid','.midi'):midi()
 else:audio()
 status('完成')
except Exception as error:
 print(str(error)[:350],file=sys.stderr);sys.exit(1)



