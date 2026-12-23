import {DemoBanner,useExpiry} from './Demo.jsx'
import Analytics from './Analytics.jsx'
import Reconciliation from './Reconciliation.jsx'
import React, {useEffect, useState} from 'react'
import {createRoot} from 'react-dom/client'
import './style.css'
import {Landing,Guide,Glossary,Scenarios,destination} from './Showcase.jsx'
import {Playground} from './Reporting.jsx'
import Simulation from './Simulation.jsx'
const demo=import.meta.env.MODE==='demo'

const paths = {
  Reports:'M5 2h10l4 4v16H5zM9 17v-4m3 4V8m3 9v-6',
  ReversalGuard:'M3 10a9 9 0 1 1 2 8M3 4v6h6M12 7v6l4 2',
  Exceptions:'M10 3a7 7 0 1 0 0 14 7 7 0 1 0 0-14M15 15l6 6M10 7v3m0 3v.1',
  Reconciliation:'M2 6h9m4 0h7M2 12h4m4 0h12M2 18h9m4 0h7M11 4h4v4h-4zM6 10h4v4H6zM11 16h4v4h-4z',
  Overview:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  Transactions:'M3 7h17l-4-4 M21 17H4l4 4',
  Imports:'M12 16V3m-5 5 5-5 5 5M3 15v5h18v-5',
  History:'M3 10a9 9 0 1 1 2 8M3 4v6h6M12 7v6l4 2',
  Refresh:'M20 10a8 8 0 0 0-14-4L3 9m0-6v6h6M4 14a8 8 0 0 0 14 4l3-3m0 6v-6h-6',
  Accepted:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 12l3 3 5-6',
  Rejected:'M12 3 2 21h20L12 3M12 10v4m0 3v.2',
  Repeated:'M9 9h12v12H9zM5 15H3V3h12v2',
  Total:'M3 6l9-4 9 4-9 4zM3 12l9 4 9-4M3 18l9 4 9-4'
}
function Icon({name}) {
  return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>
}
const sources = ['ledger','switch','network']
const files = [...sources.map(s=>s+'.csv'),'coverage.properties']
const fmt = n=>n.toLocaleString('en-IN')
const date = t=>new Date(t).toLocaleString('en-GB',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})
const money = n=>'₹'+fmt(BigInt(n)/100n)+'.'+String(BigInt(n)%100n).padStart(2,'0')
const label = s=>s[0].toUpperCase()+s.slice(1).toLowerCase()

function Metrics({data}) {
  const {accepted,rejected,repeated,deferred}=data.stats
  const total=accepted+rejected+repeated+deferred
  const counts=sources.map(s=>data.sources.find(x=>x.source===s)?.total||0)
  const percent=n=>total?n*100/total:0
  return <>
    <div className="cards">{[['Total rows',total],['Accepted',accepted],['Repeated',repeated],['Rejected',rejected]].map(([name,value])=>
      <section key={name}><div className="line"><span>{name}</span><i><Icon name={name.split(' ')[0]}/></i></div><strong>{fmt(value)}</strong></section>)}</div>
    <div className="charts">
      <section><h2>Accepted events by source</h2>
        {sources.map((s,i)=><div className="bar" key={s}><span>{label(s)}</span><div><div style={{width:counts[i]*100/Math.max(1,...counts)+'%'}}/></div><b>{fmt(counts[i])}</b></div>)}
      </section>
      <section><h2>Import quality</h2><div className="quality">
        <div className="ring" style={{background:total?'conic-gradient(#008876 '+percent(accepted)+'%,#efa642 0 '+percent(accepted+repeated)+'%,#e15b65 0 '+percent(total-deferred)+'%,#b4bed0 0)':'#edf1f5'}}>
          <div><b>{total?percent(accepted).toFixed(1)+'%':'—'}</b>Accepted</div>
        </div>
        <div>{['Accepted','Repeated','Rejected','Deferred'].map((s,i)=><div className="legend" key={s}>{s}<b>{fmt([accepted,repeated,rejected,deferred][i])}</b></div>)}</div>
      </div></section>
    </div>
  </>
}

function Upload({done}) {
  const [picked,set]=useState({})
  const [busy,wait]=useState(false)
  const [error,warn]=useState('')
  function add(list) {
    const next={...picked}
    for(const f of list) {
      if(!files.includes(f.name)||!f.size||f.size>(f.name.endsWith('.csv')?16777216:65536))
        return warn('Select only the four named files, within the size limits.')
      next[f.name]=f
    }
    warn('')
    set(next)
  }
  async function send(){
    wait(true)
    warn('')
    try {
      const body=new FormData()
      files.forEach(name=>body.append('files',picked[name]))
      const res=await fetch('/api/imports',{method:'POST',headers:{'X-ReconX':'local'},body})
      if(!res.ok) throw Error(res.status===400?'Check CSV headers, UTF-8 encoding and coverage dates.':'Upload failed. Check the server and file sizes.')
      const result=Object.values(await res.json())
      const sum=k=>result.reduce((n,r)=>n+(r[k]||0),0)
      done(result.length? `${result.length} new files · ${sum('ACCEPTED')} accepted · ${sum('REPEATED')} repeated · ${sum('REJECTED')} rejected · ${sum('DEFERRED')} deferred`:'Already imported. No rows added.')
    } catch(e){warn(e.message); wait(false)}
  }
  return <section><h2>Import synthetic files</h2>
    <p>Select ledger.csv, switch.csv, network.csv and coverage.properties from fixtures/day3. Use synthetic data only.</p>
    <label className="drop" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();add(e.dataTransfer.files)}}>
      <Icon name="Imports"/>Drop files here or browse<input type="file" multiple accept=".csv,.properties" onChange={e=>{add(e.target.files);e.target.value=''}}/>
    </label>
    <p>16 MiB per CSV · 100,000 rows per source · 64 KiB for coverage.properties</p>
    {files.map(f=><div className="line file" key={f}>{f}{picked[f]?<button onClick={()=>{const n={...picked};delete n[f];set(n)}}>Remove · {fmt(picked[f].size)} bytes</button>:'Required'}</div>)}
    {error&&<p role="alert">{error}</p>}
    <button className="primary" disabled={busy||files.some(f=>!picked[f])} onClick={send}>{busy?'Importing…':'Import batch'}</button>
  </section>
}

function Table({view,go,rev}) {
  const [page,setPage]=useState(0),[q,search]=useState(''),[src,filter]=useState('')
  const [rows,set]=useState(null)
  const history=view==='History', detail=typeof view==='number', home=view==='Overview'
  const url=history?'imports':detail?'imports/'+view:'events'
  useEffect(()=>{
    const ctl=new AbortController()
    set(null)
    const timer=setTimeout(()=>fetch('/api/'+url+'?'+new URLSearchParams({page,q,source:src}),{signal:ctl.signal})
      .then(r=>r.ok?r.json():Promise.reject()).then(set).catch(()=>{if(!ctl.signal.aborted)set(false)}),q?200:0)
    return ()=>{clearTimeout(timer);ctl.abort()}
  },[url,page,q,src,rev])
  const headers=history?['File','Source','From (IST)','Until (IST)','Cutoff (IST)','Declared','Coverage','Accepted','Repeated','Rejected','Deferred']:
    detail?['CSV line','Event ID','Result','Reason']:['Payment ID','Event ID','Source','Reference','Time (IST)','Amount','Event']
  return <section className="table">
    <div className="line tools"><h2>{history?'Imported files':detail?'File #'+view:home?'Recent events':'Transaction events'}</h2>
      {home?<button onClick={()=>go('Transactions')}>View all →</button>:detail?<button onClick={()=>go('History')}>← All files</button>:!history&&
        <div className="line"><input aria-label="Search events" placeholder="Payment, event ID or RRN" value={q} onChange={e=>{search(e.target.value);setPage(0)}}/>
        <select aria-label="Source" value={src} onChange={e=>{filter(e.target.value);setPage(0)}}><option value="">All sources</option>{sources.map(s=><option key={s} value={s}>{label(s)}</option>)}</select></div>}
    </div>
    <div className="scroll"><table><thead><tr>{headers.map(h=><th key={h}>{h}</th>)}</tr></thead>
    <tbody>{rows&&rows.slice(0,home?5:10).map((r,i)=>{
      const values=history?[<button onClick={()=>go(r.id)}>#{r.id} ↗</button>,label(r.source),date(r.starts),date(r.ends),date(r.cutoff),r.declared_complete?'Complete':'Partial',r.complete?'Complete':'Partial',r.accepted,r.repeated,r.rejected,r.deferred]:
        detail?[r.line_no,r.event_id,r.result,r.reason||'—']:[r.payment_id,r.event_id,label(r.source),r.rrn,date(r.occurred_at),money(r.amount),<span className={'tag '+r.source}>{(r.source==='switch'?r.detail:r.event_type).replaceAll('_',' ')}</span>]
      return <tr key={i}>{values.map((v,j)=><td key={j}>{v}</td>)}</tr>
    })}</tbody></table></div>
    {!rows?.length&&<p>{rows===false?'Unable to load records. Try refreshing.':rows?'No records found.':'Loading…'}</p>}
    {!home&&<div className="pager"><button disabled={!page} onClick={()=>setPage(page-1)}>Previous</button> Page {page+1} <button disabled={!(rows?.length>10)} onClick={()=>setPage(page+1)}>Next</button></div>}
  </section>
}

function App(){
  useExpiry()
  const [view,setView]=useState(demo?'Home':'Overview'),[data,set]=useState(),[rev,refresh]=useState(0),[message,notify]=useState('')
  const active=typeof view==='number'?'History':view
  const [selection,select]=useState({page:0})
  const [initial,focusBatch]=useState(null)
  const [step,setStep]=useState(null)
  function visit(v,payment,index=null){
    notify('')
    setStep(index)
    focusBatch(payment?{payment}:null)
    if(index===0)select({page:0})
    setView(v)
    window.scrollTo(0,0)
  }
  function tour(i){visit(...destination(i),i)}
  function go(v){visit(v)}
  function open(id,filter,query){
    setStep(null)
    focusBatch({id,filter,query})
    notify('')
    setView(['Review','Pending'].includes(filter)?'Exceptions':'Reconciliation')
    window.scrollTo(0,0)
  }
  useEffect(()=>{
    let live=true
    fetch('/api/dashboard').then(r=>r.ok?r.json():Promise.reject()).then(d=>{if(live)set(d)}).catch(()=>{if(live)set(null)})
    return ()=>{live=false}
  },[rev])
  if(demo&&view==='Home')return <Landing visit={visit} tour={tour}/>
  return <div className={demo?'app showcase':'app'}>
    <aside><div className="brand"><svg width="34" height="34" viewBox="0 0 34 34"><path fill="#4be0c0" d="M0 4h10l9 13-9 13H0l9-13zM22 4h11l-9 12-5-7zM19 25l5-7 9 12H22z"/></svg>ReconX</div>
      <small>Workspace</small>
      <nav>{['Overview','Reconciliation','Exceptions','ReversalGuard','Reports','Transactions','Imports','History'].filter(v=>v!=='Imports'||import.meta.env.MODE!=='demo').map(v=><button key={v} aria-current={active===v?'page':undefined} onClick={()=>go(v)}><Icon name={v}/>{v==='Imports'?'Import files':v==='History'?'Import history':v}</button>)}</nav>
      {demo&&<div className="extraNav">
        <button onClick={()=>go('Home')}>Home</button>
        <button onClick={()=>tour(0)}>Guided tour</button>
        <button onClick={()=>go('Scenarios')}>Banking scenarios</button>
        <button onClick={()=>go('Playground')}>Verification playground</button>
        <button onClick={()=>go('Simulation')}>Case simulation</button>
      </div>}
      <footer>UPI · INR <br/>Synthetic data only</footer>
    </aside>
    <main><header className="line"><div>Workspace　/　<b>{active}</b></div><span>{data?'●  Connected':data===null?'Offline':'Connecting…'}</span></header>
    <article>{import.meta.env.MODE==='demo'&&<DemoBanner/>}
    <div className="line heading"><h1>{{Scenarios:'Banking scenarios',Simulation:'Case simulation',Playground:'Verification playground',Reports:'Financial exposure & reporting',Overview:'Payment overview',ReversalGuard:'ReversalGuard',Exceptions:'Investigation center',Reconciliation:'Three-way reconciliation',Transactions:'Transactions',Imports:'Import files',History:'Import history'}[active]}</h1>
      <div className="line">{demo&&<Glossary view={view}/>}<button className="refresh" title="Refresh data" aria-label="Refresh data" onClick={()=>refresh(x=>x+1)}><Icon name="Refresh"/></button>
      {active!=='Imports'&&data?.enabled&&<button className="primary" onClick={()=>go('Imports')}><Icon name="Imports"/>Import files</button>}</div>
    </div>
    {message&&<p role="status">{message}</p>}
    {data===null?<p role="alert">Dashboard unavailable. Start the updated Spring Boot server and refresh.</p>:data&&<>
      {view==='Overview'&&<><Analytics {...{rev,open,go,selection,select}}/><h2 className="allImports">Import operations · All files</h2><Metrics data={data}/></>}
      {['Reconciliation','Exceptions','ReversalGuard','Reports'].includes(view)?<Reconciliation reporting={view==='Reports'} guard={view==='ReversalGuard'} enabled={data.enabled} key={[view,step,initial?.payment].join('-')} exceptions={view==='Exceptions'} rev={rev} go={go} initial={demo&&initial?.payment?{...initial,id:data.samples[initial.payment]}:initial}/>:demo&&view==='Scenarios'?<Scenarios visit={visit}/>:demo&&view==='Playground'?<Playground batch={data.samples['RG-1']}/>:demo&&view==='Simulation'?<Simulation/>:view==='Imports'?data.enabled?<Upload done={msg=>{select({page:0});go('Reconciliation');notify(msg);refresh(x=>x+1)}}/>:<p>Uploads are disabled. Start the local server with reconx.ps1 serve.</p>:<Table key={view} view={view} go={go} rev={rev}/>}
    </>}
    </article></main>
    {demo&&step!==null&&<Guide index={step} tour={tour} exit={()=>setStep(null)}/>}
  </div>
}
createRoot(document.getElementById('root')).render(<App />)
