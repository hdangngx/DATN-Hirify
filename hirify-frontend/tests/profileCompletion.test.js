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
const full = { ...partial, portfolioUrl: 'https://example.com' }
const uploaded = [{ id: 1, fileUrl: '/api/v1/resumes/files/example.pdf', isDefault: false }]

test('six of eight criteria means 75 percent and exactly two missing items', () => {
  assert.equal(getProfileCompletion(partial, []), 75)
  assert.deepEqual(getProfileChecklist(partial, []).filter(item => !item.done).map(item => item.label),
    ['Portfolio / GitHub', 'CV đính kèm'])
})
test('zero years is valid; blank text and invalid experience are not complete', () => {
  assert.equal(getProfileChecklist(partial, []).find(item => item.label === 'Kinh nghiệm').done, true)
  assert.equal(getProfileCompletion({...partial, headline: '  ', experienceYears: -1}, []), 50)
  assert.equal(getProfileCompletion({...partial, experienceYears: ''}, []), 63)
})
test('any owned CV with a file counts, even when resumeUrl is null and CV is not default', () => {
  assert.equal(getProfileCompletion(full, uploaded), 100)
  assert.equal(getProfileChecklist(full, uploaded).every(item => item.done), true)
  assert.equal(getProfileCompletion(null, []), 0)
})
test('deleting the last CV clears completion even when the old profile URL remains', () => {
  const stale = {...full, resumeUrl: uploaded[0].fileUrl}
  assert.equal(getProfileCompletion(stale, []), 88)
  assert.equal(getProfileCompletion(stale, [{id: 2, fileUrl: '  '}]), 88)
})
test('missing CV list is not treated as an empty list', () => {
  assert.throws(() => getProfileCompletion(full, null), /danh sách CV/)
})
