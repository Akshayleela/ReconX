import React,{useState,useEffect} from 'react'

const session=document.querySelector('meta[name="demo-session"]')?.content
const notes=new Map()
const expiry=Date.now()+30*60*1000

export function useExpiry(){
  useEffect(()=>{
    if(!session)return
    function expire(){
      if(Date.now()>=expiry){
        notes.clear()
        location.reload()
      }
    }
    const timer=setTimeout(expire,Math.max(0,expiry-Date.now())+50)
    window.addEventListener('pageshow',expire)
    document.addEventListener('visibilitychange',expire)
    return ()=>{
      clearTimeout(timer)
      window.removeEventListener('pageshow',expire)
      document.removeEventListener('visibilitychange',expire)
    }
  },[])
}

export function DemoBanner(){
  return <section className="line demoNotice">
    <div><b>Synthetic demo · 17 payments in two batches</b>
      <p>Practice notes stay in this tab and clear on reset, reload or after 30 minutes.</p></div>
    <button className="primary" onClick={()=>{notes.clear();location.reload()}}>Reset demo</button>
  </section>
}

export function Practice({payment}){
  const key=session+'-'+payment
  const [draft,edit]=useState(notes.get(key)||'')
  const [saved,notify]=useState(false)
  if(!session)return null
  return <form className="casePanel demoNote" onSubmit={e=>{
    e.preventDefault()
    if(Date.now()>=expiry)return location.reload()
    notes.set(key,draft.trim())
    notify(true)
  }}>
    <label>Practice note · {payment}
      <textarea value={draft} maxLength={500} autoComplete="off" placeholder="Use synthetic details only" onChange={e=>{edit(e.target.value);notify(false)}}/>
    </label>
    <div className="line"><button className="primary" disabled={!draft.trim()}>Save practice note</button>
      {saved&&<span role="status">Saved in this tab only</span>}</div>
  </form>
}
