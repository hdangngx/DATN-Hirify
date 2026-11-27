import test from 'node:test'
import assert from 'node:assert/strict'
import { collectPages, getRecruiterMetrics, countRisks, riskLevel, paginate } from '../src/utils/dataIntegrity.js'
test('all pages rather than first 100', async () => {
  const rows = Array.from({length:201}, (_,i)=>({id:i+1}))
  const result = await collectPages(async (page,size)=>({content:rows.slice(page*size,(page+1)*size),totalPages:Math.ceil(rows.length/size),totalElements:rows.length}))
  assert.equal(result.length,201)
})
test('failed later page rejects partial total', async () => {
  await assert.rejects(collectPages(async page=>{if(page) throw Error('network');return {content:[{id:1}],totalPages:2,totalElements:2}}),/network/)
})
test('reject duplicate records', async () => {
  await assert.rejects(collectPages(async()=>({content:[{id:1}],totalPages:2,totalElements:2})),/trùng/)
})
test('stale request cannot return data', async () => {
  let active=true
  await assert.rejects(collectPages(async()=>{active=false;return [{id:1}]},{isCurrent:()=>active}),/hết hiệu lực/)
})
test('consistent recruiter metrics across all statuses', () => {
  const rows=Array.from({length:20},(_,i)=>({status:i<10?'INTERVIEW':i<15?'ACCEPTED':'PENDING'}))
  const m=getRecruiterMetrics([{status:'PUBLISHED'},{}],rows)
  assert.equal(m.publishedJobs,1);assert.equal(m.interviewRate,50);assert.equal(m.acceptedPercent,25);assert.equal(m.pendingReviews,5)
})
test('unknown is not safe; filter before pagination', () => {
  const rows=[{riskLevel:'SAFE'},{},{riskLevel:'MALICIOUS'},{riskLevel:'MALICIOUS'}]
  assert.deepEqual(countRisks(rows),{SAFE:1,SUSPICIOUS:0,MALICIOUS:2,UNKNOWN:1})
  const result=paginate(rows.filter(j=>riskLevel(j)==='MALICIOUS'),5,1)
  assert.equal(result.totalElements,2);assert.equal(result.page,1);assert.equal(result.content[0].riskLevel,'MALICIOUS')
})
