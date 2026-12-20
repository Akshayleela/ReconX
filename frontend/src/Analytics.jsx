import React, {useEffect,useState} from 'react'
import {titles,money} from './Reconciliation.jsx'

const pct=(n,d)=>d?(100*n/d).toFixed(1)+'%':'—'
const date=(t,full=false)=>new Date(t).toLocaleString('en-GB',{
  timeZone:'Asia/Kolkata',day:'numeric',month:'short',
  ...(full?{year:'numeric',hour:'2-digit',minute:'2-digit'}:{})
})
const number=n=>n.toLocaleString('en-IN')

function Trend({batches,current,choose,page,more,change}){
  return <section className="trend">
    <div className="line"><h2>Reconciliation trend</h2>
      <div className="line"><button disabled={!more} onClick={()=>change(page+1)}>← Older</button>
        <button disabled={!page} onClick={()=>change(page-1)}>Newer →</button></div></div>
    <p>Share of payments at each cutoff · IST</p>
    <div className="key"><span>Cleared</span><span>Needs review</span><span>Pending</span></div>
    {[...batches].reverse().map(b=>
      <button className="series" key={b.id} aria-pressed={b.id===current.id}
        title={date(b.cutoff,true)+' IST · '+b.cleared+' cleared, '+b.review+' review, '+b.pending+' pending'}
        onClick={()=>choose(b.id)}>
        <span>{date(b.cutoff)} <em>#{b.id}</em></span>
        <span className="track">{['cleared','review','pending'].map(k=>
          <span key={k} style={{flexGrow:b[k]}}/>)}</span>
        <b>{pct(b.cleared,b.total)}</b>
      </button>)}
    <p>Right column shows the cleared rate. Select a batch to inspect it.</p>
  </section>
}

function Exceptions({batch:b,open}){
  const types=Object.entries(b.exceptions).sort((a,b)=>b[1]-a[1])
  return <section className="exceptions">
    <div className="line"><h2>Exception breakdown</h2><button onClick={()=>open(b.id,'Review')}>Review all →</button></div>
    <p>{b.review} for review · {b.unpriced} without a reliable amount</p>
    {types.length===0&&<p>No review findings in this batch.</p>}
    {types.map(([type,count])=><button key={type} onClick={()=>open(b.id,'Review',titles[type])}>
      <span>{titles[type]}</span>
      <span className="track"><span style={{width:pct(count,b.review)}}/></span>
      <b>{number(count)}</b><span>{money(b.principalByType[type])}</span>
    </button>)}
  </section>
}

export default function Analytics({rev,open,go,selection,select}){
  const {page,id}=selection
  const [data,setData]=useState()
  useEffect(()=>{
    const ctl=new AbortController()
    setData(undefined)
    async function load(){
      const r=await fetch('/api/reconciliation/analytics?page='+page,{signal:ctl.signal})
      if(!r.ok)throw Error()
      const batches=await r.json()
      if(!ctl.signal.aborted)setData({batches,more:r.headers.get('X-Has-More')==='true'})
    }
    load().catch(()=>{if(!ctl.signal.aborted)setData(null)})
    return ()=>ctl.abort()
  },[page,rev])
  if(data===undefined)return <p role="status">Loading reconciliation analytics…</p>
  if(!data)return <p role="alert">Analytics unavailable. Check the Spring Boot server and refresh.</p>
  const {batches,more}=data
  const b=batches.find(x=>x.id===id)||batches[0]
  if(!b)return <section><h2>No batches yet</h2><button onClick={()=>go('Imports')}>Import synthetic files →</button></section>
  const choose=id=>select({page,id})
  return <div className="analytics">
    <div className="line scope">
      <select aria-label="Analytics batch" value={b.id} onChange={e=>choose(Number(e.target.value))}>
        {batches.map(x=><option key={x.id} value={x.id}>Batch #{x.id} · {date(x.cutoff,true)} IST</option>)}
      </select>
      <button onClick={()=>open(b.id)}>View {number(b.total)} payments →</button>
    </div>
    {b.complete!==3&&<div className="partial">Incomplete coverage · Only {b.complete} of 3 reports are complete. Missing evidence can lower the cleared rate.</div>}
    <div className="summary">
      <div><span>Principal to investigate</span><strong>{money(b.reviewPaise)}</strong><small>{b.review-b.unpriced} quantified cases · {b.unpriced} unpriced</small></div>
      <div><span>Gross debits</span><strong>{money(b.debits)}</strong><small>Includes excess debits</small></div>
      <div><span>Recorded reversals</span><strong>{money(b.reversals)}</strong><small>Includes unverified links</small></div>
      <div><span>Cleared rate</span><strong>{pct(b.cleared,b.total)}</strong><small>{b.cleared} of {b.total} payments</small></div>
    </div>
    <div className="split">
      <div>
        <Trend {...{batches,current:b,choose,page,more}} change={page=>select({page})}/>
        <section className="ops"><h2>Operations · Batch #{b.id}</h2>
          <div className="line">{[['Cleared',b.cleared],['Review',b.review],['Pending',b.pending]].map(([name,n])=>
            <button key={name} onClick={()=>open(b.id,name)}>{name}<b>{number(n)} ↗</b></button>)}</div>
          <div className="line"><b>{number(b.events)} source events</b><span>{b.complete}/3 reports complete</span></div>
          <p>Ledger {b.sources.ledger||0}　 Switch {b.sources.switch||0}　 Network {b.sources.network||0}</p>
        </section>
      </div>
      <Exceptions batch={b} open={open}/>
    </div>
  </div>
}
