// build-demo.mjs prefixes this module with the synthetic route and asset tables.
export default {
  fetch(request){
    const {pathname,searchParams}=new URL(request.url)
    const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}
    if(request.method!=='GET')return new Response(null,{status:405,headers})
    if(pathname==='/'){
      const meta='<meta name="demo-session" content="'+crypto.randomUUID()+'">'
      return new Response(html.replace('</head>',meta+'</head>'),{headers:{...headers,'Content-Type':'text/html; charset=utf-8'}})
    }
    if(Object.hasOwn(assets,pathname)){
      const type=pathname.endsWith('.js')?'text/javascript':'text/css'
      return new Response(assets[pathname],{headers:{...headers,'Content-Type':type+'; charset=utf-8'}})
    }
    const key=pathname.slice(5)
    if(!pathname.startsWith('/api/')||!Object.hasOwn(routes,key))return new Response(null,{status:404,headers})
    let rows=routes[key]
    if(key==='events'){
      const q=(searchParams.get('q')||'').toLowerCase()
      const source=searchParams.get('source')
      rows=rows.filter(r=>(!source||r.source===source)&&
        [r.payment_id,r.event_id,r.rrn].some(v=>v.toLowerCase().includes(q)))
    }
    if(key==='events'||key.startsWith('imports')){
      const start=Math.max(0,Number(searchParams.get('page'))||0)*10
      rows=rows.slice(start,start+11)
    }
    return Response.json(rows,{headers})
  }
}
