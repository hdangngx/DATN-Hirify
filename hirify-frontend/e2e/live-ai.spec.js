import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import { register, sql, call, unwrap, password, company, jobData, upload } from './helpers.js'

test('AI-LIVE real Gemini Chat, CV Parsing and Matching compared with no-key control', async ({ request }) => {
  test.skip(process.env.E2E_LIVE_AI !== '1', 'Opt in with E2E_LIVE_AI=1 and a Gemini key; never treat skipped AI as PASS')
  test.setTimeout(180000)
  const actor = await register(request, 'live-ai')
  const recruiter = await register(request, 'live-recruiter', 'ROLE_RECRUITER')
  let admin = await register(request, 'live-admin')
  sql(`UPDATE users SET role_id=(SELECT id FROM roles WHERE name='ROLE_ADMIN') WHERE email='${admin.email}'`)
  admin = await call(request, 'POST', '/auth/login', null, { email: admin.email, password })
  const companyId = await company(request, recruiter, admin, 'P27E Live AI Company')
  const job = unwrap(await call(request, 'POST', `/recruiter/companies/${companyId}/jobs`, recruiter, jobData('P27E Live AI Java Engineer')))
  await call(request, 'PATCH', `/admin/jobs/${job.id}/approve`, admin)
  await call(request, 'PUT', '/candidate/profile', actor, { fullName: 'P27E Synthetic Candidate', headline: 'Java Developer', experienceYears: 2, location: 'Hà Nội', summary: 'Java Spring Boot PostgreSQL. Built REST services.' })
  const uploaded = await upload(request, actor)
  expect(uploaded.status()).toBe(200)
  const resume = unwrap(await uploaded.json())
  const live = async (method, path, data) => {
    const response = await request.fetch(`${process.env.E2E_LIVE_API_URL}/api/v1${path}`, { method, data, headers: { Authorization: `Bearer ${actor.accessToken}` }, timeout: 90000 })
    const body = await response.json()
    expect(response.status(), JSON.stringify(body)).toBe(200)
    return unwrap(body)
  }
  const evidence = {}
  await test.step('LIVE-CHAT response persisted, no config/fallback warning', async () => {
    const chat = await live('POST', '/chat/message', { message: 'Give two concise interview tips for a Java developer.' })
    expect(chat.reply.length).toBeGreaterThan(30)
    expect(chat.reply).not.toMatch(/Chưa cấu hình|không thể kết nối|không thể phản hồi/i)
    const session = await live('GET', `/chat/sessions/${chat.sessionId}`)
    expect(session.messages.some(message => Object.values(message).includes(chat.reply))).toBe(true)
    evidence.chat = { reply: chat.reply, persisted: true }
  })
  await test.step('LIVE-CV provider parses synthetic PDF text', async () => {
    const parsed = await live('POST', `/candidate/resumes/${resume.id}/parse`)
    expect(parsed.fullName).toBeTruthy()
    expect(JSON.stringify(parsed)).toMatch(/Java|Spring|PostgreSQL/i)
    evidence.cvParsing = parsed
  })
  await test.step('LIVE-STREAM SSE completes and persists the assistant response', async () => {
    const response = await request.post(`${process.env.E2E_LIVE_API_URL}/api/v1/chat/stream`, {
      headers: { Authorization: `Bearer ${actor.accessToken}` },
      data: { message: 'Give one short Java interview tip.' }, timeout: 90000,
    })
    expect(response.status()).toBe(200)
    expect(response.headers()['content-type']).toContain('text/event-stream')
    const stream = await response.text()
    expect(stream).not.toContain('event:error')
    const done = stream.match(/event:done\ndata:(.+)/)
    expect(done).not.toBeNull()
    const metadata = JSON.parse(done[1])
    expect(metadata.messageId).toBeGreaterThan(0)
    const session = await live('GET', `/chat/sessions/${metadata.sessionId}`)
    expect(session.messages.length).toBeGreaterThanOrEqual(2)
    evidence.stream = { completed: true, persisted: true }
  })
  await test.step('LIVE-MATCH compare real enrichment with identical deterministic baseline', async () => {
    const baseline = unwrap(await call(request, 'GET', `/candidate/recommendations/jobs/${job.id}`, actor))
    const enriched = await live('GET', `/candidate/recommendations/jobs/${job.id}`)
    expect(enriched.matchScore).toBeGreaterThanOrEqual(0)
    expect(enriched.matchScore).toBeLessThanOrEqual(100)
    // The API has no provenance field. Distinct LLM reasons plus successful provider
    // calls distinguish this run from the identical no-key control; equal fallback fails.
    expect(enriched.reasons.some(reason => !baseline.reasons.includes(reason))).toBe(true)
    evidence.matching = { baseline, enriched }
  })
  fs.writeFileSync(`${process.env.E2E_RUN_DIR}/live-ai-evidence.json`, JSON.stringify(evidence, null, 2))
})
