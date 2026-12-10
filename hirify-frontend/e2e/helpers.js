import { expect } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'

export const password = 'P27e-Test!2026'
export const apiURL = `${process.env.E2E_API_URL}/api/v1`
export const runTag = Date.now().toString(36)
export function sql(statement) {
  const dockerPrefix = process.env.E2E_DOCKER_PREFIX
  if (dockerPrefix) {
    if (dockerPrefix === 'hirify' || process.env.PGDATABASE !== 'hirify_e2e_db') {
      throw new Error('Unsafe Docker DB target')
    }
    return execFileSync(
      'docker',
      ['exec', `${dockerPrefix}-postgres`, 'psql', '-U', process.env.PGUSER || 'postgres', '-d', 'hirify_e2e_db', '-X', '-v', 'ON_ERROR_STOP=1', '-At', '-c', statement],
      { encoding: 'utf8' }
    ).trim()
  }
  if (process.env.PGPORT !== '55437' || process.env.PGDATABASE !== 'hirify_p27e') throw new Error('Unsafe DB target')
  return execFileSync('psql', ['-X', '-v', 'ON_ERROR_STOP=1', '-At', '-c', statement], { encoding: 'utf8' }).trim()
}
export function redis(...args) {
  const dockerPrefix = process.env.E2E_DOCKER_PREFIX
  if (dockerPrefix) {
    if (dockerPrefix === 'hirify') throw new Error('Unsafe Docker Redis target')
    return execFileSync('docker', ['exec', `${dockerPrefix}-redis`, 'redis-cli', '--raw', ...args], { encoding: 'utf8' }).trim()
  }
  return execFileSync(process.env.REDIS_CLI || 'redis-cli', ['-h', '127.0.0.1', '-p', process.env.E2E_REDIS_PORT || '56387', '--raw', ...args], { encoding: 'utf8' }).trim()
}
export async function call(request, method, path, actor, data, status = 200) {
  const response = await request.fetch(`${apiURL}${path}`, {
    method, headers: actor ? { Authorization: `Bearer ${actor.accessToken}` } : {},
    ...(data === undefined ? {} : { data }),
  })
  const text = await response.text()
  expect(response.status(), `${method} ${path}: ${text}`).toBe(status)
  return text ? JSON.parse(text) : null
}
export const unwrap = value => value?.data ?? value
export async function register(request, name, role = 'ROLE_CANDIDATE') {
  const email = `${name}-${runTag}@hirify.test`
  await call(request, 'POST', '/auth/register', null, { email, fullName: `E2E ${name}`, password, role })
  const otp = JSON.parse(redis('GET', `otp:${email}`)).otp
  if (process.env.E2E_SKIP_MAIL_POLL !== '1') {
    await expect.poll(() => {
      const file = `${process.env.E2E_RUN_DIR}/mail.jsonl`
      return fs.existsSync(file) && fs.readFileSync(file, 'utf8').includes(email)
    }).toBeTruthy()
  }
  await call(request, 'POST', '/auth/verify-registration-otp', null, { email, otp })
  return { email, ...(await call(request, 'POST', '/auth/login', null, { email, password })) }
}
export const jobData = title => ({
  title, description: 'Develop Java and Spring Boot services with PostgreSQL. Work with our engineering team.',
  requirements: 'Java, Spring Boot, PostgreSQL, React. Two years of experience.',
  benefits: 'Annual leave and training.', location: 'Hà Nội', category: 'INFORMATION_TECHNOLOGY',
  jobType: 'FULL_TIME', minSalary: 15000000, maxSalary: 25000000,
  deadline: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
})
export async function company(request, actor, admin, name = 'P27E Software') {
  const result = unwrap(await call(request, 'POST', '/recruiter/companies', actor, { name, address: 'Hà Nội', description: 'Isolated verification company' }, 201))
  await call(request, 'PATCH', `/admin/companies/${result.companyId}/approve`, admin)
  return result.companyId
}
// Synthetic test CV; no existing dataset is changed or copied into the test database.
export function pdf() {
  const text = 'BT /F1 12 Tf 50 750 Td (P27E Test Candidate - Java Spring Boot PostgreSQL React - Experience: 2 years) Tj ET'
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${text.length} >>\nstream\n${text}\nendstream`,
  ]
  let result = '%PDF-1.4\n'
  const offsets = [0]
  objects.forEach((object, i) => { offsets.push(Buffer.byteLength(result)); result += `${i + 1} 0 obj\n${object}\nendobj\n` })
  const xref = Buffer.byteLength(result)
  result += `xref\n0 6\n0000000000 65535 f \n${offsets.slice(1).map(n => `${String(n).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return Buffer.from(result)
}
export async function upload(request, actor, buffer = pdf(), mimeType = 'application/pdf', name = 'p27e.pdf') {
  return request.post(`${apiURL}/candidate/resumes/upload`, {
    headers: { Authorization: `Bearer ${actor.accessToken}` },
    multipart: { title: 'P27E CV', isDefault: 'true', file: { name, mimeType, buffer } },
  })
}
export async function loginUI(page, actor, role) {
  await page.goto('/login')
  await page.getByLabel('Địa chỉ email').fill(actor.email)
  await page.getByLabel('Mật khẩu', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await expect(page).toHaveURL(new RegExp(`/${role}$`))
}
