import {readFileSync,readdirSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const read=path=>readFileSync(path,'utf8')
const root='frontend/dist-demo'
const html=read(root+'/index.html')
const assets={}
for(const name of readdirSync(root+'/assets')){
  if(!/^[\w-]+\.(js|css)$/.test(name))throw Error('Unexpected demo asset')
  assets['/assets/'+name]=read(root+'/assets/'+name)
}
const routes=JSON.parse(read('backend/target/demo.json'))
if(routes.dashboard.enabled!==false||routes.reconciliation.length!==2||
   Object.keys(routes).some(k=>! /^(simulation|dashboard|events|imports(\/\d+)?|reconciliation(\/(analytics|\d+))?)$/.test(k)))
  throw Error('Unexpected demo routes')
const {createHash}=await import('node:crypto')
routes.dashboard.samples={}
for(const {id} of routes.reconciliation){
  const report=routes['reconciliation/'+id]
  for(const payment of Object.keys(report.cases))routes.dashboard.samples[payment]=id
  if(report.cases['RG-1']){
    const bytes=readFileSync('fixtures/day7/ledger.csv')
    if(createHash('sha256').update(bytes).digest('hex')!==report.inputs.find(i=>i.source==='ledger').sha256)
      throw Error('Sample CSV does not match stored evidence')
    routes['sample-ledger']=bytes.toString('utf8')
  }
}
const code='const {html,assets,routes}='+JSON.stringify({html,assets,routes})+';\n'+read('release/worker.mjs')
const out=resolve('backend/target/release')
mkdirSync(out,{recursive:true})
writeFileSync(out+'/demo.mjs',code)
