import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import { apiURL, password, runTag, sql, redis, call, unwrap, register, company, jobData, upload, loginUI, pdf } from './helpers.js'

let candidate, other, recruiter, outsider, admin, companyId
test.beforeAll(async ({ request }) => {
  candidate = await register(request, 'candidate')
  other = await register(request, 'other')
  recruiter = await register(request, 'recruiter', 'ROLE_RECRUITER')
  outsider = await register(request, 'outsider', 'ROLE_RECRUITER')
  admin = await register(request, 'admin')
  // The only privileged fixture: public registration must never create an admin.
  sql(`UPDATE users SET role_id=(SELECT id FROM roles WHERE name='ROLE_ADMIN') WHERE email='${admin.email}'`)
  admin = { email: admin.email, ...(await call(request, 'POST', '/auth/login', null, { email: admin.email, password })) }
  companyId = await company(request, recruiter, admin)
})

test('AUTH-01 registration OTP, cooldown, attempt limit, expiry and role escalation', async ({ request }) => {
  await call(request, 'POST', '/auth/register', null, { email: `escalation-${runTag}@hirify.test`, password, fullName: 'Invalid admin', role: 'ROLE_ADMIN' }, 400)
  const email = `otp-${runTag}@hirify.test`
  await call(request, 'POST', '/auth/register', null, { email, password, fullName: 'OTP Candidate' })
  expect(sql(`SELECT count(*) FROM users WHERE email='${email}'`)).toBe('0')
  const otp = JSON.parse(redis('GET', `otp:${email}`)).otp
  expect(Number(redis('TTL', `otp:${email}`))).toBeGreaterThan(0)
  await call(request, 'POST', '/auth/resend-registration-otp', null, { email }, 400)
  for (let i = 0; i < 5; i++) await call(request, 'POST', '/auth/verify-registration-otp', null, { email, otp: otp === '000000' ? '111111' : '000000' }, 400)
  await call(request, 'POST', '/auth/verify-registration-otp', null, { email, otp }, 400)
  expect(redis('EXISTS', `otp:${email}`)).toBe('0')
  // Accelerate TTL in the disposable Redis only; production settings are unchanged.
  redis('DEL', `otp-cooldown:${email}`)
  await call(request, 'POST', '/auth/resend-registration-otp', null, { email })
  redis('PEXPIRE', `otp:${email}`, '1')
  await expect.poll(() => redis('EXISTS', `otp:${email}`)).toBe('0')
  await call(request, 'POST', '/auth/verify-registration-otp', null, { email, otp }, 400)
})

test('AUTH-02 login errors, refresh, reset password, logout and locked account', async ({ request }) => {
  const actor = await register(request, 'reset')
  await call(request, 'POST', '/auth/login', null, { email: actor.email, password: 'incorrect' }, 400)
  const unknown = await request.post(`${apiURL}/auth/login`, { data: { email: 'missing@hirify.test', password } })
  expect.soft(unknown.status(), 'Unknown login must be a client error, never HTTP 500').toBeLessThan(500)
  expect(unknown.status()).toBeGreaterThanOrEqual(400)
  await call(request, 'POST', '/auth/refresh', null, { refreshToken: actor.refreshToken })
  await call(request, 'POST', '/auth/refresh', null, { refreshToken: 'invalid' }, 401)
  redis('DEL', `otp-cooldown:${actor.email}`)
  await call(request, 'POST', '/auth/forgot-password', null, { email: actor.email })
  const otp = JSON.parse(redis('GET', `otp:${actor.email}`)).otp
  const verified = unwrap(await call(request, 'POST', '/auth/verify-otp', null, { email: actor.email, otp }))
  const reset = { resetSessionToken: verified.resetSessionToken, newPassword: 'Changed!2026P27e' }
  await call(request, 'POST', '/auth/reset-password', null, reset)
  await call(request, 'POST', '/auth/reset-password', null, reset, 400)
  await call(request, 'POST', '/auth/login', null, { email: actor.email, password }, 400)
  const fresh = await call(request, 'POST', '/auth/login', null, { email: actor.email, password: reset.newPassword })
  await call(request, 'POST', '/auth/logout', fresh)
  await call(request, 'POST', '/auth/refresh', null, { refreshToken: fresh.refreshToken }, 401)
  const userId = unwrap(await call(request, 'GET', '/auth/me', fresh)).id
  await call(request, 'PATCH', `/admin/users/${userId}/toggle-status`, admin)
  await call(request, 'POST', '/auth/login', null, { email: actor.email, password: reset.newPassword }, 400)
  const locked = await request.get(`${apiURL}/candidate/profile`, { headers: { Authorization: `Bearer ${fresh.accessToken}` } })
  expect([401, 403]).toContain(locked.status())
})

test('SEC-01 anonymous, role and company ownership boundaries', async ({ request }) => {
  await call(request, 'GET', '/candidate/profile', null, undefined, 401)
  await call(request, 'GET', '/admin/users', candidate, undefined, 403)
  await call(request, 'POST', '/recruiter/companies', candidate, { name: 'Forbidden' }, 403)
  for (const actor of [recruiter, admin]) {
    const response = await request.get(`${apiURL}/candidate/profile`, { headers: { Authorization: `Bearer ${actor.accessToken}` } })
    expect.soft(response.status(), 'Only candidates may access candidate profiles').toBe(403)
  }
  for (const path of [`/recruiter/companies/${companyId}/jobs`, `/applications/companies/${companyId}`, `/recruiter/companies/${companyId}/members`]) {
    const response = await request.get(`${apiURL}${path}`, { headers: { Authorization: `Bearer ${outsider.accessToken}` } })
    expect([401, 403]).toContain(response.status())
  }
  await call(request, 'POST', '/candidate/saved-jobs/999999', recruiter, undefined, 403)
  await call(request, 'POST', '/applications/apply', recruiter, { jobId: 1, resumeId: 1 }, 403)
  await call(request, 'POST', '/recruiter/companies', recruiter, { name: '' }, 400)
  await call(request, 'GET', '/jobs/999999', null, undefined, 404)
})

test('CV-00 first CV read on PostgreSQL stays read-only and returns an empty list', async ({ request }) => {
  const fresh = await register(request, 'empty-cv')
  expect(unwrap(await call(request, 'GET', '/candidate/resumes', fresh))).toEqual([])
  expect(sql(`SELECT count(*) FROM candidate_profiles WHERE user_id=(SELECT id FROM users WHERE email='${fresh.email}')`)).toBe('0')
})

test('ERR-01 Redis timeout returns 503 and registration recovers without partial user', async ({ request }) => {
  const email = `redis-failure-${runTag}@hirify.test`
  redis('CLIENT', 'PAUSE', '3500', 'ALL')
  const response = await call(request, 'POST', '/auth/register', null, { email, password, fullName: 'Redis Recovery' }, 503)
  expect(response.success).toBe(false)
  expect(sql(`SELECT count(*) FROM users WHERE email='${email}'`)).toBe('0')
  expect(redis('PING')).toBe('PONG')
  // Clear only this test's cooldown: the timed-out Redis command may have completed.
  redis('DEL', `otp-cooldown:${email}`)
  await call(request, 'POST', '/auth/register', null, { email, password, fullName: 'Redis Recovery' })
  const otp = JSON.parse(redis('GET', `otp:${email}`)).otp
  await call(request, 'POST', '/auth/verify-registration-otp', null, { email, otp })
})

test('COMP-01 company pending, approval, HR join, rejection and removal', async ({ request }) => {
  const pending = unwrap(await call(request, 'POST', '/recruiter/companies', recruiter, { name: 'P27E Pending Company' }, 201))
  expect(pending.companyStatus).toBe('PENDING')
  // Unapproved (PENDING) company cannot create or manage jobs until Admin approves it.
  await call(request, 'POST', `/recruiter/companies/${pending.companyId}/jobs`, recruiter, jobData('P27E Pending Company Job'), 403)
  await call(request, 'PATCH', `/admin/companies/${pending.companyId}/reject?reason=E2E`, admin)
  await call(request, 'POST', `/recruiter/companies/${pending.companyId}/jobs`, recruiter, jobData('P27E Rejected Company Job'), 403)
  const join = unwrap(await call(request, 'POST', `/recruiter/companies/${companyId}/join`, outsider, undefined, 201))
  const membershipId = join.membershipId ?? join.id
  await call(request, 'PATCH', `/recruiter/companies/${companyId}/join-requests/${membershipId}/approve`, recruiter)
  await call(request, 'GET', `/recruiter/companies/${companyId}/jobs`, outsider)
  await call(request, 'DELETE', `/recruiter/companies/${companyId}/members/${membershipId}`, recruiter)
  const denied = await request.get(`${apiURL}/recruiter/companies/${companyId}/jobs`, { headers: { Authorization: `Bearer ${outsider.accessToken}` } })
  expect([401, 403]).toContain(denied.status())
  const rejectedJoin = unwrap(await call(request, 'POST', `/recruiter/companies/${companyId}/join`, outsider, undefined, 201))
  await call(request, 'PATCH', `/recruiter/companies/${companyId}/join-requests/${rejectedJoin.membershipId ?? rejectedJoin.id}/reject`, recruiter)
  await call(request, 'PUT', `/recruiter/companies/${companyId}`, recruiter, { name: 'P27E Software Updated', address: 'Hà Nội' })
  // Editing company details reverts company status to PENDING; re-approve for subsequent tests.
  await call(request, 'PATCH', `/admin/companies/${companyId}/approve`, admin)
})

test('FLOW-01 moderation → CV → save → apply → process → interview → notifications', async ({ request }) => {
  let job, resume, application, interview
  const base = `/recruiter/companies/${companyId}/jobs`
  await test.step('JOB-01 create pending; public/save/apply/publish blocked before approval', async () => {
    job = unwrap(await call(request, 'POST', base, recruiter, jobData('P27E Java Engineer')))
    expect(job.status).toBe('PENDING_APPROVAL')
    await call(request, 'GET', `/jobs/${job.id}`, null, undefined, 404)
    expect(unwrap(await call(request, 'GET', '/jobs', null)).content.some(j => j.id === job.id)).toBe(false)
    await call(request, 'POST', `/candidate/saved-jobs/${job.id}`, candidate, undefined, 400)
    await call(request, 'PATCH', `${base}/${job.id}/publish`, recruiter, undefined, 400)
    await call(request, 'PUT', '/candidate/profile', candidate, { fullName: 'P27E Candidate', headline: 'Java Developer', experienceYears: 2, location: 'Hà Nội', summary: 'Java Spring Boot PostgreSQL' })
    const uploaded = await upload(request, candidate)
    expect(uploaded.status(), await uploaded.text()).toBe(200)
    resume = unwrap(await uploaded.json())
    await call(request, 'POST', '/applications/apply', candidate, { jobId: job.id, resumeId: resume.id }, 400)
  })
  await test.step('CV-01 persisted PDF bytes and owner isolation; invalid upload rejected', async () => {
    const file = await request.get(`${process.env.E2E_API_URL}${resume.fileUrl}`, { headers: { Authorization: `Bearer ${candidate.accessToken}` } })
    expect(file.status()).toBe(200)
    expect(await file.body()).toEqual(pdf())
    const denied = await request.get(`${process.env.E2E_API_URL}${resume.fileUrl}`, { headers: { Authorization: `Bearer ${other.accessToken}` } })
    expect([401, 403]).toContain(denied.status())
    const invalid = await upload(request, candidate, Buffer.from('not a PDF'), 'text/plain', 'invalid.txt')
    expect(invalid.status()).toBe(400)
  })
  await test.step('JOB-02 admin rejects; rejected job invisible and cannot self-publish', async () => {
    const rejected = unwrap(await call(request, 'POST', base, recruiter, jobData('P27E Rejected Job')))
    await call(request, 'PATCH', `/admin/jobs/${rejected.id}/reject?reason=Verification`, admin)
    await call(request, 'GET', `/jobs/${rejected.id}`, null, undefined, 404)
    await call(request, 'POST', `/candidate/saved-jobs/${rejected.id}`, candidate, undefined, 400)
    await call(request, 'POST', '/applications/apply', candidate, { jobId: rejected.id, resumeId: resume.id }, 400)
    await call(request, 'PATCH', `${base}/${rejected.id}/publish`, recruiter, undefined, 400)
  })
  await test.step('JOB-03 admin approves and candidate saves/unsaves', async () => {
    const approved = unwrap(await call(request, 'PATCH', `/admin/jobs/${job.id}/approve`, admin))
    expect(approved.status).toBe('PUBLISHED')
    await call(request, 'GET', `/jobs/${job.id}`, null)
    await call(request, 'POST', `/candidate/saved-jobs/${job.id}`, candidate)
    expect(unwrap(await call(request, 'GET', '/candidate/saved-jobs', candidate))).toContain(job.id)
    await call(request, 'DELETE', `/candidate/saved-jobs/${job.id}`, candidate)
  })
  await test.step('APP-01 foreign CV rejected; real application and duplicate prevention', async () => {
    await call(request, 'PUT', '/candidate/profile', other, { fullName: 'Other candidate' })
    const denied = await request.post(`${apiURL}/applications/apply`, { headers: { Authorization: `Bearer ${other.accessToken}` }, data: { jobId: job.id, resumeId: resume.id } })
    expect([401, 403]).toContain(denied.status())
    application = unwrap(await call(request, 'POST', '/applications/apply', candidate, { jobId: job.id, resumeId: resume.id, coverLetter: 'P27E isolated application' }))
    expect(application.status).toBe('PENDING')
    await call(request, 'POST', '/applications/apply', candidate, { jobId: job.id, resumeId: resume.id }, 400)
    expect(unwrap(await call(request, 'GET', `/applications/companies/${companyId}`, recruiter)).content.some(a => a.id === application.id)).toBe(true)
    const updated = unwrap(await call(request, 'PUT', `/applications/companies/${companyId}/${application.id}/status`, recruiter, { status: 'REVIEWING' }))
    expect(updated.status).toBe('REVIEWING')
  })
  await test.step('INT-01 future interview, candidate visibility and cross-user privacy', async () => {
    const interviewBody = { interviewTime: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 19), locationOrLink: 'https://meet.example.test/p27e', interviewerName: 'P27E Recruiter' }
    await call(request, 'POST', `/recruiter/companies/${companyId}/applications/${application.id}/interview`, recruiter, { ...interviewBody, interviewTime: '2000-01-01T10:00:00' }, 400)
    interview = unwrap(await call(request, 'POST', `/recruiter/companies/${companyId}/applications/${application.id}/interview`, recruiter, interviewBody, 201))
    expect(unwrap(await call(request, 'GET', '/candidate/interviews', candidate)).some(i => i.id === interview.id)).toBe(true)
    await call(request, 'GET', `/applications/${application.id}/interview`, candidate)
    await call(request, 'GET', `/applications/${application.id}/interview`, recruiter)
    for (const actor of [other, outsider]) {
      const denied = await request.get(`${apiURL}/applications/${application.id}/interview`, { headers: { Authorization: `Bearer ${actor.accessToken}` } })
      expect.soft([401, 403], 'Foreign user must not read private interview details').toContain(denied.status())
    }
    await call(request, 'PATCH', `/recruiter/companies/${companyId}/interviews/${interview.id}/status?status=COMPLETED`, recruiter)
  })
  await test.step('NOTIF-01 generated notifications, owner-only read/delete and local SMTP', async () => {
    const notifications = unwrap(await call(request, 'GET', '/notifications', candidate)).content
    expect(notifications.some(n => n.type === 'INTERVIEW')).toBe(true)
    const notification = notifications[0]
    const denied = await request.patch(`${apiURL}/notifications/${notification.id}/read`, { headers: { Authorization: `Bearer ${other.accessToken}` } })
    expect([401, 403, 404]).toContain(denied.status())
    await call(request, 'PATCH', `/notifications/${notification.id}/read`, candidate)
    await call(request, 'PATCH', '/notifications/read-all', candidate)
    expect(unwrap(await call(request, 'GET', '/notifications/unread-count', candidate))).toBe(0)
    await call(request, 'DELETE', `/notifications/${notification.id}`, candidate)
    if (process.env.E2E_SKIP_MAIL_POLL !== '1') {
      await expect.poll(() => fs.readFileSync(`${process.env.E2E_RUN_DIR}/mail.jsonl`, 'utf8').includes('meet.example.test/p27e')).toBe(true)
    }
  })
  await test.step('JOB-04 editing published job re-enters moderation and removes public visibility', async () => {
    const edited = unwrap(await call(request, 'PUT', `${base}/${job.id}`, recruiter, jobData('P27E Java Engineer Updated')))
    expect(edited.status).toBe('PENDING_APPROVAL')
    await call(request, 'GET', `/jobs/${job.id}`, null, undefined, 404)
    await call(request, 'PATCH', `/admin/jobs/${job.id}/approve`, admin)
    await call(request, 'PATCH', `${base}/${job.id}/close`, recruiter)
    await call(request, 'GET', `/jobs/${job.id}`, null, undefined, 404)
  })
})

test('AI-01 missing provider configuration, deterministic matching, real ML 503 gateway', async ({ request }) => {
  const chat = unwrap(await call(request, 'POST', '/chat/message', candidate, { message: 'Help me prepare for a Java interview' }))
  expect(chat.reply).toMatch(/cấu hình|API|khóa|key/i)
  const sessions = unwrap(await call(request, 'GET', '/chat/sessions', candidate))
  if (sessions.content.length) {
    const denied = await request.get(`${apiURL}/chat/sessions/${sessions.content[0].id}`, { headers: { Authorization: `Bearer ${other.accessToken}` } })
    expect([401, 403, 404]).toContain(denied.status())
  }
  const uploaded = await upload(request, other)
  expect(uploaded.status()).toBe(200)
  const resume = unwrap(await uploaded.json())
  const parsed = await call(request, 'POST', `/candidate/resumes/${resume.id}/parse`, other, undefined, 400)
  expect(parsed.success).toBe(false)
  expect(parsed.message).toContain('AI không thể hoàn tất')
  await call(request, 'PUT', '/candidate/profile', candidate, { fullName: 'P27E Matching Candidate', headline: 'Java Developer', experienceYears: 2, location: 'Hà Nội' })
  const job = unwrap(await call(request, 'POST', `/recruiter/companies/${companyId}/jobs`, recruiter, jobData('P27E Matching Java')))
  expect(job.status).toBe('PENDING_APPROVAL')
  await call(request, 'PATCH', `/admin/jobs/${job.id}/approve`, admin)
  const matches = unwrap(await call(request, 'GET', '/candidate/recommendations', candidate))
  expect(matches.content.some(match => match.job.id === job.id && match.matchScore >= 0 && match.matchScore <= 100)).toBe(true)
  await call(request, 'GET', `/recruiter/companies/${companyId}/jobs/${job.id}/recommended-candidates`, recruiter)
  const health = await request.get(`${process.env.E2E_ML_URL}/health`)
  expect(health.status()).toBe(200)
  const healthBody = await health.json()
  if (healthBody.status === 'ready') {
    expect(healthBody.model_info?.threshold).toBe(0.03)
    expect(healthBody.model_info?.automated_action_allowed).toBe(false)
    const analyzeRes = await request.post(`${process.env.E2E_ML_URL}/v6/analyze`, {
      data: { text: 'Tuyển lập trình viên Java. Đóng phí tuyển dụng 500k liên hệ Zalo ngay. Không cần kinh nghiệm.' },
    })
    expect(analyzeRes.status()).toBe(200)
    const analyzeBody = await analyzeRes.json()
    expect(['HIGH', 'ELEVATED']).toContain(analyzeBody.review_priority)
    expect(analyzeBody.automated_action_allowed).toBe(false)
  } else {
    expect(healthBody).toEqual({ status: 'model_not_configured' })
    const unauthorized = await request.post(`${process.env.E2E_ML_URL}/v1/moderation/jobs`, { data: { text: 'Java developer' } })
    expect(unauthorized.status()).toBe(401)
    const unavailable = await request.post(`${process.env.E2E_ML_URL}/v1/moderation/jobs`, { data: { text: 'Java developer' }, headers: { 'x-api-key': process.env.E2E_ML_KEY } })
    expect(unavailable.status()).toBe(503)
  }
})

test('UI-01 real browser login and route guards for Candidate, Recruiter and Admin', async ({ browser }) => {
  for (const [actor, role, paths] of [
    [candidate, 'candidate', ['/candidate/profile', '/candidate/cv', '/candidate/applications', '/candidate/saved']],
    [recruiter, 'recruiter', ['/recruiter/company', '/recruiter/jobs', '/recruiter/applications']],
    [admin, 'admin', ['/admin/users', '/admin/companies', '/admin/jobs']],
  ]) {
    const context = await browser.newContext()
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('response', response => { if (response.url().startsWith(apiURL) && response.status() >= 500) errors.push(`${response.status()} ${response.url()}`) })
    await loginUI(page, actor, role)
    for (const path of paths) {
      await page.goto(path)
      await expect(page).toHaveURL(new RegExp(`${path}$`))
      await expect(page.locator('main')).toBeVisible()
    }
    if (role !== 'admin') {
      await page.goto('/admin/users')
      await expect(page).not.toHaveURL(/\/admin\/users$/)
    }
    expect(errors).toEqual([])
    await context.close()
  }
})

test('UI-02 API failure is visible, without fake successful data', async ({ page }) => {
  await loginUI(page, candidate, 'candidate')
  // Deliberate network fault, not a mock success response.
  await page.route('**/api/v1/candidate/saved-jobs**', route => route.abort('failed'))
  await page.goto('/candidate/saved')
  await expect(page.getByText(/Không thể tải|Không tải được|thử lại|Lỗi/i).first()).toBeVisible()
})

test('UI-03 recruiter posts, admin approves, candidate uploads/saves/applies, recruiter processes', async ({ browser, request }) => {
  const candidateUI = await register(request, 'browser-candidate')
  const recruiterContext = await browser.newContext()
  const adminContext = await browser.newContext()
  const candidateContext = await browser.newContext()
  try {
    const rp = await recruiterContext.newPage()
    const ap = await adminContext.newPage()
    const cp = await candidateContext.newPage()
    await loginUI(rp, recruiter, 'recruiter')
    await rp.goto('/recruiter/jobs/new')
    const title = `P27E Browser Java ${runTag}`
    await rp.locator('input[name="title"]').fill(title)
    await rp.locator('input[name="location"]').fill('Hà Nội')
    await rp.locator('input[name="deadline"]').fill(jobData(title).deadline)
    await rp.locator('select[name="category"]').selectOption('INFORMATION_TECHNOLOGY')
    await rp.locator('select[name="jobType"]').selectOption('FULL_TIME')
    await rp.locator('textarea[name="description"]').fill(jobData(title).description)
    await rp.locator('textarea[name="requirements"]').fill(jobData(title).requirements)
    const posted = rp.waitForResponse(r => r.url().endsWith(`/companies/${companyId}/jobs`) && r.request().method() === 'POST')
    await rp.getByRole('button', { name: 'Đăng tin', exact: true }).click()
    const postResponse = await posted
    expect(postResponse.status()).toBe(200)
    const job = unwrap(await postResponse.json())
    expect(job.status).toBe('PENDING_APPROVAL')
    await loginUI(ap, admin, 'admin')
    await ap.goto('/admin/jobs')
    const approved = ap.waitForResponse(r => r.url().endsWith(`/jobs/${job.id}/approve`) && r.request().method() === 'PATCH')
    await ap.getByRole('button', { name: `Phê duyệt ${title}`, exact: true }).click()
    expect((await approved).status()).toBe(200)
    await loginUI(cp, candidateUI, 'candidate')
    await cp.goto('/candidate/cv')
    await cp.getByRole('button', { name: 'Tải CV mới lên', exact: true }).click()
    await cp.getByLabel('Tiêu đề CV').fill('P27E Browser CV')
    await cp.locator('input[type="file"]').setInputFiles({ name: 'browser.pdf', mimeType: 'application/pdf', buffer: pdf() })
    const uploaded = cp.waitForResponse(r => r.url().includes('/candidate/resumes/upload') && r.request().method() === 'POST')
    await cp.getByRole('button', { name: 'Tải lên CV', exact: true }).click()
    expect((await uploaded).status()).toBe(200)
    await expect(cp.getByText('P27E Browser CV', { exact: true }).first()).toBeVisible()
    await cp.goto(`/jobs/${job.id}`)
    await cp.getByRole('button', { name: 'Lưu việc', exact: true }).click()
    await expect(cp.getByRole('button', { name: 'Đã lưu', exact: true })).toBeVisible()
    await cp.getByRole('button', { name: 'Ứng tuyển ngay', exact: true }).first().click()
    await cp.getByLabel('Lời nhắn cho nhà tuyển dụng').fill('Browser E2E application')
    const applied = cp.waitForResponse(r => r.url().endsWith('/applications/apply') && r.request().method() === 'POST')
    await cp.getByRole('button', { name: 'Xác nhận ứng tuyển', exact: true }).click()
    expect((await applied).status()).toBe(200)
    await expect(cp.getByRole('heading', { name: 'Ứng tuyển thành công', exact: true })).toBeVisible()
    await rp.goto('/recruiter/applications')
    const row = rp.getByRole('row').filter({ hasText: candidateUI.email })
    await expect(row).toBeVisible()
    const updated = rp.waitForResponse(r => r.url().includes('/status') && r.request().method() === 'PUT')
    await row.getByRole('combobox').selectOption('ACCEPTED')
    expect((await updated).status()).toBe(200)
    const history = unwrap(await call(request, 'GET', '/applications/my-applications', candidateUI))
    expect(history.content.find(a => a.jobId === job.id).status).toBe('ACCEPTED')
  } finally {
    await Promise.all([recruiterContext.close(), adminContext.close(), candidateContext.close()])
  }
})
