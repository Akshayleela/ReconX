import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {verifySource} from '../src/verify.js'
import {compareRows,storedRows} from '../src/compare.js'

test('require the original when report rows were collapsed or rejected',()=>{
  const e={file:1,line:2,id:'A',payment:'P1',rrn:'007',type:'TRANSFER',detail:'FAILED',
    amount:'9007199254740993',time:'2026-04-10T18:29:00Z'}
  const report={cases:{P1:{events:[e]}}}
  const input={file:1,rowCount:1}
  assert.equal(compareRows('switch',storedRows(report,input),csv(a)).changes.length,0)
  assert.equal(storedRows(report,{...input,rowCount:2}),null)
  e.type='REJECTED'
  assert.equal(storedRows(report,input),null)
})

test('quoted commas, escaped quotes and internal spaces remain significant',()=>{
  const quoted=a.replace('P1','"P, ""1"""')
  assert.equal(compareRows('switch',csv(quoted),csv(quoted)).changes.length,0)
  assert.deepEqual(diff(a.replace('P1','P 1'),b).changes[0].fields,['payment_id'])
  assert.throws(()=>diff(a.replace('P1','"P1')))
})

const header='event_id,payment_id,rrn,occurred_at,amount_paise,currency,kind,status'
const a='A,P1,007,2026-04-10T23:59:00+05:30,9007199254740993,INR,TRANSFER,FAILED'
const b=a.replace('A,P1','B,P2')
const csv=(...rows)=>[header,...rows].join('\n')
const diff=(...rows)=>compareRows('switch',csv(a,b),csv(...rows))

test('warn only for numeric RRN prefix zero loss and retain strict differences',()=>{
  for(const [before,after,warn] of [
    ['00701','701',true],['00701','0701',true],['000','0',true],
    ['009007199254740993','9007199254740993',true],
    ['00701','702',false],['701','00701',false],['00A','A',false],
    ['00701','',false],['0701','071',false]
  ]){
    const original=a.replace('007,',before+',')
    const selected=a.replace('007,',after+',').replace('FAILED','SUCCESS')
    const result=compareRows('switch',csv(original,b),csv(b,selected))
    assert.equal(result.unchanged,1)
    const [change]=result.changes
    assert.equal(change.kind,'Changed')
    assert.deepEqual(change.fields,['rrn','status'])
    assert.equal(change.rrnZeroLoss,warn)
  }
  assert.deepEqual(diff(a.replace('007,','7,'),b).changes[0].fields,['rrn'])
})

test('formatting, replay and order preserve all records',()=>{
  assert.equal(diff(a,b).changes.length,0)
  assert.equal(diff('',a.replace('FAILED','"FAILED"'),b+'  ').changes.length,0)
  assert.equal(diff(b,a.replace('23:59:00+05:30','18:29:00Z')).reordered,true)
})

test('exact paise, references, statuses, added and missing events',()=>{
  const changed=a.replace('007,','7,').replace('993,','994,').replace('FAILED','SUCCESS')
  const result=diff(changed,b.replace('B,','C,'))
  assert.deepEqual(result.changes.map(c=>c.kind).sort(),['Added','Changed','Missing'])
  assert.deepEqual(result.changes.find(c=>c.kind==='Changed').fields,['rrn','amount_paise','status'])
  assert.equal(diff(a,b,a).changes[0].kind,'Added')
  assert.equal(compareRows('switch',csv(a,b,a),csv(b,a)).changes[0].kind,'Missing')
  assert.throws(()=>diff('invalid'))
  assert.throws(()=>compareRows('ledger',csv(a),csv(a)))
})

test('compare original bytes independently of name',async()=>{
  const csv='id,paise\n007,25000\n'
  const expected=createHash('sha256').update(csv).digest('hex')
  for(const content of [csv,csv+' ',csv.replaceAll('\n','\r\n'),csv.replace('25000','25001')]){
    const result=await verifySource(new File([content],'renamed.csv'),expected)
    assert.equal(result.match,content===csv)
  }
})

test('invalid manifest and oversized input cannot produce a verdict',async()=>{
  await assert.rejects(verifySource(new Blob(),''),/fingerprint/)
  await assert.rejects(verifySource({size:16777217},'a'.repeat(64)),/16 MiB/)
})
