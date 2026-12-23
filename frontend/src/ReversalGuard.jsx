import React,{useState} from 'react'
import {Evidence,money} from './Evidence.jsx'
import CasePanel from './CasePanel.jsx'

const labels={
  OVERDUE:'Overdue',DUE_TODAY:'Due at cutoff',UPCOMING:'Upcoming',
  LATE_RETURN:'Returned late',ON_TIME:'Returned on time',UNKNOWN:'Eligibility unknown'
}
const order=Object.keys(labels)
const day=d=>d?new Date(d+'T00:00:00Z').toLocaleDateString('en-GB',
  {day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}):'—'

export default function ReversalGuard({report,batch,enabled,initial}){
  const [status,filter]=useState('')
  const [selected,select]=useState(initial?.payment||'')
  const [page,turn]=useState(0)
  if(!report.reversals)return <p role="alert">Restart the backend with the Day 7 build.</p>
  const all=Object.entries(report.reversals)
  const count=s=>all.filter(([,r])=>r.status===s).length
  const rows=all.filter(([,r])=>!status||r.status===status)
    .sort(([,a],[,b])=>order.indexOf(a.status)-order.indexOf(b.status)||b.daysLate-a.daysLate)
  const known=all.filter(([,r])=>r.estimate!=null)
  const estimate=known.reduce((n,[,r])=>n+BigInt(r.estimate),0n)
  const chosen=report.reversals[selected]
  const item=report.cases[selected]
  function close(){select('')}
  return <>
    <div className="summary">
      <div>Estimated compensation<strong>{known.length?money(estimate):'—'}</strong><small>Batch total · separate from principal</small></div>
      <div>Open and overdue<strong>{count('OVERDUE')}</strong><small>Escalate for review</small></div>
      <div>Returned late<strong>{count('LATE_RETURN')}</strong><small>Check compensation</small></div>
      <div>Eligibility unknown<strong>{count('UNKNOWN')}</strong><small>Excluded from estimate</small></div>
    </div>
    <p>Illustrative domestic UPI checks at the batch cutoff in IST. <a className="underline" href="https://rbi.org.in/commonman/Upload/English/Notification/PDFs/NT6720092019.pdf#page=4" target="_blank" rel="noreferrer">RBI 2019 baseline, section 4</a>. Verify eligibility before acting.</p>
    {chosen?<div>
      <section className="reconLink">
        <div className="line"><h2>{selected} · {labels[chosen.status]}</h2><button onClick={close}>← All reversals</button></div>
        <p>{chosen.reason}</p>
        <b>{chosen.rule} · {chosen.kind}</b>
        {chosen.deadline&&<p>Deadline {day(chosen.deadline)} · {chosen.returned?'Returned '+day(chosen.returned):'Open at cutoff'} · {chosen.daysLate} days late × ₹100 = {money(chosen.estimate)}</p>}
      </section>
      <Evidence id={selected} item={item} inputs={report.inputs} version={report.version} close={close}/>
      {enabled&&<CasePanel key={selected} payment={selected} batch={batch} changed={()=>{}} cleared={item.status==='REVERSED'}/>}
    </div>:<section className="table">
      <div className="line tools"><h2>Reversal monitoring · {rows.length}</h2>
        <select aria-label="Reversal status" value={status} onChange={e=>{filter(e.target.value);turn(0)}}>
          <option value="">All statuses</option>{order.map(s=><option key={s} value={s}>{labels[s]} ({count(s)})</option>)}
        </select>
      </div>
      <div className="scroll"><table><thead><tr>{['Payment','Status','Type','Deadline','Days late','Estimate'].map(h=><th key={h}>{h}</th>)}</tr></thead>
        <tbody>{rows.slice(page*10,page*10+10).map(([id,r])=><tr key={id}>
          <td><button onClick={()=>select(id)}>{id} ↗</button></td>
          <td><span className={'flag '+(r.daysLate?'Review':r.returned?'Cleared':'Pending')}>{labels[r.status]}</span></td>
          <td>{r.kind}</td><td>{day(r.deadline)}</td><td>{r.deadline?r.daysLate:'—'}</td><td>{money(r.estimate)}</td>
        </tr>)}</tbody>
      </table></div>
      {!rows.length&&<p>No matching reversals in this batch.</p>}
      <div className="pager"><button disabled={!page} onClick={()=>turn(page-1)}>Previous</button> Page {page+1}
        <button disabled={(page+1)*10>=rows.length} onClick={()=>turn(page+1)}>Next</button></div>
    </section>}
  </>
}
