import test from 'node:test'
import assert from 'node:assert/strict'
import { getDashboardPath, getPostLoginPath } from '../src/utils/authRoutes.js'

test('redirect authenticated roles to their own dashboard', () => {
  assert.equal(getDashboardPath('candidate'), '/candidate')
  assert.equal(getDashboardPath('recruiter'), '/recruiter')
  assert.equal(getDashboardPath('admin'), '/admin')
  assert.equal(getDashboardPath('unknown'), '/')
})
test('preserve a protected deep link for the same role', () => {
  assert.equal(getPostLoginPath('candidate', '/candidate/cv?page=2#list'), '/candidate/cv?page=2#list')
})
test('reject cross-role destinations, login loops and external redirects', () => {
  for (const from of ['/admin', '/login', '/candidate-other', '//evil.example', 'https://evil.example', '/candidate/../admin', null]) {
    assert.equal(getPostLoginPath('candidate', from), '/candidate')
  }
})
