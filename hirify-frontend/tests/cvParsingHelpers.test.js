import test from 'node:test'
import assert from 'node:assert/strict'
import {
  CV_POLLING_INTERVAL_MS,
  buildApplyCvReviewPayload,
  createReviewFormFromParsedData,
  detectParsingTransitions,
  hasParsingResumes,
} from '../src/utils/cvParsingHelpers.js'

test('hasParsingResumes and polling interval behave accurately', () => {
  assert.equal(CV_POLLING_INTERVAL_MS, 2500)
  assert.equal(hasParsingResumes([]), false)
  assert.equal(hasParsingResumes([{ id: 1, parsingStatus: 'SUCCESS' }]), false)
  assert.equal(hasParsingResumes([{ id: 1, parsingStatus: 'SUCCESS' }, { id: 2, parsingStatus: 'PARSING' }]), true)
})

test('detectParsingTransitions catches PARSING -> SUCCESS and PARSING -> FAILED transitions', () => {
  const prev = [
    { id: 1, title: 'CV 1', parsingStatus: 'PARSING' },
    { id: 2, title: 'CV 2', parsingStatus: 'PARSING' },
    { id: 3, title: 'CV 3', parsingStatus: 'SUCCESS' },
  ]
  const next = [
    { id: 1, title: 'CV 1', parsingStatus: 'SUCCESS' },
    { id: 2, title: 'CV 2', parsingStatus: 'FAILED' },
    { id: 3, title: 'CV 3', parsingStatus: 'SUCCESS' },
  ]
  const result = detectParsingTransitions(prev, next)
  assert.deepEqual(result.completed.map((r) => r.id), [1])
  assert.deepEqual(result.failed.map((r) => r.id), [2])
})

test('createReviewFormFromParsedData and buildApplyCvReviewPayload omit expectedSalary and normalize fields', () => {
  const form = createReviewFormFromParsedData({
    fullName: 'Nguyễn Văn An',
    headline: 'Java Developer',
    desiredPosition: '',
    experienceYears: 3,
    location: 'Hà Nội',
    summary: 'Kinh nghiệm Java & Spring Boot',
    extractedSkills: ['Java', 'Spring Boot', 'Java'],
  })
  assert.equal(form.desiredPosition, 'Java Developer')
  assert.equal(form.experienceYears, '3')
  assert.deepEqual(form.skills, ['Java', 'Spring Boot'])

  const payload = buildApplyCvReviewPayload({
    ...form,
    fullName: '  Nguyễn Văn An  ',
    experienceYears: '4',
    skills: [' Java ', 'Docker', 'Docker', ''],
    expectedSalary: 99999999,
  })
  assert.equal(payload.fullName, 'Nguyễn Văn An')
  assert.equal(payload.experienceYears, 4)
  assert.deepEqual(payload.skills, ['Java', 'Docker'])
  assert.equal('expectedSalary' in payload, false)
})
