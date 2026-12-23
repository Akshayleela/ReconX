import React,{useState,useEffect} from 'react'
import {Evidence} from './Evidence.jsx'

const fresh=()=>({state:'Open',late:false,history:[]})
let current=fresh()

export default function Simulation(){
  const [data,set]=useState()
  const [record,update]=useState(current)
  const [text,edit]=useState('')
  const [action,choose]=useState('Note')
  useEffect(()=>{
    const ctl=new AbortController()
    fetch('/api/simulation',{signal:ctl.signal}).then(r=>r.ok?r.json():Promise.reject())
      .then(set).catch(()=>{if(!ctl.signal.aborted)set(false)})
    return ()=>ctl.abort()
  },[])
  if(!data)return <p>{data===false?'Exercise unavailable. Reload to retry.':'Loading case…'}</p>
  const {state,history,late}=record
  const report=late?data.late:data.initial
  const item=report.cases['CASE-601']
  const active=state==='Investigating',closed=['Dismissed','Resolved'].includes(state)
  function save(next){
    current=next
    update(next)
    edit('')
    choose('Note')
  }
  function log(next,operation,detail,arrived=late){
    const entry={state:next,operation,detail,time:new Date().toLocaleTimeString(),
      finding:arrived?data.late.cases['CASE-601'].status:item.status}
    save({state:next,late:arrived,history:[entry,...history]})
  }
  return <div className="sim">
    <section>
      <div className="line"><h2>CASE-601 · {state}</h2><button onClick={()=>save(fresh())}>Restart exercise</button></div>
      <p>Practice in this tab using two synthetic snapshots. Start the investigation, save a note, then resolve or dismiss the case with a reason. Introduce the late report to see why a closed case reopens.</p>
      <div className="casePanel">
        {late?<p role="status">Automatically reopened on arrival of N602. The network confirmed ₹1,350 against a ₹1,250 debit. Check the ₹100 difference before deciding again.</p>
          :<p>Initial evidence · L601 debited ₹1,250. The switch timed out and network record N601 is pending.</p>}
        {!closed?<form onSubmit={e=>{
          e.preventDefault()
          if(active&&!text.trim())return
          log(!active||action==='Note'?'Investigating':action==='Resolve'?'Resolved':'Dismissed',active?action:'Started',text.trim())
        }}>
          {active&&<label>Decision<select value={action} onChange={e=>choose(e.target.value)}>
            <option value="Note">Add note</option><option>Resolve</option><option>Dismiss</option>
          </select></label>}
          <label>{!active?'Opening note (optional)':action==='Note'?'Investigation note':'Decision reason'}
            <textarea autoComplete="off" placeholder="Synthetic details only" maxLength={500} value={text} onChange={e=>edit(e.target.value)}/>
          </label>
          <button className="primary" disabled={active&&!text.trim()}>{!active?'Start investigation':action==='Note'?'Save note':action+' case'}</button>
        </form>:!late?<button className="primary" onClick={()=>log('Open','System reopened','N602 changed the finding from pending to amount mismatch.',true)}>Introduce late evidence</button>:<p>Exercise complete. Review the decisions below or restart to try another outcome.</p>}
      </div>
      <h3>Practice history · {history.length}</h3>
      {history.map((h,i)=><div className="auditRow" key={history.length-i}><b>{h.operation} · {h.state}</b>　{h.time} · {h.finding}<p>{h.detail}</p></div>)}
    </section>
    <Evidence id="CASE-601" item={item} inputs={report.inputs} version={report.version}/>
  </div>
}
