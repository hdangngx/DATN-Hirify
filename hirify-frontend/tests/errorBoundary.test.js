import test from 'node:test'
import assert from 'node:assert/strict'
import { deriveErrorBoundaryState, shouldResetBoundary } from '../src/utils/errorBoundary.js'

test('ErrorBoundary captures render errors and resets when route key changes', () => {
  const derived = deriveErrorBoundaryState(new Error('isApproved is not defined'))
  assert.equal(derived.hasError, true)
  assert.equal(derived.message, 'isApproved is not defined')

  const fallback = deriveErrorBoundaryState({})
  assert.equal(fallback.hasError, true)
  assert.match(fallback.message, /lỗi/i)

  assert.equal(shouldResetBoundary('/recruiter/jobs/new', '/recruiter/jobs/new'), false)
  assert.equal(shouldResetBoundary('/recruiter/jobs/new', '/recruiter/jobs'), true)
})
