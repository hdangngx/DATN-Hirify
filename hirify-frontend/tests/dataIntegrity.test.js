import test from 'node:test'
import assert from 'node:assert/strict'
import { collectPages, getRecruiterMetrics, paginate, readPage } from '../src/utils/dataIntegrity.js'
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
test('paginate clamps out-of-range pages after filtering', () => {
  const rows = [{ id: 1, tag: 'a' }, { id: 2, tag: 'b' }, { id: 3, tag: 'b' }]
  const result = paginate(rows.filter((j) => j.tag === 'b'), 5, 1)
  assert.equal(result.totalElements, 2)
  assert.equal(result.totalPages, 2)
  assert.equal(result.page, 1)
  assert.equal(result.content[0].id, 3)
})

test('readPage supports VIA_DTO metadata and legacy flat pagination payloads', () => {
  const viaDto = readPage({
    content: Array.from({ length: 10 }, (_, i) => ({ id: i + 1 })),
    page: { size: 10, number: 0, totalElements: 25, totalPages: 3 },
  })
  assert.equal(viaDto.totalElements, 25)
  assert.equal(viaDto.totalPages, 3)
  assert.equal(viaDto.number, 0)
  assert.equal(viaDto.size, 10)
  assert.equal(viaDto.content.length, 10)

  const legacy = readPage({
    content: Array.from({ length: 5 }, (_, i) => ({ id: i + 21 })),
    totalElements: 25,
    totalPages: 3,
    number: 2,
    size: 10,
  })
  assert.equal(legacy.totalElements, 25)
  assert.equal(legacy.totalPages, 3)
  assert.equal(legacy.number, 2)
  assert.equal(legacy.content.length, 5)
})

test('25-record VIA_DTO pagination splits into 10 / 10 / 5 and filters across all pages', async () => {
  const dataset = Array.from({ length: 25 }, (_, i) => ({
    id: i + 1,
    candidateName: i === 23 ? 'Ứng viên đặc biệt trang 3' : `Ứng viên ${i + 1}`,
    status: i >= 20 ? 'INTERVIEW' : 'PENDING',
  }))

  const fetchViaDto = async (page, size) => ({
    content: dataset.slice(page * size, (page + 1) * size),
    page: {
      size,
      number: page,
      totalElements: dataset.length,
      totalPages: Math.ceil(dataset.length / size),
    },
  })

  const page1 = readPage(await fetchViaDto(0, 10))
  const page2 = readPage(await fetchViaDto(1, 10))
  const page3 = readPage(await fetchViaDto(2, 10))
  assert.equal(page1.content.length, 10)
  assert.equal(page2.content.length, 10)
  assert.equal(page3.content.length, 5)
  assert.equal(page1.totalPages, 3)
  assert.equal(page1.totalElements, 25)

  const all = await collectPages(fetchViaDto, { pageSize: 10 })
  assert.equal(all.length, 25)
  const searched = all.filter((item) => item.candidateName.includes('đặc biệt'))
  assert.equal(searched.length, 1)
  assert.equal(searched[0].id, 24)
  const filteredPage = paginate(
    all.filter((item) => item.status === 'INTERVIEW'),
    0,
    10
  )
  assert.equal(filteredPage.totalElements, 5)
  assert.equal(filteredPage.content.length, 5)
})
