import React,{useEffect,useState} from 'react'
import {Badge,money,date} from './Evidence.jsx'
import {packet,summaryCsv,summarize} from './reports.js'
import {verifySource} from './verify.js'
import {compareRows,storedRows} from './compare.js'

function Differences({diff}){
  const [page,turn]=useState(0)
  const {changes,columns,unchanged,reordered}=diff
  if(!changes.length)return <p><strong>Transaction fields match</strong> · {unchanged} records · {reordered?'Row order differs':'Formatting differences only'}</p>
  const count=kind=>changes.filter(c=>c.kind===kind).length
  const affected=changes.filter(c=>c.rrnZeroLoss).length
  return <div>
    <p><strong>Transaction differences</strong> · {count('Changed')} changed · {count('Added')} added · {count('Missing')} missing · {unchanged} unchanged</p>
    {affected>0&&<div className="different" role="status">
      <strong>Possible Excel formatting issue</strong> · {affected} {affected===1?'row':'rows'} affected
      <div>Excel may have removed leading zeros from the RRN. These references still count as mismatches.
        Check the original CSV and import the RRN column as Text before saving.</div>
    </div>}
    <div className="scroll"><table>
      <thead><tr><th>Change</th><th>Payment / event</th><th>Lines (old → new)</th><th>Field</th><th>Original</th><th>Selected</th></tr></thead>
      <tbody>{changes.slice(page*10,page*10+10).map(({kind,old,row,fields,rrnZeroLoss},idx)=>{
        const [event,payment]=(old||row).values
        return fields.map(field=>{
          const i=columns.indexOf(field)
          const show=r=>r?JSON.stringify(r.values[i]):'—'
          return <tr key={idx+'-'+field}><td>{kind}</td><td>{payment} / {event}</td>
            <td>{old?.line??'—'} → {row?.line??'—'}</td><td>{field}
              {field==='rrn'&&rrnZeroLoss&&<div className="different">Leading zeros removed</div>}</td>
            <td>{show(old)}</td><td>{show(row)}</td></tr>
        })
      })}</tbody>
    </table></div>
    {changes.length>10&&<div className="pager"><button disabled={!page} onClick={()=>turn(page-1)}>Previous</button>
      Page {page+1} of {Math.ceil(changes.length/10)}
      <button disabled={(page+1)*10>=changes.length} onClick={()=>turn(page+1)}>Next</button></div>}
  </div>
}

function SourceFile({input,report,samples}){
  const picker=React.useRef(null)
  const original=React.useRef(null)
  const [result,setResult]=useState(null)
  async function verify(event,baseline=false){
    const file=event.target.files[0]
    if(!file)return
    event.target.value=''
    await compare(file,baseline)
  }
  async function compare(file,baseline=false){
    setResult({busy:true})
    let next=baseline?result:{}
    try{
      const {bytes,...verdict}=await verifySource(file,input.sha256,true)
      if(baseline&&!verdict.match)throw Error('Original fingerprint differs. Choose the exact imported CSV.')
      if(!baseline)next={...verdict,name:file.name}
      if(next.match)return setResult(next)
      const content=new TextDecoder('utf-8',{fatal:true}).decode(bytes)
      const rows=baseline?content:storedRows(report,input)
      const candidate=baseline?result.candidate:content
      if(rows===null)return setResult({...next,candidate})
      const diff=compareRows(input.source,rows,candidate)
      setResult({...next,candidate:undefined,error:null,diff})
    }catch(error){
      setResult({...next,error:error instanceof DOMException?'Unable to read or hash this file.':error.message})
    }
  }
  return <div className="sourceCheck">
    <div className="line">
      <b>{input.source} #{input.file} · {input.complete?'Complete':'Partial'}</b>
      <input hidden ref={picker} type="file" accept=".csv,text/csv" onChange={e=>verify(e)}/>
      <input hidden ref={original} type="file" accept=".csv,text/csv" onChange={e=>verify(e,true)}/>
      <button className="primary" disabled={result?.busy} aria-label={'Verify Evidence for '+input.source}
        onClick={()=>picker.current.click()}>Verify Evidence</button>
    </div>
    {date(input.start)} – {date(input.end)} IST
    <div>Stored SHA-256 <code>{input.sha256}</code></div>
    {samples&&<div className="samples">{samples.map(([name,label,expected,text])=>
      <div key={name}><h3>{label}</h3><p>{expected}</p>
        <button disabled={result?.busy} onClick={()=>compare(new File([text],name+'.csv'))}>Try sample</button>
        <button onClick={()=>download(name+'.csv',text,'text/csv')}>Download</button>
      </div>)}</div>}
    <div role="status">
      {result?.busy&&'Checking file…'}
      {result?.error&&<>Comparison unavailable. {result.error}</>}
      {result?.hash&&<div className={result.match?'verified':'different'}>
        <strong>{result.match?'Exact match':'File differs'}</strong> · {result.name}
        <div>Selected SHA-256 <code>{result.hash}</code></div>
        {result.match&&'Transaction contents are identical.'}
        {result.candidate!==undefined&&<>
          <p>The report lacks a complete row history. Select the original CSV to verify its fingerprint and compare all rows.</p>
          <button onClick={()=>original.current.click()}>Choose original CSV</button>
        </>}
      </div>}
    </div>
    {result?.diff&&<Differences diff={result.diff}/>}
  </div>
}

export function Playground({batch}){
  const [data,set]=useState()
  useEffect(()=>{
    const ctl=new AbortController()
    Promise.all(['sample-ledger','reconciliation/'+batch].map(async key=>{
      const res=await fetch('/api/'+key,{signal:ctl.signal})
      if(!res.ok)throw Error()
      return res.json()
    })).then(set).catch(()=>{if(!ctl.signal.aborted)set(false)})
    return ()=>ctl.abort()
  },[batch])
  if(!data)return <p>{data===false?'Sample unavailable. Reload to retry.':'Loading sample ledger…'}</p>
  const [csv,report]=data
  const lines=csv.trimEnd().split(/\r?\n/)
  const samples=[
    ['original','Original ledger','Exact fingerprint match',csv],
    ['format','Extra blank line','Different bytes, same transactions',csv+'\n'],
    ['amount','Modified debit','GL71 changes from ₹250 to ₹500',csv.replace(',25000,',',50000,')],
    ['excel','Excel sample','Reference 00701 becomes 701',csv.replace(',00701,',',701,')],
    ['missing','Missing debit','GL71 is missing',[lines[0],...lines.slice(2)].join('\n')],
    ['duplicate','Duplicate debit','One extra occurrence of GL71',[...lines,lines[1]].join('\n')]
  ]
  return <section className="reports">
    <h2>Can you spot a changed payment?</h2>
    <p>Try a sample directly, or download it and select Verify Evidence. Compare the raw SHA-256 fingerprint and transaction fields below. Files stay in this browser.</p>
    <SourceFile input={report.inputs.find(i=>i.source==='ledger')} report={report} samples={samples}/>
  </section>
}

function download(name,content,type){
  const link=document.createElement('a')
  const url=URL.createObjectURL(new Blob([content],{type}))
  link.href=url
  link.download=name
  link.click()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}

function Investigation({report,batch,payment,enabled}){
  const [history,setHistory]=useState(null)
  const [failed,fail]=useState(false)
  const [notes,include]=useState(false)
  const [digest,setDigest]=useState()
  useEffect(()=>{
    if(!enabled)return
    const ctl=new AbortController()
    fetch('/api/cases?'+new URLSearchParams({payment}),{signal:ctl.signal})
      .then(r=>r.ok?r.json():Promise.reject())
      .then(data=>setHistory(data.history))
      .catch(()=>{if(!ctl.signal.aborted)fail(true)})
    return ()=>ctl.abort()
  },[payment,enabled])
  const body=packet(report,batch,payment,history,notes)
  useEffect(()=>{
    let live=true
    crypto.subtle?.digest('SHA-256',new TextEncoder().encode(body)).then(buffer=>{
      if(live)setDigest({body,hash:Array.from(new Uint8Array(buffer),b=>b.toString(16).padStart(2,'0')).join('')})
    })
    return ()=>{live=false}
  },[body])
  const f=report.cases[payment]
  return <>
    <p><Badge status={f.status}/>　{f.reason}</p>
    <p>{f.events.length} evidence rows · Review principal {money(f.reviewPaise)} · References masked · Free-form network reasons hidden</p>
    {failed?<p role="alert">Case history unavailable. Refresh before downloading.</p>:enabled?
      history?<div className="line"><span>{history.length} actions across batches · as loaded</span>
        {!!history.length&&<label><input type="checkbox" checked={notes} onChange={e=>include(e.target.checked)}/> Include unredacted notes and reasons</label>}</div>
      :<p>Loading audit history…</p>:<p>Snapshot only · local history disabled</p>}
    <div className="line"><button className="primary" disabled={enabled&&!history}
      onClick={()=>download('reconx-'+batch+'-investigation.json',body,'application/json')}>Download investigation JSON</button>
      <details><summary>Preview evidence</summary><pre>{body}</pre></details></div>
    {digest?.body===body&&(!enabled||history)&&<small>Report SHA-256 <code>{digest.hash}</code></small>}
  </>
}

export default function Reporting({report,batch,enabled,initial}){
  const [chosen,choose]=useState(initial?.payment||'')
  if(!report.inputs.every(i=>i.sha256)||!report.reversals)return <p role="alert">Restart the Day 8 API to enable reporting.</p>
  let s
  try{s=summarize(report)}catch{return <p role="alert">Unable to verify batch totals. Downloads blocked.</p>}
  const ids=Object.keys(report.cases).sort()
  const payment=chosen||ids.find(id=>report.cases[id].reviewPaise!=null)||ids[0]
  return <>
    <div className="summary">
      <div>Review principal<strong>{money(s.principal)}</strong><small>Quantified findings only</small></div>
      <div>Estimated compensation<strong>{money(s.estimate)}</strong><small>{s.unknown} with unknown eligibility</small></div>
      <div>Unquantified reviews<strong>{s.unpriced}</strong><small>Amount undetermined</small></div>
      <div>Awaiting evidence<strong>{s.pending}</strong><small>Excluded from principal</small></div>
    </div>
    <section className="reports">
      <div className="line"><h2>Financial summary · {ids.length} payments</h2>
        <button onClick={()=>download('reconx-'+batch+'-summary.csv',summaryCsv(report,batch),'text/csv;charset=utf-8')}>Download CSV · paise</button></div>
      <p>Review principal and delay estimates are separate. Neither establishes loss or entitlement.</p>
      <div className="scroll"><table><thead><tr><th>Finding</th><th>Payments</th><th>Quantified</th><th>Review principal</th></tr></thead>
        <tbody>{s.rows.map(r=><tr key={r.status}><td><Badge status={r.status}/></td><td>{r.count}</td><td>{r.priced}</td><td>{r.priced?money(r.principal):'—'}</td></tr>)}</tbody>
      </table></div>
    </section>
    {payment&&<section className="reports">
      <div className="line"><h2 id="investigation-title">Investigation report</h2>
        <select aria-label="Report payment" value={payment} onChange={e=>choose(e.target.value)}>
          {ids.map(id=><option key={id}>{id}</option>)}</select></div>
      <Investigation key={payment} {...{payment,report,batch,enabled}}/>
    </section>}
    <section className="reports"><h2>Source manifest · {report.inputs.length} files</h2>
      <p>Choose the corresponding CSV to check its exact contents. Files stay in your browser. Maximum 16 MiB.</p>
      <p>Transaction checks use event IDs and preserve duplicates. Blank lines, outer spaces in unquoted fields and equivalent timestamp offsets are ignored. Amounts are in paise.</p>
      {report.inputs.map(i=><SourceFile key={batch+'-'+i.file+'-'+i.sha256} input={i} report={report}/>)}
    </section>
  </>
}
