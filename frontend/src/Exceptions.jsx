import React, {useEffect,useMemo,useState} from 'react'
import CasePanel,{states} from './CasePanel.jsx'
import {Badge,Evidence,money,titles} from './Evidence.jsx'
import {filterRows,queue,rupees} from './queue.js'

const sources=['ledger','switch','network']
const ageText=m=>m==null?'Unknown':m<60?m+'m':Math.floor(m/60)+'h '+m%60+'m'
const pageSize=8

export default function Exceptions({report,initial,batch,enabled}){
  const [cases,setCases]=useState(null)
  const [failed,setFailed]=useState(false)
  useEffect(()=>{
    if(!enabled)return
    const ctl=new AbortController()
    fetch('/api/cases?batch='+batch,{signal:ctl.signal})
      .then(r=>r.ok?r.json():Promise.reject())
      .then(data=>setCases(new Map(data.map(row=>[row.payment,row.state]))))
      .catch(()=>{if(!ctl.signal.aborted)setFailed(true)})
    return ()=>ctl.abort()
  },[batch,enabled])
  const [f,set]=useState({scope:initial?.filter||'',type:initial?.query||''})
  const [page,turn]=useState(0)
  const [selected,select]=useState(null)
  const rows=useMemo(()=>queue(report),[report])
  const filtered=useMemo(()=>filterRows(rows,f).filter(r=>!f.state||(cases?.get(r.id)||'OPEN')===f.state),[rows,f,cases])
  const types=[...new Set(rows.map(r=>r.item.status))].sort()
  const invalid=(f.min&&rupees(f.min)==null)||(f.max&&rupees(f.max)==null)||
    (f.min&&f.max&&rupees(f.min)>rupees(f.max))
  const known=filtered.filter(row=>row.amount!==null)
  const total=known.reduce((n,row)=>n+row.amount,0n)
  function update(next){set(next);turn(0)}
  function changed(payment,state){
    setCases(prev=>new Map(prev).set(payment,state))
    if(f.state&&f.state!==state){
      const index=filterRows(rows,f).findIndex(row=>row.id===payment)
      set({...f,state:''})
      select(index)
      turn(Math.floor(index/pageSize))
    }
  }
  const field=k=>({value:f[k]||'',onChange:e=>update({...f,[k]:e.target.value})})
  function inspect(index){
    select(index)
    turn(Math.floor(index/pageSize))
    window.scrollTo(0,0)
  }
  if(selected!==null){
    const {id,item}=filtered[selected]
    return <>
      <div className="line caseNav">
        <button onClick={()=>select(null)}>← Back to queue</button>
        <div className="line">
          <button disabled={!selected} onClick={()=>inspect(selected-1)}>Previous</button>
          {selected+1} of {filtered.length}
          <button disabled={selected===filtered.length-1} onClick={()=>inspect(selected+1)}>Next</button>
        </div>
      </div>
      <Evidence id={id} item={item} inputs={report.inputs} version={report.version} close={()=>select(null)}/>
      {enabled&&<CasePanel key={id} payment={id} batch={batch} changed={changed}/>}
    </>
  }
  return <div className="queue">
    <section className="filters">
      <div className="line">
        <h2>Exception queue · {rows.length}</h2>
        <button onClick={()=>update({})}>Reset filters</button>
      </div>
      <div className="filterGrid">
        {enabled&&<label>Case status<select {...field('state')} disabled={!cases}>
          <option value="">All case statuses</option>
          {Object.entries(states).map(([value,label])=><option key={value} value={value}>{label}</option>)}
        </select></label>}
        <label>Find payment<input {...field('q')} type="search" placeholder="Payment, event ID or RRN"/></label>
        <label>Queue<select {...field('scope')}>
          <option value="">Review and pending</option><option value="Review">Needs review</option><option>Pending</option>
        </select></label>
        <label>Finding<select {...field('type')}><option value="">All findings</option>
          {types.map(t=><option key={t} value={t}>{titles[t]}</option>)}</select></label>
        <label>Evidence present<select {...field('source')}><option value="">Any source</option>
          {sources.map(s=><option key={s} value={s}>{s[0].toUpperCase()+s.slice(1)}</option>)}</select></label>
        <label>First event · IST<input type="date" {...field('day')}/></label>
        <label>Review amount<select {...field('price')}><option value="">Any amount</option>
          <option value="known">Quantified</option><option value="unknown">Unpriced</option></select></label>
        <label>Minimum ₹<input inputMode="decimal" placeholder="No minimum" {...field('min')}/></label>
        <label>Maximum ₹<input inputMode="decimal" placeholder="No maximum" {...field('max')}/></label>
      </div>
      {invalid&&<p role="alert">Use non-negative amounts with up to two decimal places. Minimum cannot exceed maximum.</p>}
    </section>
    <section className="table">
      {failed&&<p role="alert">Case statuses unavailable. Refresh to retry.</p>}
      <div className="line tools">
        <div aria-live="polite"><h2>{filtered.length} {filtered.length===1?'result':'results'} · {known.length?money(total)+' to investigate':'No quantified amount'}</h2>
          <span>{known.length} quantified · {filtered.length-known.length} unpriced</span></div>
        <select {...field('order')} aria-label="Sort exceptions"><option value="">Largest review amount</option>
          <option value="age">Oldest first</option><option value="id">Payment ID</option></select>
      </div>
      <div className="scroll"><table>
        <thead><tr>{['Payment',...(enabled?['Case status']:[]),'Finding','Review amount','Age at cutoff','Evidence present'].map(s=><th key={s}>{s}</th>)}</tr></thead>
        <tbody>{filtered.slice(page*pageSize,(page+1)*pageSize).map(({id,item,age},i)=>
          <tr key={id}>
            <td><button onClick={()=>inspect(page*pageSize+i)}>{id} ↗</button></td>
            {enabled&&<td>{cases?<span className={'state '+(cases.get(id)||'OPEN')}>{states[cases.get(id)||'OPEN']}</span>:'—'}</td>}
            <td><Badge status={item.status}/></td>
            <td>{money(item.reviewPaise)}</td><td>{ageText(age)}</td>
            <td>{sources.map(s=>{
              const events=item.events.filter(e=>e.source===s)
              const state=!events.length?'Missing':events.some(e=>e.type==='REJECTED')?'Rejected':'Present'
              return <span key={s} className={'sourceChip '+state} title={s+' · '+state}>{s[0].toUpperCase()}<span className="sr-only">{s.slice(1)} {state}</span></span>
            })}</td>
          </tr>)}</tbody>
      </table></div>
      {!filtered.length&&<p>{rows.length?'No cases match these filters.':'No exceptions in this batch.'}</p>}
      <div className="line queueFoot"><span>L Ledger · S Switch · N Network</span>
        <div className="pager"><button disabled={!page} onClick={()=>turn(page-1)}>Previous</button>
          Page {page+1} <button disabled={(page+1)*pageSize>=filtered.length} onClick={()=>turn(page+1)}>Next</button></div>
      </div>
    </section>
  </div>
}
