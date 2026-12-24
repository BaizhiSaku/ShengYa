import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import * as asar from '@electron/asar'
import * as re from 'resedit'
import {Resvg} from '@resvg/resvg-js'
import {flipFuses,FuseVersion,FuseV1Options as F} from '@electron/fuses'
import assert from 'node:assert/strict'
const base=import.meta.dirname,proj=fs.existsSync(path.join(base,'node_modules/electron'))?base:path.dirname(base),cache=path.join(proj,'.work','桌面构建缓存')
const j=path.join,read=f=>fs.readFileSync(f,'utf8'),parse=f=>JSON.parse(read(f))
assert(!/^c:/i.test(fs.realpathSync.native(proj)))
for(const k of ['TEMP','TMP','TMPDIR','NODE_COMPILE_CACHE','XDG_CACHE_HOME','npm_config_cache'])process.env[k]=cache
fs.mkdirSync(cache,{recursive:true})
if(fs.realpathSync.native(cache)!==cache)throw Error('缓存目录应在实际项目盘')
const version=parse(j(proj,'node_modules/electron/package.json')).version
const zipName='electron-v'+version+'-win32-x64.zip',binZip=j(cache,zipName)
const expected=parse(j(proj,'node_modules/electron/checksums.json'))[zipName]
const seven=j(proj,'node_modules/7zip-bin/win/x64/7za.exe')
const run=(cmd,args,opts={})=>execFileSync(cmd,args,{windowsHide:true,stdio:'pipe',...opts})
const sha=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex')
if(!fs.existsSync(binZip))run('curl.exe',['--fail','--location','--silent','--show-error','--retry','2','--max-time','360','-o',binZip,'https://github.com/electron/electron/releases/download/v'+version+'/'+zipName])
assert.equal(sha(binZip),expected,'electron checksum')
const tmp=fs.mkdtempSync(j(cache,'package-'))
const stage=j(tmp,'stage'),dist=j(tmp,'声芽'),res=j(dist,'resources')
const cp=(src,to)=>fs.cpSync(src,to,{recursive:true,force:false,errorOnExist:true,filter:f=>{
 const stat=fs.lstatSync(f)
 if(stat.isSymbolicLink())throw Error('不打包链接 '+f)
 return !['__pycache__','.git','Thumbs.db','desktop.ini'].includes(path.basename(f))&&!/\.pyc$/.test(f)
}})
run(seven,['x','-y','-o'+dist,binZip])
const sample=j(dist,'electron.exe'),program=j(dist,'声芽.exe')
const ex=re.NtExecutable.from(fs.readFileSync(sample),{ignoreCert:true})
const rs=re.NtExecutableResource.from(ex)
const icons=[16,24,32,48,64,128,256].map(n=>new re.Data.RawIconItem(new Resvg(read(j(base,'图标.svg')),{fitTo:{mode:'width',value:n}}).render().asPng(),n,n,32))
for(const item of re.Resource.IconGroupEntry.fromEntries(rs.entries))re.Resource.IconGroupEntry.replaceIconsForResource(rs.entries,item.id,item.lang,icons)
const product=parse(j(base,'app/package.json'))
for(const vi of re.Resource.VersionInfo.fromEntries(rs.entries)){
 for(const lang of vi.getAllLanguagesForStringValues()){
  vi.setFileVersion(product.version,lang.lang)
  vi.setProductVersion(product.version,lang.lang)
  vi.setStringValues(lang,{CompanyName:'声芽',InternalName:'Shengya',OriginalFilename:'声芽.exe',FileDescription:product.description,ProductName:product.productName,LegalCopyright:'声芽 · Music Studio'})
 }
 vi.outputToResourceEntries(rs.entries)
}
rs.outputResource(ex)
fs.writeFileSync(program,new Uint8Array(ex.generate()))
fs.unlinkSync(sample)
fs.unlinkSync(j(res,'default_app.asar'))
await flipFuses(program,{version:FuseVersion.V1,[F.RunAsNode]:false,[F.EnableNodeOptionsEnvironmentVariable]:false,[F.EnableNodeCliInspectArguments]:false,[F.OnlyLoadAppFromAsar]:true,[F.GrantFileProtocolExtraPrivileges]:false})
cp(j(base,'app'),stage)
const appFile=j(res,'app.asar')
await asar.createPackage(stage,appFile)
cp(j(base,'本地分析'),j(dist,'本地分析'))
if(fs.existsSync(j(base,'使用说明.txt')))cp(j(base,'使用说明.txt'),j(dist,'使用说明.txt'))
cp(j(base,'第三方说明.txt'),j(dist,'第三方说明.txt'))
const files=fs.readdirSync(dist,{recursive:true}).filter(t=>fs.statSync(j(dist,t)).isFile())
const manifest={version:product.version,electron:version,arch:'x64',files:files.map(t=>[t,sha(j(dist,t))])}
fs.writeFileSync(j(dist,'版本清单.json'),JSON.stringify(manifest))
fs.writeFileSync(j(cache,'本次构建.txt'),dist)
console.log('完成构建',dist,files.length)
if(process.argv.includes('--zip')){
 const pkg=j(tmp,'声芽-Windows-x64.zip')
 run(seven,['a','-tzip','-mcu=on','-mx=5',pkg,'声芽'],{cwd:tmp,timeout:450000})
 run(seven,['t',pkg],{timeout:240000})
 fs.writeFileSync(pkg+'.sha256',sha(pkg)+'  '+path.basename(pkg)+'\n')
 console.log('ZIP',pkg,fs.statSync(pkg).size)
}





