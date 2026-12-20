import React,{useEffect,useState} from 'react'
import {titles,date} from './Evidence.jsx'

export const states={OPEN:'Open',INVESTIGATING:'Investigating',RESOLVED:'Resolved',DISMISSED:'Dismissed'}
const actions={START:'Started investigation',NOTE:'Added note',RESOLVE:'Resolved',DISMISS:'Dismissed',REOPEN:'Reopened automatically'}

export default function CasePanel({payment,batch,changed,cleared=false}){
  const [record,setRecord]=useState(null)
  const [error,warn]=useState('')
  const [reload,retry]=useState(0)
  const [busy,wait]=useState(false)
  const [action,choose]=useState('NOTE')
  const [text,edit]=useState('')
  const [saved,notify]=useState('')
  useEffect(()=>{
    const ctl=new AbortController()
    warn('')
    setRecord(null)
    fetch('/api/cases?'+new URLSearchParams({payment}),{signal:ctl.signal})
      .then(r=>r.ok?r.json():Promise.reject())
      .then(data=>{if(!ctl.signal.aborted)setRecord(data)})
      .catch(()=>{if(!ctl.signal.aborted)warn('Case history unavailable.')})
    return ()=>ctl.abort()
  },[payment,reload])

  async function save(event){
    event.preventDefault()
    const operation=record.state==='OPEN'?'START':action
    wait(true); warn(''); notify('')
    try {
      const res=await fetch('/api/cases',{method:'POST',
        headers:{'X-ReconX':'local','Content-Type':'application/json'},
        body:JSON.stringify({payment,batch,revision:record.revision,action:operation,text})})
      if(!res.ok)throw Error(res.status===409?'Evidence or case status changed. Reload before continuing.':
        res.status===400?'Check the action and enter a reason or note.':'Could not save the case.')
      const data=await res.json()
      setRecord(data)
      changed(payment,data.state)
      edit('');choose('NOTE');notify(actions[operation])
    } catch(e){warn(e.message)}
    finally{wait(false)}
  }

  if(cleared&&record&&!record.history.length)return null
  const active=record?.state==='INVESTIGATING'
  return <section className="casePanel">
    <div className="line"><h2>Case management · {payment}</h2>
      {record&&<span className={'state '+record.state}>{states[record.state]}</span>}
    </div>
    {error&&<div role="alert">{error} <button onClick={()=>retry(n=>n+1)}>Reload case</button></div>}
    {!record&&!error&&<p>Loading case…</p>}
    {saved&&<p role="status">{saved}</p>}
    {record&&<>
      {record.latest!==batch?<p>Historical evidence. Select batch #{record.latest} for the latest assessment.</p>:cleared?<p>This batch cleared the payment. Earlier case actions remain available below.</p>:
        active||record.state==='OPEN'?<form onSubmit={save}>
          {active&&<label>Action<select disabled={busy} value={action} onChange={e=>{choose(e.target.value);notify('')}}>
            <option value="NOTE">Add investigation note</option>
            <option value="RESOLVE">Resolve case</option>
            <option value="DISMISS">Dismiss case</option>
          </select></label>}
          <label>{!active?'Opening note (optional)':action==='NOTE'?'Investigation note':'Reason for '+(action==='RESOLVE'?'resolution':'dismissal')}
            <textarea rows="3" disabled={busy} required={active} value={text} maxLength={2000}
              placeholder="Record the checks performed and supporting evidence. Use synthetic data only."
              onChange={e=>{edit(e.target.value);notify('')}}/>
          </label>
          <div className="line"><span>Local analyst · {text.length}/2000</span>
            <button className="primary" disabled={busy||(active&&!text.trim())}>
              {busy?'Saving…':!active?'Start investigation':action==='NOTE'?'Save note':action==='RESOLVE'?'Resolve case':'Dismiss case'}
            </button>
          </div>
        </form>:<p>Closed. New conflicting evidence can reopen this case. The original finding remains visible.</p>}
      <div className="audit"><h3>Audit history · {record.history.length}</h3>
        {!record.history.length&&<p>No case actions yet.</p>}
        {record.history.map(h=><div className="auditRow" key={h.revision}>
          <div className="line"><b>{actions[h.action]} · {h.actor}</b><time dateTime={h.recorded_at}>{date(h.recorded_at)} IST</time></div>
          {h.text&&<p>{h.text}</p>}
          <span>Batch #{h.batch} · {titles[h.finding]} · {h.rule_version} · {states[h.state]}</span>
        </div>)}
      </div>
    </>}
  </section>
}
