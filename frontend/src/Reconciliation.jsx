import Reporting from './Reporting.jsx'
import ReversalGuard from './ReversalGuard.jsx'
import React, {useEffect, useState} from 'react'
import {titles,money,date,Badge,Evidence} from './Evidence.jsx'
import {group} from './queue.js'
import Exceptions from './Exceptions.jsx'
import CasePanel from './CasePanel.jsx'
function Results({report,initial,batch,enabled}){
  const [filter,setFilter]=useState(initial?.filter||'All')
  const [query,setQuery]=useState(initial?.query||'')
  const [page,setPage]=useState(0)
  const [selected,select]=useState(initial?.payment||'')
  const entries=Object.entries(report.cases)
  const filters=['All','Review','Pending','Cleared']
  const counts={All:entries.length,Review:0,Pending:0,Cleared:0}
  entries.forEach(([,f])=>counts[group(f.status)]++)
  const matches=t=>t.toLowerCase().includes(query.trim().toLowerCase())
  const rows=entries.filter(([id,f])=>(filter==='All'||group(f.status)===filter)&&
    (matches(id)||matches(titles[f.status])||f.events.some(e=>matches(e.rrn)||matches(e.id))))
  function reset(){setPage(0);select('')}
  return <>
    <div className="cards reconCards">{filters.map(f=>
      <button key={f} aria-pressed={filter===f} onClick={()=>{reset();setQuery("");setFilter(f)}}>
        {f==='All'?'All payments':f==='Review'?'Needs review':f}<strong>{counts[f]}</strong>
      </button>)}</div>
    <section className="principal"><div><h2>Principal to investigate</h2>
      <div>Unreversed failed debits and identifiable excess debits only. Excludes unpriced cases.</div></div>
      <strong>{money(report.reviewPaise)}</strong>
    </section>
    {selected&&<Evidence id={selected} item={report.cases[selected]} inputs={report.inputs} version={report.version} close={()=>select('')}/>}
    {selected&&enabled&&<CasePanel key={selected} payment={selected} batch={batch}
      cleared={group(report.cases[selected].status)==='Cleared'} changed={()=>{}}/>}
    <section className="table">
      <div className="line tools"><h2>Payment findings · {rows.length}</h2>
        <input aria-label="Search findings" placeholder="Payment, reference or finding" value={query} onChange={e=>{reset();setQuery(e.target.value)}}/></div>
      <div className="scroll"><table><thead><tr>{['Payment','Finding','Ledger','Switch','Network','Review amount'].map(s=><th key={s}>{s}</th>)}</tr></thead>
      <tbody>{rows.slice(10*page,10*page+10).map(([id,f])=><tr key={id} className={selected===id?'selected':''}>
        <td><button onClick={()=>select(id)}>{id} ↗</button></td><td><Badge status={f.status}/></td>
        {['ledger','switch','network'].map(s=><td key={s}>{f.events.filter(e=>e.source===s).map(e=>
          (s==='switch'&&e.type!=='REJECTED'?e.detail:e.type).replaceAll('_',' ')).join(' + ')||'—'}</td>)}
        <td>{money(f.reviewPaise)}</td></tr>)}</tbody></table></div>
      {!rows.length&&<p>No matching payments.</p>}
      <div className="pager"><button disabled={!page} onClick={()=>{select('');setPage(page-1)}}>Previous</button>
        Page {page+1}<button disabled={(page+1)*10>=rows.length} onClick={()=>{select('');setPage(page+1)}}>Next</button></div>
    </section>
  </>
}

export default function Reconciliation({rev,go,initial,exceptions,enabled,guard,reporting}){
  const [list,setList]=useState()
  const [id,setId]=useState(initial?.id)
  const [report,setReport]=useState()
  const [error,setError]=useState(false)
  useEffect(()=>{
    let live=true
    async function load(){
      setError(false)
      setReport(null)
      async function get(path){
        const r=await fetch('/api/reconciliation'+path)
        if(!r.ok)throw Error()
        return r.json()
      }
      const batches=await get('')
      if(!live)return
      setList(batches)
      if(!batches.length)return
      const result=await get('/'+(id||batches[0].id))
      if(live)setReport(result)
    }
    load().catch(()=>{if(live)setError(true)})
    return ()=>{live=false}
  },[rev,id])
  if(error)return <p role="alert">Could not load the selected batch. Refresh to retry.</p>
  if(!list)return <p>Loading batches…</p>
  if(!list.length)return <section><h2>No linked files yet</h2><p>Import the three CSVs and coverage.properties together. Reimport older files to link them without adding duplicate events.</p><button onClick={()=>go('Imports')}>Import files →</button></section>
  return <>
    <div className="line batch"><select aria-label="Batch" value={id||list[0].id} onChange={e=>{setReport(null);setId(e.target.value)}}>
      {list.map(b=><option value={b.id} key={b.id}>Batch #{b.id} · Files {b.ledger}, {b.switch_file}, {b.network}</option>)}</select>
      {report&&<span>Cutoff {date(report.inputs[0].cutoff)} IST · {report.version}</span>}</div>
    {report?React.createElement(reporting?Reporting:guard?ReversalGuard:exceptions?Exceptions:Results,{
      batch:Number(id||list[0].id),enabled,report,initial:Number(id)===initial?.id?initial:null
    }):<p>Matching payments…</p>}
  </>
}
