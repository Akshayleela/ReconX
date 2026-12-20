import test from 'node:test'
import assert from 'node:assert/strict'
import {queue, chronological, rupees, filterRows} from '../src/queue.js'

const event=(id,time)=>({id,time,source:'ledger',rrn:'0007',line:2})
const a=event('DL1','2026-03-12T18:29:00Z')
const b=event('DL2','2026-03-12T18:31:00Z')
const rejected=event('L3',null)
const report={inputs:[{cutoff:'2026-03-13T00:00:00Z'}],cases:{
  P1:{status:'MATCHED',events:[a]},
  P2:{status:'PENDING',events:[b]},
  P3:{status:'REJECTED',events:[rejected]},
  P4:{status:'DUPLICATE_DEBIT',events:[b,a],reviewPaise:'25001'},
  P5:{status:'REVERSED',events:[a]}
}}
test('triage uses the snapshot cutoff and excludes cleared payments',()=>{
  const rows=queue(report)
  assert.deepEqual(rows.map(r=>r.id),['P4','P2','P3'])
  assert.equal(rows[0].age,331)
  assert.equal(rows[2].age,null)
  assert.equal(rows[0].day,'2026-03-12')
  assert.equal(rows[1].day,'2026-03-13')
  assert.deepEqual(chronological([b,rejected,a]),[a,b,rejected])
  assert.deepEqual(chronological([a,b,rejected]),[a,b,rejected])
})
test('compound filters preserve references and treat unpriced as unknown',()=>{
  const rows=queue(report)
  const ids=f=>filterRows(rows,f).map(r=>r.id)
  assert.deepEqual(ids({q:'0007',type:'DUPLICATE_DEBIT',min:'250.01',max:'250.01'}),['P4'])
  assert.deepEqual(ids({min:'0'}),['P4'])
  assert.deepEqual(ids({day:'2026-03-13'}),['P2'])
  assert.deepEqual(ids({scope:'Review',price:'unknown'}),['P3'])
  assert.deepEqual(ids({q:'dl2',source:'network'}),[])
  assert.equal(rupees('999999999999999.99'),99999999999999999n)
  assert.equal(rupees('0.001'),null)
})
