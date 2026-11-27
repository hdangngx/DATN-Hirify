import { Building2, RefreshCw, ShieldAlert, ShieldCheck, Info } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import adminApi from '../../services/adminApi'
import {
  findRuleResult,
  formatVerificationSourceLabel,
  getCompanyVerificationStatusMeta,
  getFindingSeverityMeta,
  getMembershipStatusLabel,
} from '../../utils/companyVerification'
import { formatDateTime, sanitizeErrorMessage } from '../../utils/hybridModeration'

function VerificationRuleCard({ rule }) {
  const meta = getCompanyVerificationStatusMeta(rule.status)
  const findings = Array.isArray(rule.findings) ? rule.findings : []
  const hasAlerts = findings.some((f) => f?.severity === 'HIGH' || f?.severity === 'MEDIUM')

  return (
    <article
      className="rounded-xl border border-[#e1e6dd] bg-[#fcfdfb] p-3.5"
      data-testid={`verification-rule-${rule.ruleId}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-md border border-[#d6ddd2] bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-ink">
              {rule.ruleId}
            </span>
            <h4 className="m-0 text-sm font-semibold text-ink">{rule.title}</h4>
          </div>
          <p className="mt-1 text-xs leading-5 text-muted">{rule.verificationNeeded}</p>
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
          data-status={rule.status}
        >
          {rule.status === 'NO_CONFLICT_FOUND' ? (
            <ShieldCheck size={13} aria-hidden="true" />
          ) : rule.status === 'NEEDS_REVIEW' ? (
            <ShieldAlert size={13} aria-hidden="true" />
          ) : (
            <Info size={13} aria-hidden="true" />
          )}
          <span>{meta.label}</span>
        </span>
      </div>

      <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-1.5 border-t border-[#eef2eb] pt-2.5 text-xs sm:grid-cols-3">
        <div>
          <dt className="text-[11px] font-medium text-muted">Nguồn đối chiếu</dt>
          <dd className="m-0 font-medium text-ink">
            {formatVerificationSourceLabel(rule.referenceSource)}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] font-medium text-muted">Thời điểm kiểm tra</dt>
          <dd className="m-0 font-medium text-ink tabular-nums">
            {formatDateTime(rule.checkedAt, { assumeUtc: true })}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] font-medium text-muted">Phiên bản quy tắc</dt>
          <dd className="m-0 font-mono text-[11px] text-ink">{rule.ruleVersion || '—'}</dd>
        </div>
      </dl>

      {findings.length > 0 && (
        <details className="hybrid-details mt-3" open={hasAlerts}>
          <summary className="hybrid-details-summary">
            <span>
              Căn cứ phát hiện ({findings.length})
            </span>
          </summary>
          <ul className="m-0 mt-2 grid list-none gap-2 p-0">
            {findings.map((finding, idx) => {
              const sev = getFindingSeverityMeta(finding.severity)
              return (
                <li
                  key={`${finding.code || 'finding'}-${idx}`}
                  className="rounded-lg border border-[#e6ebe2] bg-white px-3 py-2 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold text-ink">
                      {finding.code}
                    </span>
                    <span className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${sev.className}`}>
                      {sev.label}
                    </span>
                  </div>
                  <p className="mt-1 mb-0 leading-5 text-ink">{finding.summary}</p>
                  {(finding.observed || finding.expectedOrReference) && (
                    <div className="mt-1.5 grid gap-1 text-[11px] text-muted sm:grid-cols-2">
                      {finding.observed && (
                        <div>
                          <span className="font-semibold">Ghi nhận:</span>{' '}
                          <span className="break-all text-ink">{finding.observed}</span>
                        </div>
                      )}
                      {finding.expectedOrReference && (
                        <div>
                          <span className="font-semibold">Đối chiếu:</span>{' '}
                          <span className="break-all text-ink">{finding.expectedOrReference}</span>
                        </div>
                      )}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </details>
      )}
    </article>
  )
}

export default function CompanyVerificationSection({ jobId }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const loadVerification = useCallback(
    async (signal) => {
      if (!jobId) return
      setLoading(true)
      setError('')
      try {
        const res = await adminApi.getJobCompanyVerification(jobId, { signal })
        setData(res || null)
      } catch (err) {
        if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') return
        setError(sanitizeErrorMessage(err?.response?.data?.message || err?.message))
      } finally {
        setLoading(false)
      }
    },
    [jobId]
  )

  useEffect(() => {
    const controller = new AbortController()
    loadVerification(controller.signal)
    return () => controller.abort()
  }, [loadVerification])

  const handleRefresh = async () => {
    if (!jobId || refreshing) return
    setRefreshing(true)
    setError('')
    try {
      const res = await adminApi.refreshJobCompanyVerification(jobId)
      setData(res || null)
    } catch (err) {
      setError(sanitizeErrorMessage(err?.response?.data?.message || err?.message))
    } finally {
      setRefreshing(false)
    }
  }

  const summaryMeta = getCompanyVerificationStatusMeta(data?.summaryStatus)
  const r07 = findRuleResult(data, 'R07')
  const r08 = findRuleResult(data, 'R08')
  const profile = data?.companyProfile

  return (
    <section
      className="hybrid-section"
      aria-labelledby="hybrid-company-verification-heading"
      data-testid="company-verification-section"
    >
      <div className="hybrid-section-head">
        <h3 id="hybrid-company-verification-heading" className="hybrid-section-title">
          <Building2 size={16} aria-hidden="true" />
          <span>Nhóm 3 · Xác minh doanh nghiệp (R07 / R08)</span>
        </h3>
        <div className="flex flex-wrap items-center gap-2">
          {data && (
            <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${summaryMeta.badgeClass}`}>
              {summaryMeta.label}
            </span>
          )}
          <button
            type="button"
            className="btn-secondary !px-2.5 !py-1 !text-xs"
            onClick={handleRefresh}
            disabled={loading || refreshing}
          >
            <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} aria-hidden="true" />
            <span>{refreshing ? 'Đang kiểm tra...' : 'Kiểm tra lại'}</span>
          </button>
        </div>
      </div>

      <div className="hybrid-section-body">
        <div className="rounded-lg border border-[#e5ebe1] bg-[#f8f9f6] px-3 py-2 text-xs leading-5 text-muted">
          <strong>Lớp xác minh độc lập:</strong> Đánh giá tính nhất quán hồ sơ (R07) và dấu hiệu mạo danh
          doanh nghiệp (R08) trực tiếp từ dữ liệu PostgreSQL; không làm thay đổi điểm XLM-R, R01–R06 và không
          tự động duyệt hay từ chối tin. Trạng thái <code>APPROVED</code> nội bộ không mặc nhiên đồng nghĩa
          thông tin tự khai đã được xác minh từ cơ quan bên ngoài.
        </div>

        {loading && !data && (
          <div className="space-y-2" aria-busy="true">
            <div className="p26c-skel h-20 w-full" />
            <div className="p26c-skel h-20 w-full" />
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-[#f1b8b5] bg-[#fdf1f0] px-3 py-2 text-xs text-[#9b1c1c]">
            {error}
          </div>
        )}

        {data && (
          <>
            {data.staleInvalidated && (
              <div className="rounded-lg border border-[#f3d9a4] bg-[#fef9ec] px-3 py-2 text-xs text-[#92400e]">
                Hồ sơ doanh nghiệp hoặc quyền đại diện nhà tuyển dụng vừa thay đổi; kết quả R07/R08 đã được
                làm mới mà không cần chạy lại XLM-R.
              </div>
            )}

            <div className="grid gap-3">
              {r07 && <VerificationRuleCard rule={r07} />}
              {r08 && <VerificationRuleCard rule={r08} />}
            </div>

            {profile && (
              <details className="hybrid-details">
                <summary className="hybrid-details-summary">
                  <span>
                    Dữ liệu doanh nghiệp &amp; tài khoản HR đã đối chiếu ({profile.approvedActiveRecruiters}/
                    {profile.totalRecruiters} HR hoạt động)
                  </span>
                </summary>
                <div className="mt-2.5 grid gap-3 rounded-lg border border-[#e5ebe1] bg-[#fafbf8] p-3 text-xs">
                  <dl className="hybrid-kv-grid m-0">
                    <div>
                      <dt className="hybrid-kv-label">Trạng thái doanh nghiệp nội bộ</dt>
                      <dd className="hybrid-kv-val m-0">{profile.internalCompanyStatus || '—'}</dd>
                    </div>
                    <div>
                      <dt className="hybrid-kv-label">Xác minh bên ngoài</dt>
                      <dd className="hybrid-kv-val m-0">
                        {data.externallyVerified
                          ? `Khớp nguồn ${data.referenceSource}`
                          : formatVerificationSourceLabel(data.referenceSource)}
                      </dd>
                    </div>
                    <div>
                      <dt className="hybrid-kv-label">Website tự khai báo</dt>
                      <dd className="hybrid-kv-val m-0">
                        {profile.websiteDomain
                          ? `${profile.websiteDomain} (gốc: ${profile.websiteRegistrableDomain})`
                          : profile.websiteRaw || 'Chưa khai báo'}
                      </dd>
                    </div>
                    <div>
                      <dt className="hybrid-kv-label">Dấu vân tay ngữ cảnh</dt>
                      <dd className="hybrid-kv-val m-0 font-mono text-[11px]">
                        {data.contextFingerprint ? `${data.contextFingerprint.slice(0, 16)}…` : '—'}
                      </dd>
                    </div>
                  </dl>

                  {Array.isArray(profile.recruiterContacts) && profile.recruiterContacts.length > 0 && (
                    <div>
                      <div className="mb-1.5 text-[11px] font-semibold text-muted">
                        Thành viên đại diện CompanyRecruiter
                      </div>
                      <ul className="m-0 grid list-none gap-1.5 p-0">
                        {profile.recruiterContacts.map((member, idx) => (
                          <li
                            key={`${member.userId || idx}`}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#e6ebe2] bg-white px-2.5 py-1.5"
                          >
                            <div className="min-w-0">
                              <span className="font-semibold text-ink">
                                {member.fullName || `HR #${member.userId}`}
                              </span>{' '}
                              <span className="text-muted">({member.role})</span>
                              {member.emailDomain && (
                                <span className="ml-2 font-mono text-[11px] text-muted">
                                  @{member.emailDomain}
                                  {member.personalWebmail ? ' · email cá nhân' : ''}
                                </span>
                              )}
                            </div>
                            <span className="rounded-full border border-[#d6ddd2] bg-[#f4f6f2] px-2 py-0.5 text-[11px] font-medium text-ink">
                              {getMembershipStatusLabel(member.membershipStatus)}
                              {!member.active ? ' · Tài khoản khóa' : ''}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </details>
            )}
          </>
        )}
      </div>
    </section>
  )
}
