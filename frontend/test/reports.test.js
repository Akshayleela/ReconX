import test from 'node:test'
import assert from 'node:assert/strict'
import {summarize,packet,summaryCsv} from '../src/reports.js'

const events=[2,1].map(line=>({file:1,line,id:'00'+line,rrn:'SECRET',amount:'9007199254740993'}))
const cases={'007':{events,status:'DUPLICATE_DEBIT',reviewPaise:'9007199254740993'},
  A:{events:[],status:'MISSING',reviewPaise:null},B:{events:[],status:'PENDING',reviewPaise:null}}
const report={cases,inputs:[{file:2},{file:1}],version:'RX',reviewPaise:cases['007'].reviewPaise,
  reversals:{A:{estimate:null},'007':{estimate:'10000'}}}

test('unreviewed fields and free-form network details stay out of default downloads',()=>{
  const sample=structuredClone(report)
  Object.assign(sample.cases['007'].events[0],{source:'network',detail:'PRIVATE',extra:'PRIVATE'})
  const result=packet(sample,3,'007',[{revision:1,text:'PRIVATE',extra:'PRIVATE'}],false)
  assert.doesNotMatch(result,/PRIVATE/)
})

test('exact principal, separate estimates and unknowns',()=>{
  const s=summarize(report)
  assert.equal(s.principal,report.reviewPaise)
  assert.equal(s.estimate,'10000')
  assert.equal(s.unpriced,1)
  assert.equal(s.pending,1)
  assert.equal(summarize({...report,reversals:{}}).estimate,null)
  assert.throws(()=>summarize({...report,reviewPaise:'0'}))
  assert.match(summaryCsv(report,3),/9007199254740993/)
})
test('stable replay, masked references and explicit notes',()=>{
  const history=[{revision:1,text:'PRIVATE'}]
  const a=packet(report,3,'007',history,false)
  assert.doesNotMatch(a,/SECRET|PRIVATE/)
  assert.match(a,/007/)
  assert.match(packet(report,3,'007',history,true),/PRIVATE/)
  const shuffled=structuredClone(report)
  shuffled.inputs.reverse()
  shuffled.cases['007'].events.reverse()
  assert.equal(packet(shuffled,3,'007',history,false),a)
})
