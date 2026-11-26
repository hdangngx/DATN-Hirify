import test from 'node:test'
import assert from 'node:assert/strict'
import { getProfileChecklist, getProfileCompletion } from '../src/utils/candidateData.js'

const partial = {
  headline: 'Software developer',
  summary: 'Developer profile',
  experienceYears: 0,
  location: 'Ha Noi',
  phoneNumber: '0123456789',
  skills: [{ id: 1, name: 'Java' }],
  portfolioUrl: '',
  resumeUrl: null,
}

test('six of eight criteria means 75 percent and exactly two missing items', () => {
  assert.equal(getProfileCompletion(partial), 75)
  assert.deepEqual(getProfileChecklist(partial).filter(item => !item.done).map(item => item.label),
    ['Portfolio / GitHub', 'CV đính kèm'])
})

test('zero years is valid; blank text and invalid experience are not complete', () => {
  assert.equal(getProfileChecklist(partial).find(item => item.label === 'Kinh nghiệm').done, true)
  assert.equal(getProfileCompletion({...partial, headline: '  ', experienceYears: -1}), 50)
  assert.equal(getProfileCompletion({...partial, experienceYears: ''}), 63)
})

test('all eight criteria must be filled to report complete', () => {
  const full = {...partial, portfolioUrl: 'https://example.com', resumeUrl: '/resumes/files/example.pdf'}
  assert.equal(getProfileCompletion(full), 100)
  assert.equal(getProfileChecklist(full).every(item => item.done), true)
  assert.equal(getProfileCompletion(null), 0)
})
