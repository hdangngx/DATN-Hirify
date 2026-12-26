import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PUBLIC_BASE_NAV_ITEMS, getPublicNavItems } from '../src/utils/publicNav.js'

const expectedDefaultItems = [
  { to: '/', label: 'Trang chủ', end: true },
  { to: '/jobs', label: 'Việc làm' },
  { to: '/companies', label: 'Công ty' },
  { to: '/candidate/cv', label: 'CV của tôi' },
  { to: '/candidate/ai', label: 'Trợ lý nghề nghiệp' },
]

test('admin sees Quản trị hệ thống instead of candidate CV and AI items', () => {
  for (const role of ['admin', 'ADMIN', 'ROLE_ADMIN', ' admin ']) {
    const items = getPublicNavItems(role)
    assert.deepEqual(items, [
      ...PUBLIC_BASE_NAV_ITEMS,
      { to: '/admin', label: 'Quản trị hệ thống' },
    ])
    assert.equal(items.length, 4)
    assert.equal(items[0].end, true)
    assert.equal(items.some((item) => item.label === 'CV của tôi'), false)
    assert.equal(items.some((item) => item.label === 'Trợ lý nghề nghiệp'), false)
    assert.equal(items.some((item) => item.to === '/candidate/cv'), false)
    assert.equal(items.some((item) => item.to === '/candidate/ai'), false)
    assert.equal(items.some((item) => item.to === '/recruiter'), false)
  }
})

test('recruiter sees Quản lý tuyển dụng instead of candidate CV and AI items', () => {
  for (const role of ['recruiter', 'RECRUITER', 'ROLE_RECRUITER', ' recruiter ']) {
    const items = getPublicNavItems(role)
    assert.deepEqual(items, [
      ...PUBLIC_BASE_NAV_ITEMS,
      { to: '/recruiter', label: 'Quản lý tuyển dụng' },
    ])
    assert.equal(items.length, 4)
    assert.equal(items[0].end, true)
    assert.equal(items.some((item) => item.label === 'CV của tôi'), false)
    assert.equal(items.some((item) => item.label === 'Trợ lý nghề nghiệp'), false)
    assert.equal(items.some((item) => item.to === '/candidate/cv'), false)
    assert.equal(items.some((item) => item.to === '/candidate/ai'), false)
    assert.equal(items.some((item) => item.to === '/admin'), false)
  }
})

test('candidate sees the original 5 public navigation items', () => {
  for (const role of ['candidate', 'CANDIDATE', 'ROLE_CANDIDATE']) {
    const items = getPublicNavItems(role)
    assert.deepEqual(items, expectedDefaultItems)
    assert.equal(items[0].end, true)
  }
})

test('guest and empty/unknown roles keep the original 5 public navigation items', () => {
  for (const role of [undefined, null, '', 'guest', 'unknown']) {
    const items = getPublicNavItems(role)
    assert.deepEqual(items, expectedDefaultItems)
    assert.equal(items[0].end, true)
  }
})

test('PublicLayout derives shared desktop and mobile navItems from AuthContext user role', () => {
  const source = readFileSync(new URL('../src/layouts/PublicLayout.jsx', import.meta.url), 'utf8')
  assert.match(source, /import\s+\{\s*getPublicNavItems\s*\}\s+from\s+['"]\.\.\/utils\/publicNav['"]/)
  assert.match(source, /const\s+\{\s*user\s*,\s*logout\s*\}\s*=\s*useAuth\(\)/)
  assert.match(source, /const\s+navItems\s*=\s*getPublicNavItems\(user\?\.role\)/)
  const navMapMatches = source.match(/navItems\.map\(/g) || []
  assert.equal(navMapMatches.length, 2, 'Both desktop and mobile navs should render from navItems')
})
