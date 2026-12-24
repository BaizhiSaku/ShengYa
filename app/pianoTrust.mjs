import forge from 'node-forge'
import {generateKeyPairSync,randomBytes,X509Certificate,randomInt} from 'node:crypto'
import mdns from 'multicast-dns'
import fs from 'node:fs'
import http from 'node:http'
import qr from 'qrcode-generator'

export function image(value){
 const q=qr(0,'M');q.addData(value);q.make();return q.createDataURL(5,20)
}
const pki=forge.pki
function pair(){
 const keys=generateKeyPairSync('rsa',{modulusLength:2048,publicKeyEncoding:{type:'spki',format:'pem'},privateKeyEncoding:{type:'pkcs8',format:'pem'}})
 return {pub:pki.publicKeyFromPem(keys.publicKey),priv:pki.privateKeyFromPem(keys.privateKey),pem:keys.privateKey}
}
function issue(ip){
 const ca=pair(),leaf=pair(),id=randomBytes(5).toString('hex'),name='shengya-'+id+'.local'
 function make(cn,pub,root){
  const c=pki.createCertificate()
  c.serialNumber='01'+randomBytes(15).toString('hex');c.publicKey=pub
  c.validity.notBefore=new Date(Date.now()-600000)
  c.validity.notAfter=new Date(Date.now()+(root?380:365)*86400000)
  c.setSubject([{name:'commonName',value:cn}]);c.setIssuer(root?root.subject.attributes:c.subject.attributes)
  c.setExtensions(root?[
   {name:'basicConstraints',cA:false,critical:true},{name:'keyUsage',digitalSignature:true,keyEncipherment:true,critical:true},
   {name:'extKeyUsage',serverAuth:true},{name:'subjectAltName',altNames:[{type:2,value:name},{type:7,ip}]},
   {name:'subjectKeyIdentifier'},{name:'authorityKeyIdentifier',keyIdentifier:root.generateSubjectKeyIdentifier().getBytes()}
  ]:[{name:'basicConstraints',cA:true,pathLenConstraint:0,critical:true},{name:'keyUsage',keyCertSign:true,cRLSign:true,critical:true},{name:'subjectKeyIdentifier'}])
  c.sign(ca.priv,forge.md.sha256.create());return c
 }
 // 根签名密钥只用于签发这一个叶证书，永不保存。
 const title='Shengya Piano '+id,root=make(title,ca.pub),cert=make(name,leaf.pub,root)
 return {title,name,ip,key:leaf.pem,cert:pki.certificateToPem(cert),ca:pki.certificateToPem(root),expires:+cert.validity.notAfter,port:randomInt(24000,44000),enabled:false}
}
export function vault(file,safe){
 let data=null
 if(fs.existsSync(file)){
  try{data=JSON.parse(safe.decryptString(fs.readFileSync(file)))}catch{}
 }
 function save(){
  if(!safe.isEncryptionAvailable())throw Error('无法使用系统密钥保护')
  fs.writeFileSync(file+'.new',safe.encryptString(JSON.stringify(data)));fs.renameSync(file+'.new',file)
 }
 return {get data(){return data},
  get(ip,adapter){
   if(!data||data.expires<Date.now())data=issue(ip)
   data.adapter=adapter;save();return data
  },
  pair(token){data.token=token;data.enabled=true;save()},
  enable(on){if(data){data.enabled=!!(on&&data.token);save()}},
  forget(){if(data){delete data.token;data.enabled=false;save()}}
 }
}
export function announce(name,ip){
 const bus=mdns({interface:ip,loopback:true})
 bus.on('error',()=>{})
 const answer={name,type:'A',ttl:30,flush:true,data:ip}
 bus.on('query',(q,r)=>{
  if(q.questions.some(x=>x.name.toLowerCase()===name&&['A','ANY'].includes(x.type))){
   bus.respond({id:q.id,answers:[answer]},r.port===5353?undefined:r)
  }
 })
 bus.on('ready',()=>bus.respond([answer]))
 return ()=>bus.destroy()
}
export async function onboarding(config,ip){
 const cert=new X509Certificate(config.ca)
 const path='/'+randomBytes(18).toString('hex')+'.cer'
 const server=http.createServer((req,res)=>{
  if(req.method!=='GET'||req.url!==path)return res.writeHead(404).end()
  res.writeHead(200,{'Content-Type':'application/x-x509-ca-cert','Content-Disposition':'attachment; filename="Shengya.cer"','Cache-Control':'no-store'}).end(cert.raw)
 })
 server.maxConnections=10
 await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,ip,ok)})
 const url='http://'+ip+':'+server.address().port+path
 const timer=setTimeout(close,600000)
 function close(){clearTimeout(timer);server.close();server.closeAllConnections()}
 return {close,detail:{title:config.title,fingerprint:cert.fingerprint256,certQR:image(url),expires:new Date(config.expires).toISOString().slice(0,10)}}
}
