import test from 'node:test'
import assert from 'node:assert/strict'
import {
  formatExpectedSalaryVnd,
  formatSalaryDigits,
  formatSalaryInput,
  getSalaryMatchDisplay,
  parseExpectedSalaryInput,
} from '../src/utils/salaryFormat.js'

test('formatExpectedSalaryVnd formats positive salaries cleanly in VND/month', () => {
  assert.equal(formatExpectedSalaryVnd(20000000), '20.000.000 VNĐ/tháng')
  assert.equal(formatExpectedSalaryVnd('18500000.00'), '18.500.000 VNĐ/tháng')
  assert.equal(formatExpectedSalaryVnd(null), '')
  assert.equal(formatExpectedSalaryVnd(undefined), '')
  assert.equal(formatExpectedSalaryVnd(0), '')
  assert.equal(formatExpectedSalaryVnd(-1000000), '')
})

test('formatSalaryDigits and formatSalaryInput format live numeric input', () => {
  assert.equal(formatSalaryDigits(20000000), '20.000.000')
  assert.equal(formatSalaryDigits(null), '')
  assert.equal(formatSalaryInput('20000000'), '20.000.000')
  assert.equal(formatSalaryInput('20.000.000'), '20.000.000')
  assert.equal(formatSalaryInput('0025000000'), '25.000.000')
  assert.equal(formatSalaryInput(''), '')
  assert.equal(formatSalaryInput('-500'), '-500')
})

test('parseExpectedSalaryInput allows empty, parses valid VND, rejects zero/negative/non-numeric', () => {
  assert.deepEqual(parseExpectedSalaryInput(''), { valid: true, value: null, error: '' })
  assert.deepEqual(parseExpectedSalaryInput('   '), { valid: true, value: null, error: '' })
  assert.deepEqual(parseExpectedSalaryInput(null), { valid: true, value: null, error: '' })
  assert.deepEqual(parseExpectedSalaryInput('20.000.000'), { valid: true, value: 20000000, error: '' })
  assert.deepEqual(parseExpectedSalaryInput('18000000'), { valid: true, value: 18000000, error: '' })

  assert.equal(parseExpectedSalaryInput('0').valid, false)
  assert.equal(parseExpectedSalaryInput('0.00').valid, false)
  assert.equal(parseExpectedSalaryInput('-15000000').valid, false)
  assert.equal(parseExpectedSalaryInput('abc').valid, false)
})

test('getSalaryMatchDisplay handles evaluated and insufficient-data states without fake bars', () => {
  const evaluated = getSalaryMatchDisplay({
    salaryMatchScore: 90,
    salaryEvaluated: true,
    salaryReason: 'Mức lương thấp hơn kỳ vọng 2.000.000 VNĐ/tháng.',
  })
  assert.equal(evaluated.evaluated, true)
  assert.equal(evaluated.label, '90%')
  assert.equal(evaluated.barWidth, 90)

  const missing = getSalaryMatchDisplay({
    salaryMatchScore: null,
    salaryEvaluated: false,
    salaryReason: 'Mức lương: Chưa đủ dữ liệu.',
  })
  assert.equal(missing.evaluated, false)
  assert.equal(missing.label, 'Chưa đủ dữ liệu')
  assert.equal(missing.barWidth, null)

  const legacyNull = getSalaryMatchDisplay({ salaryMatchScore: null })
  assert.equal(legacyNull.evaluated, false)
  assert.equal(legacyNull.label, 'Chưa đủ dữ liệu')
  assert.equal(legacyNull.barWidth, null)

  const explicitlyFalseWithNumber = getSalaryMatchDisplay({
    salaryMatchScore: 80,
    salaryEvaluated: false,
  })
  assert.equal(explicitlyFalseWithNumber.evaluated, false)
  assert.equal(explicitlyFalseWithNumber.barWidth, null)
})
