const common=['event_id','payment_id','rrn','occurred_at','amount_paise','currency']
const extra={ledger:['entry_type','original_event_id'],switch:['kind','status'],network:['outcome','failure_reason']}

// ReconX accepts one physical CSV line per event. Quoted fields preserve literal spaces.
function cells(line,n){
  const fields=[]
  const token=/(?:[ \t]*"((?:[^"]|"")*)"[ \t]*|([^",]*))(?:,|$)/y
  let pos=0
  do{
    token.lastIndex=pos
    const m=token.exec(line)
    if(!m||fields.length===8)throw Error('Invalid CSV on line '+n)
    fields.push(m[1]===undefined?m[2].trim():m[1].replaceAll('""','"'))
    pos=token.lastIndex
    if(!m[0].endsWith(','))break
  }while(pos<=line.length)
  if(fields.length!==8)throw Error('Expected eight fields on line '+n)
  return fields
}

function instant(value){
  const m=/^(\d{4}-\d\d-\d\d)T([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d)(?:\.(\d{1,9}))?)?(Z|[+-]\d\d:\d\d)$/.exec(value)
  if(!m)return value
  const day=Date.parse(m[1])
  const t=Date.parse(m[1]+'T'+m[2]+':'+m[3]+':'+(m[4]||'00')+m[6])
  if(!Number.isFinite(t)||new Date(day).toISOString().slice(0,10)!==m[1])return value
  return t+'/'+(m[5]||'').padEnd(9,'0')
}

function record(values,line){
  const key=[...values]
  key[3]=instant(key[3])
  if(/^\+?\d+$/.test(key[4]))key[4]=key[4].replace(/^\+?0*(?=\d)/,'')
  return {values,line,key,signature:JSON.stringify(key)}
}

function parse(text,columns){
  const rows=[]
  let header=false
  let n=0
  for(const line of text.split(/\r\n?|\n/)){
    n++
    if(!line.trim())continue
    const values=cells(line,n)
    if(!header){
      if(values.some((v,i)=>v!==columns[i]))throw Error('Headers do not match this source.')
      header=true
      continue
    }
    if(!values[0])throw Error('Missing event ID on line '+n)
    if(rows.length>=100000)throw Error('CSV exceeds 100,000 records.')
    rows.push(record(values,n))
  }
  if(!header)throw Error('Missing CSV header.')
  return rows
}

export function storedRows(report,input){
  const rows=[]
  for(const finding of Object.values(report.cases)){
    for(const e of finding.events){
      if(e.file!==input.file)continue
      if(e.type==='REJECTED'||e.conflict)return null
      rows.push(record([e.id,e.payment,e.rrn,e.time,e.amount,'INR',e.type,e.detail],e.line))
    }
  }
  return rows.length===input.rowCount?rows.sort((a,b)=>a.line-b.line):null
}

function lostLeadingZeros(before,after){
  const removed=before.length-after.length
  return removed>0 && /^0+$/.test(before.slice(0,removed)) &&
    /^\d+$/.test(after) && before.endsWith(after)
}

export function compareRows(source,original,candidate){
  const columns=[...common,...extra[source]]
  const before=typeof original==='string'?parse(original,columns):original
  const after=parse(candidate,columns)
  const changes=[]
  function change(kind,old,row){
    const fields=columns.filter((_,i)=>!old||!row||old.key[i]!==row.key[i])
    const rrnZeroLoss=kind==='Changed' && lostLeadingZeros(old.values[2],row.values[2])
    changes.push({kind,fields,old,row,rrnZeroLoss})
  }
  // Consume identical occurrences first so duplicate IDs cannot mask an extra posting.
  const index=new Map()
  for(const r of before){
    if(!index.has(r.signature))index.set(r.signature,[])
    index.get(r.signature).push(r)
  }
  const matched=new Set(),remaining=[]
  for(const r of after){
    const same=index.get(r.signature)?.pop()
    if(same)matched.add(same)
    else remaining.push(r)
  }
  const missing=new Map()
  for(const r of before){
    if(matched.has(r))continue
    const id=r.values[0]
    if(!missing.has(id))missing.set(id,[])
    missing.get(id).push(r)
  }
  for(const row of remaining){
    const old=missing.get(row.values[0])?.pop()
    change(old?'Changed':'Added',old,row)
  }
  for(const group of missing.values())for(const old of group)change('Missing',old,null)
  const reordered=!changes.length&&before.some((r,i)=>r.signature!==after[i].signature)
  return {columns,changes,reordered,unchanged:matched.size}
}
