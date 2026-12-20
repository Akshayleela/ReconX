export const group = status => ['MATCHED','REVERSED'].includes(status)?'Cleared':status==='PENDING'?'Pending':'Review'
const ist = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'})
const time = e=>e.time?Date.parse(e.time):Infinity

export function chronological(events){
  return [...events].sort((a,b)=>time(a)-time(b)||a.source.localeCompare(b.source)||a.line-b.line)
}

export function rupees(value){
  if(!/^\d+(\.\d{1,2})?$/.test(value))return null
  const [whole,fraction='']=value.split('.')
  return BigInt(whole)*100n+BigInt(fraction.padEnd(2,'0'))
}

function largest(a,b){
  if(a.amount===b.amount)return 0
  if(a.amount===null)return 1
  if(b.amount===null)return -1
  return a.amount>b.amount?-1:1
}
const oldest=(a,b)=>(b.age??-1)-(a.age??-1)

export function queue(report){
  const cutoff=Date.parse(report.inputs[0].cutoff)
  const rows=[]
  for(const [id,item] of Object.entries(report.cases)){
    const scope=group(item.status)
    if(scope==='Cleared')continue
    const first=chronological(item.events)[0]
    rows.push({id,item,scope,
      age:first?.time?Math.floor((cutoff-time(first))/60000):null,
      day:first?.time?ist.format(time(first)):null,
      amount:item.reviewPaise==null?null:BigInt(item.reviewPaise)})
  }
  return rows.sort((a,b)=>largest(a,b)||oldest(a,b)||a.id.localeCompare(b.id))
}

export function filterRows(rows,f){
  const q=f.q?.trim().toLowerCase()
  const min=rupees(f.min),max=rupees(f.max)
  const result=rows.filter(({id,item,scope,day,amount})=>{
    if(f.scope&&scope!==f.scope||f.type&&item.status!==f.type||f.day&&day!==f.day)return false
    if(f.source&&!item.events.some(e=>e.source===f.source))return false
    if(f.price==='known'&&amount===null||f.price==='unknown'&&amount!==null)return false
    if(f.min&&(min===null||amount===null||amount<min))return false
    if(f.max&&(max===null||amount===null||amount>max))return false
    return !q||[id,...item.events.flatMap(e=>[e.id,e.rrn])].some(s=>s?.toLowerCase().includes(q))
  })
  if(f.order==='age')result.sort(oldest)
  if(f.order==='id')result.sort((a,b)=>a.id.localeCompare(b.id,'en',{numeric:true}))
  return result
}
