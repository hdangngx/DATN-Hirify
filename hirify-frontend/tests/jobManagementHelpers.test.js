import test from 'node:test'
import assert from 'node:assert/strict'
import {
  JOB_DELETE_INTERVIEW_CONFLICT_MESSAGE,
  buildRecruiterJobApplicationsUrl,
  parseJobIdParam,
  sanitizeJobActionError,
} from '../src/utils/jobManagementHelpers.js'

test('sanitizeJobActionError preserves clean HTTP 409 conflict message', () => {
  const err = {
    response: {
      status: 409,
      data: { message: JOB_DELETE_INTERVIEW_CONFLICT_MESSAGE },
    },
  }
  assert.equal(sanitizeJobActionError(err, 'Fallback'), JOB_DELETE_INTERVIEW_CONFLICT_MESSAGE)
})

test('sanitizeJobActionError hides SQL/foreign-key errors and maps interviews FK to friendly message', () => {
  const interviewFkErr = {
    response: {
      status: 500,
      data: {
        message: 'ERROR: update or delete on table "applications" violates foreign key constraint "fk_interviews_application_id" on table "interviews"',
      },
    },
  }
  assert.equal(sanitizeJobActionError(interviewFkErr, 'Fallback'), JOB_DELETE_INTERVIEW_CONFLICT_MESSAGE)

  const genericSqlErr = {
    response: {
      status: 400,
      data: {
        message: 'JDBC exception executing SQL [delete from jobs where id=?]; SQLSTATE [23503]',
      },
    },
  }
  assert.equal(sanitizeJobActionError(genericSqlErr, 'Không thể xóa tin tuyển dụng.'), 'Không thể xóa tin tuyển dụng.')
})

test('sanitizeJobActionError uses HTTP 409 fallback when server message is empty', () => {
  assert.equal(sanitizeJobActionError({ response: { status: 409, data: {} } }, 'Fallback'), JOB_DELETE_INTERVIEW_CONFLICT_MESSAGE)
  assert.equal(sanitizeJobActionError({ message: '' }, 'Không thể xóa tin tuyển dụng.'), 'Không thể xóa tin tuyển dụng.')
})

test('parseJobIdParam and buildRecruiterJobApplicationsUrl handle valid, empty, and invalid ids', () => {
  assert.deepEqual(parseJobIdParam(null), { jobId: null, isInvalid: false })
  assert.deepEqual(parseJobIdParam(''), { jobId: null, isInvalid: false })
  assert.deepEqual(parseJobIdParam('42'), { jobId: 42, isInvalid: false })
  assert.deepEqual(parseJobIdParam('0'), { jobId: null, isInvalid: true })
  assert.deepEqual(parseJobIdParam('-5'), { jobId: null, isInvalid: true })
  assert.deepEqual(parseJobIdParam('abc'), { jobId: null, isInvalid: true })
  assert.equal(buildRecruiterJobApplicationsUrl(42), '/recruiter/applications?jobId=42')
})
