import test from 'node:test'
import assert from 'node:assert/strict'
import {
  extractCompanyChecks,
  findRuleResult,
  formatVerificationSourceLabel,
  getCompanyVerificationStatusMeta,
  getFindingSeverityMeta,
  getMembershipStatusLabel,
} from '../src/utils/companyVerification.js'

test('maps R07/R08 statuses accurately without SAFE or SCAM verdicts', () => {
  for (const status of ['NO_CONFLICT_FOUND', 'NEEDS_REVIEW', 'INSUFFICIENT_DATA', 'NOT_EVALUATED']) {
    const meta = getCompanyVerificationStatusMeta(status)
    assert.equal(meta.code, status)
    assert.doesNotMatch(meta.label, /\b(safe|scam|lừa đảo|an toàn)\b/i)
  }

  assert.equal(getCompanyVerificationStatusMeta('UNKNOWN').code, 'NOT_EVALUATED')
  assert.equal(getMembershipStatusLabel('APPROVED'), 'Đã duyệt đại diện')
  assert.equal(getMembershipStatusLabel('PENDING'), 'Chờ duyệt đại diện')
  assert.equal(getMembershipStatusLabel('REJECTED'), 'Bị từ chối đại diện')
})

test('formats reference sources, severities, and rule lookup safely', () => {
  assert.match(formatVerificationSourceLabel('NONE'), /Chưa cấu hình/i)
  assert.match(formatVerificationSourceLabel('INTERNAL_DB_DECLARED'), /PostgreSQL/i)
  assert.equal(formatVerificationSourceLabel('NATIONAL_REGISTRY'), 'NATIONAL_REGISTRY')

  assert.equal(getFindingSeverityMeta('HIGH').label, 'Cần rà soát cao')
  assert.equal(getFindingSeverityMeta('INFO').label, 'Thông tin ngữ cảnh')

  const verification = {
    rules: [
      { ruleId: 'R07', status: 'INSUFFICIENT_DATA' },
      { ruleId: 'R08', status: 'NOT_EVALUATED' },
    ],
  }
  assert.equal(findRuleResult(verification, 'R07')?.status, 'INSUFFICIENT_DATA')
  assert.equal(findRuleResult(verification, 'R08')?.status, 'NOT_EVALUATED')
  assert.equal(findRuleResult(verification, 'R99'), null)
})

test('extractCompanyChecks surfaces natural-language checks without technical jargon', () => {
  const checks = extractCompanyChecks({
    summaryStatus: 'NEEDS_REVIEW',
    rules: [
      {
        ruleId: 'R07',
        status: 'NEEDS_REVIEW',
        verificationNeeded: 'Cần kiểm tra quyền đại diện HR trong CompanyRecruiter.',
        findings: [
          {
            code: 'EMAIL_WEBSITE_DOMAIN_MISMATCH',
            severity: 'HIGH',
            summary: 'Tên miền email doanh nghiệp của HR không khớp với website.',
            observed: 'other.vn',
            expectedOrReference: 'example.vn',
          },
        ],
      },
      {
        ruleId: 'R08',
        status: 'NOT_EVALUATED',
        verificationNeeded: 'Admin cần tự đối chiếu tên miền chính thức nếu có nghi ngờ.',
        findings: [
          {
            code: 'NO_TRUSTED_REFERENCE_SOURCE',
            severity: 'INFO',
            summary: 'Hệ thống chưa cấu hình nguồn dữ liệu doanh nghiệp.',
          },
        ],
      },
    ],
  })

  assert.equal(checks.length, 3)
  assert.equal(checks[0].severity, 'HIGH')
  assert.match(checks[0].detail, /other\.vn/)
  assert.ok(checks.every((item) => !/CompanyRecruiter|NO_TRUSTED_REFERENCE_SOURCE|\bR0[78]\b/.test(item.text)))
})
