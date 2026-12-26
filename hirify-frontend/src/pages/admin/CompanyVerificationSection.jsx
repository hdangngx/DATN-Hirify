import { AlertCircle, Building2, CheckCircle2, Info, RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import adminApi from '../../services/adminApi'
import {
  extractCompanyChecks,
  getCompanyVerificationStatusMeta,
} from '../../utils/companyVerification'
import { formatCompanyStatus, sanitizeErrorMessage } from '../../utils/hybridModeration'

function VerificationStatusBadge({ status, label }) {
  return (
    <span
      className="hybrid-badge"
      data-tone={
        status === 'NO_CONFLICT_FOUND'
          ? 'positive'
          : status === 'NEEDS_REVIEW'
          ? 'danger'
          : status === 'INSUFFICIENT_DATA'
          ? 'warning'
          : 'neutral'
      }
      data-status={status || 'NOT_EVALUATED'}
    >
      {status === 'NO_CONFLICT_FOUND' ? (
        <ShieldCheck size={13} aria-hidden="true" />
      ) : status === 'NEEDS_REVIEW' ? (
        <ShieldAlert size={13} aria-hidden="true" />
      ) : (
        <Info size={13} aria-hidden="true" />
      )}
      <span>{label}</span>
    </span>
  )
}

export default function CompanyVerificationSection({
  jobId,
  embedded = false,
  data: controlledData,
  loading: controlledLoading,
  refreshing: controlledRefreshing,
  error: controlledError,
  onRefresh: controlledRefresh,
}) {
  const isControlled = controlledRefresh !== undefined
  const [internalData, setInternalData] = useState(null)
  const [internalLoading, setInternalLoading] = useState(false)
  const [internalRefreshing, setInternalRefreshing] = useState(false)
  const [internalError, setInternalError] = useState('')

  const loadVerification = useCallback(
    async (signal) => {
      if (!jobId || isControlled) return
      setInternalLoading(true)
      setInternalError('')
      try {
        const res = await adminApi.getJobCompanyVerification(jobId, { signal })
        setInternalData(res || null)
      } catch (err) {
        if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') return
        setInternalError(sanitizeErrorMessage(err?.response?.data?.message || err?.message))
      } finally {
        setInternalLoading(false)
      }
    },
    [jobId, isControlled]
  )

  useEffect(() => {
    if (isControlled) return undefined
    const controller = new AbortController()
    loadVerification(controller.signal)
    return () => controller.abort()
  }, [isControlled, loadVerification])

  const handleInternalRefresh = async () => {
    if (!jobId || internalRefreshing) return
    setInternalRefreshing(true)
    setInternalError('')
    try {
      const res = await adminApi.refreshJobCompanyVerification(jobId)
      setInternalData(res || null)
    } catch (err) {
      setInternalError(sanitizeErrorMessage(err?.response?.data?.message || err?.message))
    } finally {
      setInternalRefreshing(false)
    }
  }

  const data = isControlled ? controlledData : internalData
  const loading = isControlled ? Boolean(controlledLoading) : internalLoading
  const refreshing = isControlled ? Boolean(controlledRefreshing) : internalRefreshing
  const error = isControlled ? controlledError : internalError
  const onRefresh = isControlled ? controlledRefresh : handleInternalRefresh

  const summaryMeta = getCompanyVerificationStatusMeta(data?.summaryStatus)
  const profile = data?.companyProfile
  const checks = extractCompanyChecks(data)
  const companyApproval = profile?.internalCompanyStatus
    ? formatCompanyStatus(profile.internalCompanyStatus)
    : null
  const websiteText = profile?.websiteDomain || profile?.websiteRaw || 'Chưa khai báo website'

  const content = (
    <>
      <div className="mod-block-head">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="mod-block-title">
              <Building2 size={14} className="text-jade-700" aria-hidden="true" />
              <span>Xác minh doanh nghiệp</span>
            </h4>
            <span className="text-[11px] text-muted">Độc lập với phân tích nội dung</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {data && <VerificationStatusBadge status={data.summaryStatus} label={summaryMeta.label} />}
          <button
            type="button"
            className="mod-mini-btn"
            onClick={onRefresh}
            disabled={loading || refreshing}
          >
            <RefreshCw size={12} className={refreshing ? 'animate-spin' : ''} aria-hidden="true" />
            <span>{refreshing ? 'Đang kiểm tra...' : 'Kiểm tra lại'}</span>
          </button>
        </div>
      </div>

      {loading && !data && (
        <div className="mt-2.5 space-y-2" role="status" aria-label="Đang tải thông tin xác minh doanh nghiệp">
          <div className="admin-ui-skel h-4 w-56" />
          <div className="admin-ui-skel h-10 w-full" />
        </div>
      )}

      {error && (
        <div className="mt-2.5 rounded-lg border border-[#f1b8b5] bg-[#fdf1f0] px-3 py-2 text-xs text-[#9b1c1c]" role="alert">
          {error}
        </div>
      )}

      {data && (
        <div className="mt-2.5 space-y-2 text-xs">
          {data.staleInvalidated && (
            <div className="rounded-lg border border-[#f3d9a4] bg-[#fef9ec] px-3 py-2 text-[#92400e]">
              Hồ sơ doanh nghiệp hoặc nhân sự đại diện vừa cập nhật; kết quả xác minh đã được làm mới.
            </div>
          )}

          {profile && (
            <p className="m-0 text-xs text-muted">
              {companyApproval && (
                <>
                  <span className="font-medium text-ink">{companyApproval.label}</span>
                  {' · '}
                </>
              )}
              <span>Website: </span>
              <span className="font-medium text-ink">{websiteText}</span>
              {' · '}
              <span className="tabular-nums">
                {profile.approvedActiveRecruiters ?? 0}/{profile.totalRecruiters ?? 0} nhân sự đại diện hoạt động
              </span>
            </p>
          )}

          {data.summaryStatus === 'NO_CONFLICT_FOUND' && checks.length === 0 ? (
            <p className="m-0 flex items-center gap-2 text-xs font-medium text-[#1e5c33]">
              <CheckCircle2 size={14} className="shrink-0" aria-hidden="true" />
              <span>Không phát hiện mâu thuẫn trong hồ sơ doanh nghiệp hiện có.</span>
            </p>
          ) : checks.length === 0 ? (
            <p className="m-0 text-xs text-muted">{summaryMeta.description}</p>
          ) : (
            <ul className="mod-check-list">
              {checks.map((item) => (
                <li
                  key={item.key}
                  className="mod-check-item"
                  data-severity={item.severity}
                >
                  {item.severity === 'HIGH' ? (
                    <ShieldAlert size={14} className="mt-0.5 shrink-0 text-[#b42318]" aria-hidden="true" />
                  ) : item.severity === 'MEDIUM' ? (
                    <AlertCircle size={14} className="mt-0.5 shrink-0 text-[#b45309]" aria-hidden="true" />
                  ) : (
                    <Info size={14} className="mt-0.5 shrink-0 text-muted" aria-hidden="true" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="m-0 leading-relaxed text-ink">{item.text}</p>
                    {item.detail && (
                      <p className="mt-0.5 mb-0 text-[11px] text-muted">{item.detail}</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </>
  )

  if (embedded) {
    return (
      <div className="mod-block" data-testid="company-verification-section">
        {content}
      </div>
    )
  }

  return (
    <section
      className="hybrid-section"
      aria-label="Xác minh doanh nghiệp"
      data-testid="company-verification-section"
    >
      <div className="hybrid-section-body">{content}</div>
    </section>
  )
}
