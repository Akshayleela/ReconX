import React,{useState,useEffect} from 'react'
import {PlayCircle,Layers3,Database,Activity,Timer,Files,Clock3,Undo2,Scale,History,FileCheck2,BookOpen,ShieldCheck,FlaskConical,Menu,X,Code2} from 'lucide-react'
import PaymentStack from './PaymentStack.jsx'
import './showcase.css'
import manrope from '../node_modules/@fontsource-variable/manrope/LICENSE?raw'
import space from '../node_modules/@fontsource-variable/space-grotesk/LICENSE?raw'
import icons from '../node_modules/lucide-react/LICENSE?raw'

const repo='https://github.com/Akshayleela/ReconX'
const cases=[
  [Files,'Duplicate debit','Two ₹250 debits, one credit. Identify the excess posting.','Reconciliation','RX-7'],
  [Clock3,'Missing reversal','A failed transfer left a debit outstanding. Check its deadline.','ReversalGuard','RG-1'],
  [Undo2,'Late reversal','The money came back. Was the return on time?','ReversalGuard','RG-3'],
  [Scale,'Conflicting amounts','Compare the ₹250 debit with the ₹260 network confirmation.','Reconciliation','RX-4'],
  [History,'Success after timeout','The switch timed out. Check for a credit before retrying.','Reconciliation','RX-10'],
  [FileCheck2,'Modified evidence','Try six sample ledgers and see exactly which fields changed.','Playground'],
  [FlaskConical,'Reopen a closed case','Make a decision, then introduce a conflicting network record.','Simulation']
]
const stages=[
 ['Understand','Trace how missing payment evidence can trigger an unnecessary second payment.'],
 ['Define','Limit scope to synthetic domestic UPI batches, integer paise and explicit cutoffs.'],
 ['Design','Keep the Java matcher independent of the analyst’s decisions and UI.'],
 ['Plan','Set daily exit checks and a 60-second processing target.'],
 ['Build','Connect Spring Boot, PostgreSQL and React with traceable source rows.'],
 ['Test','Reproduce leading-zero loss, then test that RRNs still match strictly.'],
 ['Deploy','Generate read-only demo snapshots and verify the local ZIP in Edge.'],
 ['Automate','Run integration, browser and accessibility checks with GitHub Actions.']
]
export function Scenarios({visit}){
  return <div className="scenarioGrid">{cases.map(([Icon,title,desc,view,payment])=>
    <button key={title} onClick={()=>visit(view,payment)}>
      <span><Icon size={23}/>{payment||'Interactive'}</span><b>{title}</b><span>{desc}</span>
    </button>)}</div>
}

export function Landing({visit,tour}){
  const [menu,toggle]=useState(false)
  return <main className="landing">
    <div className="shell">
      <div className="topbar">
        <div className="wordmark"><svg width="36" height="36" viewBox="0 0 34 34" aria-hidden="true"><path fill="#50efbc" d="M0 4h10l9 13-9 13H0l9-13zM22 4h11l-9 12-5-7zM19 25l5-7 9 12H22z"/></svg>ReconX</div>
        <nav aria-label="Explore" className={menu?'expanded':''} onClick={()=>toggle(false)}>
          <a href="#scenarios">Scenarios</a><a href="#method">How it works</a><a href="#results">Performance</a><a href="#engineering">Engineering</a>
        </nav>
        <a className="repo" href={repo} target="_blank" rel="noreferrer"><Code2 size={19}/> GitHub</a>
        <button className="menu" aria-expanded={menu} aria-label="Menu" onClick={()=>toggle(!menu)}>{menu?<X/>:<Menu/>}</button>
      </div>
      <div className="hero">
        <div>
          <div className="eyebrow"><span/> UPI PAYMENT RECONCILIATION</div>
          <h1>Find the gap.<br/><em>Follow the money.</em></h1>
          <p>ReconX helps bank operations teams compare ledger, switch and network records to catch duplicate debits, missing reversals and conflicting payments.</p>
          <div className="heroActions">
            <button className="launch" onClick={()=>visit('Overview')}><Layers3 size={20}/>Launch demo</button>
            <button onClick={()=>tour(0)}><PlayCircle size={20}/>Take guided tour</button>
          </div>
          <div className="safety"><ShieldCheck size={17}/> Synthetic data only · No sign-in required</div>
        </div>
        <PaymentStack/>
      </div>
      <div className="numbers">{[[Activity,'100,000','Payment attempts'],[Timer,'23.017 s','Processing time'],[Database,'300,000','Source records'],[Layers3,'3','Systems reconciled']].map(([Icon,n,label])=>
        <div key={label}><Icon/><div><b>{n}</b><span>{label}</span></div></div>)}</div>
      <div className="footnote">Local synthetic benchmark · <a href="#results">See test conditions</a></div>
      <div id="scenarios" className="block">
        <div className="eyebrow">SCENARIO EXPLORER</div><h2>Start with a payment.</h2>
        <p>Choose a case to jump straight to its evidence. The workspace contains 17 payments across two batches and a separate case simulation.</p>
        <Scenarios visit={visit}/>
      </div>
      <div id="method" className="block">
        <div className="eyebrow">HOW IT WORKS</div><h2>One payment, three perspectives.</h2>
        <div className="method">{[
          ['Ledger','What left the account?','Find the debit and any reversal linked to it.'],
          ['Switch','What did the processor see?','Check the attempt, its status and possible timeouts.'],
          ['Network','Did the payment succeed?','Compare the final outcome against the other two sources.']
        ].map(([name,q,a])=><div key={name}><span>{name}</span><h3>{q}</h3><p>{a}</p></div>)}</div>
        <p>Missing evidence can leave a payment pending. Only quantified findings contribute to review principal. An analyst still needs to establish any loss.</p>
        <button className="launch" onClick={()=>visit('Reconciliation','RX-10')}>Inspect a timeout</button>
      </div>
      <div id="results" className="block benchmark">
        <div><div className="eyebrow">PERFORMANCE & RELIABILITY</div><h2>64% less processing time.</h2>
          <p>Codex helped identify per-row database writes as the bottleneck. Writing up to 512 rows at once cut processing time across 100,000 synthetic attempts.</p>
          <p>80,000 matched · 20,000 pending · All generated labels checked. Synthetic results do not predict accuracy on bank data.</p>
        </div>
        <div className="benchChart">
          {[['Original',64.383],['Batched writes',23.512],['Repeat run',23.017]].map(([label,value])=>
            <div key={label}><div>{label}<b>{value} s</b></div><i style={{width:value/64.383*100+'%'}}/></div>)}
          <p>Windows · i7-11800H · 15.74 GiB RAM · Java 21 · PostgreSQL 17. Repeat peak sampled heap 341 MiB. Timed import and evaluation exclude commit, HTTP and rendering.</p>
        </div>
      </div>
      <div id="engineering" className="block">
        <div className="eyebrow">ENGINEERING & CODEX</div><h2>From problem to automated checks.</h2>
        <p>Codex helped develop the rules, reproduce bugs and run tests. The release checks cover 10 backend tests, 12 frontend tests and two browser tests. The demo uses precomputed results and keeps practice notes in tab memory.</p>
        <div className="journey">{stages.map(([title,desc])=><div key={title}><b>{title}</b><p>{desc}</p></div>)}</div>
        <p>Project lifecycle labels · GPT-6 as recorded in the session log. Reasoning effort was unavailable.</p>
        <div className="heroActions">
          <a href={repo+'/tree/main/evidence'} target="_blank" rel="noreferrer">Codex evidence pack</a>
          <a href={repo+'/actions'} target="_blank" rel="noreferrer">GitHub Actions</a>
          <a href={repo+'/blob/main/docs/DAY10.md'} target="_blank" rel="noreferrer">Benchmark report</a>
        </div>
        <details className="licenses"><summary>Font and icon licenses</summary><pre>{[manrope,space,icons].join('\n')}</pre></details>
      </div>
    </div>
  </main>
}

const stops=[
 ['Overview',null,'.analytics .summary','Find the exposure','The April batch has ₹1,250 to investigate. This figure excludes uncertain amounts.'],
 ['Reconciliation','RX-7','.reconCards','Read the batch','The March batch separates review, pending and cleared payments. RX-7 is open below.'],
 ['Reconciliation','RX-7','.caseSummary','Investigate RX-7','Two ₹250 debits against one credit leave ₹250 for review.'],
 ['Reconciliation','RX-7','.proof','Compare all three sources','Compare DL7 and DL7B on the ledger with the single network credit DN7.'],
 ['ReversalGuard','RG-1','.reconLink','Check an overdue reversal','RG-1 is two days late at cutoff. Its ₹200 delay estimate is separate from the ₹250 debit.'],
 ['Reports','RG-1','.reports:has(#investigation-title)','Download the evidence','Download the investigation JSON and check its SHA-256 fingerprint.'],
 ['Playground',null,'.samples','Test a modified ledger','Try the Excel sample. The missing zeros are flagged and the RRN remains a mismatch.']
]
export const destination=index=>stops[index].slice(0,2)
export function Guide({index,tour,exit}){
  const [,,selector,title,info]=stops[index]
  useEffect(()=>{
    let marked
    function show(){
      const el=document.querySelector(selector)
      if(!el||el===marked)return
      marked=el
      marked.classList.add('highlighted')
      el.scrollIntoView({block:'start'})
    }
    const observer=new MutationObserver(show)
    observer.observe(document.querySelector('article'),{childList:true,subtree:true})
    show()
    return ()=>{observer.disconnect();marked?.classList.remove('highlighted')}
  },[index,selector])
  return <div className="guide" aria-label="Guided tour" role="region">
    <div aria-live="polite"><b>{index+1} / {stops.length}　{title}</b><p>{info}</p></div>
    <div className="line"><button onClick={exit}>Skip</button><button onClick={()=>tour(0)}>Restart tour</button>
      <button disabled={!index} onClick={()=>tour(index-1)}>Previous</button>
      <button className="primary" onClick={()=>index===stops.length-1?exit():tour(index+1)}>{index===stops.length-1?'Finish':'Next'}</button>
    </div>
  </div>
}

const terms={
  'RRN':'Retrieval Reference Number. A string used to trace a payment. Leading zeros matter.',
  'Ledger':'The bank’s record of debits and linked reversals.',
  'Switch':'The processor handling a transfer attempt. A timeout can precede a successful credit.',
  'Network':'The source of the credit or failure outcome.',
  'Principal exposure':'The quantifiable amount requiring investigation. A finding alone cannot establish loss.',
  'SHA-256':'A fingerprint of the exact file bytes. A space can change it even when amounts agree.',
  'T+1':'One calendar day after the transaction date in India for this illustrative transfer rule.',
  'Cutoff':'The latest instant considered in the current snapshot. Later evidence can change a finding.'
}
export function Glossary({view}){
  const term=({Reports:'SHA-256',Playground:'SHA-256',ReversalGuard:'T+1',Transactions:'RRN',Overview:'Principal exposure',Simulation:'Cutoff'})[view]||'Ledger'
  return <details className="terms" key={view}><summary><BookOpen size={16}/> {term} · Glossary</summary>
    <dl>{[term,...Object.keys(terms).filter(k=>k!==term)].map(k=><div key={k}><dt>{k}</dt><dd>{terms[k]}</dd></div>)}</dl>
  </details>
}
