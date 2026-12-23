import React from 'react'
import {Practice} from './Demo.jsx'
import {group,chronological} from './queue.js'

export const titles={
  REJECTED:'Rejected at import',
  MATCHED:'Matched', REVERSED:'Reversed', PENDING:'Awaiting evidence',
  DUPLICATE_DEBIT:'Duplicate debit', REVERSAL_DUE:'Check reversal',
  STATUS_CONFLICT:'Status conflict', EVENT_CONFLICT:'Event conflict',
  MISSING:'Missing record', INVALID_REVERSAL:'Invalid reversal',
  AMOUNT_MISMATCH:'Amount mismatch', REFERENCE_CONFLICT:'Reference conflict'
}

export const money = n=> n==null?'—':'₹'+(BigInt(n)/100n).toLocaleString('en-IN')+'.'+String(BigInt(n)%100n).padStart(2,'0')
export const date = t=>new Date(t).toLocaleString('en-GB',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric',timeStyle:undefined,hour:'2-digit',minute:'2-digit',second:'2-digit'})
export function Badge({status}){
  return <span className={'flag '+group(status)}>{titles[status]}</span>
}

export function Evidence({id,item,inputs,version,close}){
  const ordered=chronological(item.events)
  const timed=ordered.filter(e=>e.time)
  const amounts=new Set(timed.map(e=>e.amount))
  const refs=new Set(timed.map(e=>e.rrn))
  const sourceCount=new Set(timed.map(e=>e.source)).size
  const compare=(values,agreement,difference)=>values.size>1?difference:
    sourceCount===0?'Unavailable':sourceCount===1?'One source':agreement+' · '+sourceCount+'/3 sources'
  return <section className="evidence">
    <div className="line"><h2>{id}　<Badge status={item.status}/></h2>{close&&<button onClick={close}>Close ×</button>}</div>
    <p>{item.reason}　·　Rule {version}</p>
    <div className="caseSummary">
      <div>Principal to investigate<b>{money(item.reviewPaise)}</b></div>
      <div>Event amounts<b>{compare(amounts,'Agree','Mismatch')}</b></div>
      <div>References<b>{compare(refs,'Consistent','Conflict')}</b></div>
    </div>
    <h2>Financial evidence</h2>
    <div className="proof">{['ledger','switch','network'].map(source=>{
      const file=inputs.find(i=>i.source===source)
      const events=item.events.filter(e=>e.source===source)
      const debits=events.filter(e=>e.type==='DEBIT')
      return <div key={source}>
        <b>{source.toUpperCase()} · #{file.file}</b>
        <p>{file.complete?'Complete file':'Partial file'} · {date(file.start)} – {date(file.end)} IST</p>
        {!!debits.length&&<p><b>{debits.length} {debits.length===1?'debit':'debits'} · {money(debits.reduce((n,e)=>n+BigInt(e.amount),0n))} gross</b></p>}
        {!events.length&&<p>No event in this file</p>}
        {events.map(e=>e.type==='REJECTED'?<div className="event" key={e.line}>
          <b>{e.id || 'Missing event ID'} · Line {e.line}</b>
          <div>Rejected at import · {e.detail}</div>
          <div>Excluded from financial totals</div>
        </div>:<div className="event" key={e.line}>
          <div className="line"><b>{e.id}</b><b className={amounts.size>1?'difference':''}>{money(e.amount)}</b></div>
          <div>{e.type} {e.detail}</div>
          <div className={refs.size>1?'difference':''}>RRN {e.rrn} · Line {e.line}</div>
          <div>{date(e.time)} IST</div>
        </div>)}
      </div>
    })}</div>
    <div className="line timelineHead"><h2>Transaction timeline</h2><span>India Standard Time</span></div>
    <ol className="timeline">{timed.map(e=>
      <li key={e.file+'-'+e.line}>
        <time dateTime={e.time}>{date(e.time)}</time>
        <div><b>{e.source.toUpperCase()} · {e.type.replaceAll('_',' ')} {e.detail}</b>
          <div>{e.id} · File #{e.file}, line {e.line}</div></div>
        <b>{money(e.amount)}</b>
      </li>)}</ol>
    {timed.length!==ordered.length&&<p>Rejected rows have no verified timestamp and appear only in the source evidence.</p>}
    {import.meta.env.MODE==='demo'&&close&&<Practice key={id} payment={id}/>}
  </section>
}


