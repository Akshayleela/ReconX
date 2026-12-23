import {createServer} from 'node:http'
import worker from './demo.mjs'

const port=Number(process.env.RECONX_DEMO_PORT||14174)
const origin='http://127.0.0.1:'+port
createServer(async(req,res)=>{
  try{
    const response=await worker.fetch(new Request(origin+req.url,{method:req.method}))
    res.writeHead(response.status,Object.fromEntries(response.headers))
    res.end(Buffer.from(await response.arrayBuffer()))
  }catch{
    res.writeHead(400).end()
  }
}).listen(port,'127.0.0.1',()=>console.log('ReconX demo running at '+origin))
