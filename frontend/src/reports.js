import {group} from './queue.js'

export function summarize(report){
  const buckets=new Map()
  let principal=0n, estimate=null, unpriced=0, pending=0, unknown=0
  for(const [id,f] of Object.entries(report.cases)){
    const row=buckets.get(f.status)??{status:f.status,count:0,priced:0,principal:'0'}
    row.count++
    if(group(f.status)==='Pending')pending++
    if(f.reviewPaise!=null){
      row.priced++
      row.principal=String(BigInt(row.principal)+BigInt(f.reviewPaise))
      principal+=BigInt(f.reviewPaise)
    }else if(group(f.status)==='Review')unpriced++
    const guard=Object.hasOwn(report.reversals,id)?report.reversals[id]:null
    if(guard?.estimate!=null)estimate=(estimate??0n)+BigInt(guard.estimate)
    else if(guard)unknown++
    buckets.set(f.status,row)
  }
  if(String(principal)!==report.reviewPaise)throw Error('Batch total mismatch')
  return {principal:String(principal),estimate:estimate?.toString()??null,unpriced,pending,unknown,
    rows:[...buckets.keys()].sort().map(key=>buckets.get(key))}
}

export function summaryCsv(report,batch){
  const s=summarize(report)
  const rows=[['batch','rule','cutoff_utc','finding','payments','quantified','review_paise','estimated_compensation_paise','unknown_estimates']]
  const prefix=[batch,report.version,report.inputs[0].cutoff]
  for(const r of s.rows)rows.push([...prefix,r.status,r.count,r.priced,r.priced?r.principal:null,null,null])
  rows.push([...prefix,'TOTAL',Object.keys(report.cases).length,s.rows.reduce((n,r)=>n+r.priced,0),s.principal,s.estimate,s.unknown])
  function cell(value){
    const str=String(value??'')
    return '"'+(/^\s*[=+@-]/.test(str)?"'":'')+str.replaceAll('"','""')+'"'
  }
  return rows.map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n'
}

export function packet(report,batch,payment,history,notes){
  const {events,...finding}=report.cases[payment]
  const refs=new Map()
  const networkCodes=new Set(['UNCREDITABLE_EXTERNAL','MERCHANT_NO_CONFIRMATION_EXTERNAL','NOT_CREDITED','UNKNOWN'])
  const evidence=[...events].sort((a,b)=>a.file-b.file||a.line-b.line).map(event=>{
    const {file,line,id,payment,source,time,amount,type,detail,conflict,rrn}=event
    if(rrn&&!refs.has(rrn))refs.set(rrn,'ref-'+(refs.size+1))
    const redact=source==='network'&&type!=='REJECTED'&&detail&&!networkCodes.has(detail)
    return {file,line,id,payment,source,time,amount,type,detail:redact?'[redacted]':detail,
      conflict,reference:refs.get(rrn)??null}
  })
  const calculation=finding.reviewPaise==null?null:finding.status==='DUPLICATE_DEBIT'
    ?'Unit debit × (distinct debits − linked reversals − one confirmed credit)'
    :'Unreversed debit following network failure'
  return JSON.stringify({
    format:'ReconX investigation 1',batch,payment,rule:report.version,
    amounts:'INR paise. Review principal and delay estimates are separate. Neither establishes loss or entitlement.',
    inputs:[...report.inputs].sort((a,b)=>a.file-b.file),
    finding,calculation,evidence,
    reversal:Object.hasOwn(report.reversals,payment)?report.reversals[payment]:null,
    analystHistoryAcrossBatches:history==null?null:[...history].sort((a,b)=>a.revision-b.revision)
      .map(({revision,batch,recorded_at,actor,action,state,finding,rule_version,text})=>
        ({revision,batch,recorded_at,actor,action,state,finding,rule_version,text:notes?text:undefined}))
  },null,2)+'\n'
}
