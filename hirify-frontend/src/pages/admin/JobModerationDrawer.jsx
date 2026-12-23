import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  Globe,
  Loader2,
  Mail,
  MapPin,
  MinusCircle,
  Phone,
  RefreshCw,
  RotateCw,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
  XCircle,
} from 'lucide-react'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import DashboardDialog from '../../components/DashboardDialog'
import StatusBadge from '../../components/StatusBadge'
import adminApi from '../../services/adminApi'
import {
  findRuleResult,
  formatVerificationSourceLabel,
  getCompanyVerificationStatusMeta,
  getFindingSeverityMeta,
  getMembershipStatusLabel,
} from '../../utils/companyVerification'
import {
  formatCategory,
  formatDateTime,
  formatJobType,
  formatMlScoreLabel,
  formatSalaryRange,
  getAiContentSummary,
  getAiResultMeta,
  getAnalysisStateMeta,
  getPriorityMeta,
  getRuleSeverityMeta,
  getScannerMeta,
  getThresholdComparisonMeta,
  isAutomationActive,
  isContentHashChanged,
  sanitizeErrorMessage,
  shouldPollHybridView,
} from '../../utils/hybridModeration'
import CompanyVerificationSection from './CompanyVerificationSection'

const POLL_INTERVAL_MS = 2500

function ResultIcon({ code }) {
  if (code === 'NEEDS_REVIEW' || code === 'HIGH' || code === 'ELEVATED') {
    return <AlertTriangle size={13} aria-hidden="true" />
  }
  if (code === 'SAFE' || code === 'STANDARD') {
    return <ShieldCheck size={13} aria-hidden="true" />
  }
  if (code === 'PENDING') return <Clock size={13} aria-hidden="true" />
  if (code === 'PROCESSING') return <Loader2 size={13} className="animate-spin" aria-hidden="true" />
  if (code === 'RETRY_PENDING') return <RotateCw size={13} aria-hidden="true" />
  if (code === 'FAILED') return <XCircle size={13} aria-hidden="true" />
  return <MinusCircle size={13} aria-hidden="true" />
}

function buildContentSignals(assessment, currentJob) {
  const items = []
  const ruleHits = Array.isArray(assessment?.ruleHits) ? assessment.ruleHits : []

  for (const hit of ruleHits) {
    const sev = getRuleSeverityMeta(hit.severity)
    items.push({
      key: `rule-${hit.ruleId}`,
      label: hit.label,
      guidance: hit.reviewGuidance || '',
      tone: sev.tone,
      severityLabel: sev.label,
      countText: hit.matchCount > 1 ? `${hit.matchCount} lần` : '',
    })
  }

  if (
    ['MALICIOUS', 'SUSPICIOUS'].includes(currentJob?.scannerRiskLevel) &&
    currentJob?.scannerWarning
  ) {
    const scannerMeta = getScannerMeta(currentJob.scannerRiskLevel)
    items.push({
      key: 'scanner-warning',
      label: 'Cảnh báo bảo mật nội dung',
      guidance: currentJob.scannerWarning,
      tone: scannerMeta.tone,
      severityLabel: scannerMeta.label,
      countText: '',
    })
  }

  return items
}

export default function JobModerationDrawer({
  job,
  onClose,
  onApprove,
  onOpenReject,
  onJobUpdated,
  actionLoading = false,
}) {
  const titleId = useId()
  const gaugeLabelId = useId()
  const [currentJob, setCurrentJob] = useState(job)
  const [hybridView, setHybridView] = useState(null)
  const [loadingHybrid, setLoadingHybrid] = useState(true)
  const [hybridError, setHybridError] = useState('')
  const [analyzing, setAnalyzing] = useState(false)
  const [actionFeedback, setActionFeedback] = useState('')

  const [companyVerification, setCompanyVerification] = useState(null)
  const [loadingVerification, setLoadingVerification] = useState(true)
  const [refreshingVerification, setRefreshingVerification] = useState(false)
  const [verificationError, setVerificationError] = useState('')

  const requestSeq = useRef(0)
  const verificationSeq = useRef(0)
  const activeJobId = useRef(job?.id ?? null)
  const currentJobRef = useRef(job)
  const abortRef = useRef(null)
  const verificationAbortRef = useRef(null)

  useEffect(() => {
    setCurrentJob(job)
    currentJobRef.current = job
    activeJobId.current = job?.id ?? null
  }, [job])

  const fetchHybridState = useCallback(
    async ({ silent = false } = {}) => {
      const targetId = activeJobId.current
      if (!targetId) return

      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller
      const seq = ++requestSeq.current

      if (!silent) setLoadingHybrid(true)
      setHybridError('')

      try {
        const view = await adminApi.getJobHybridModeration(targetId, { signal: controller.signal })
        if (seq !== requestSeq.current || activeJobId.current !== targetId) return
        setHybridView(view)

        if (isContentHashChanged(currentJobRef.current, view)) {
          try {
            const refreshedDetail = await adminApi.getHybridModerationJobDetail(targetId, {
              signal: controller.signal,
            })
            if (seq !== requestSeq.current || activeJobId.current !== targetId) return
            setCurrentJob(refreshedDetail)
            currentJobRef.current = refreshedDetail
            onJobUpdated?.()
          } catch {
            // Keep view even if optional detail refresh fails.
          }
        }
      } catch (err) {
        if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') return
        if (seq !== requestSeq.current || activeJobId.current !== targetId) return
        setHybridError(
          sanitizeErrorMessage(
            err?.response?.data?.message || err?.message || 'Không thể tải kết quả phân tích AI.'
          )
        )
      } finally {
        if (seq === requestSeq.current && activeJobId.current === targetId && !silent) {
          setLoadingHybrid(false)
        }
      }
    },
    [onJobUpdated]
  )

  const fetchCompanyVerification = useCallback(async () => {
    const targetId = activeJobId.current
    if (!targetId) return

    verificationAbortRef.current?.abort()
    const controller = new AbortController()
    verificationAbortRef.current = controller
    const seq = ++verificationSeq.current

    setLoadingVerification(true)
    setVerificationError('')
    try {
      const res = await adminApi.getJobCompanyVerification(targetId, { signal: controller.signal })
      if (seq !== verificationSeq.current || activeJobId.current !== targetId) return
      setCompanyVerification(res || null)
    } catch (err) {
      if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') return
      if (seq !== verificationSeq.current || activeJobId.current !== targetId) return
      setVerificationError(sanitizeErrorMessage(err?.response?.data?.message || err?.message))
    } finally {
      if (seq === verificationSeq.current && activeJobId.current === targetId) {
        setLoadingVerification(false)
      }
    }
  }, [])

  useEffect(() => {
    setHybridView(null)
    setCompanyVerification(null)
    setActionFeedback('')
    setHybridError('')
    setVerificationError('')
    fetchHybridState({ silent: false })
    fetchCompanyVerification()
    return () => {
      requestSeq.current++
      verificationSeq.current++
      abortRef.current?.abort()
      verificationAbortRef.current?.abort()
    }
  }, [job?.id, fetchHybridState, fetchCompanyVerification])

  // Bounded polling ONLY while task is active and page is visible.
  const shouldPoll = shouldPollHybridView(hybridView, currentJob?.status)
  useEffect(() => {
    if (!shouldPoll) return undefined

    let timerId = null
    const startPolling = () => {
      if (timerId != null || document.hidden) return
      timerId = window.setInterval(() => {
        if (!document.hidden) {
          fetchHybridState({ silent: true })
        }
      }, POLL_INTERVAL_MS)
    }

    const stopPolling = () => {
      if (timerId != null) {
        window.clearInterval(timerId)
        timerId = null
      }
    }

    const handleVisibility = () => {
      if (document.hidden) {
        stopPolling()
      } else {
        fetchHybridState({ silent: true })
        startPolling()
      }
    }

    startPolling()
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      stopPolling()
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [shouldPoll, fetchHybridState])

  const handleManualRefresh = async () => {
    setActionFeedback('')
    const targetId = activeJobId.current
    if (!targetId) return
    const seq = ++requestSeq.current
    const vSeq = ++verificationSeq.current
    setLoadingHybrid(true)
    setLoadingVerification(true)
    setHybridError('')
    setVerificationError('')
    try {
      const [detail, view, verification] = await Promise.all([
        adminApi.getHybridModerationJobDetail(targetId),
        adminApi.getJobHybridModeration(targetId),
        adminApi.getJobCompanyVerification(targetId).catch(() => null),
      ])
      if (seq !== requestSeq.current || activeJobId.current !== targetId) return
      setCurrentJob(detail)
      currentJobRef.current = detail
      setHybridView(view)
      if (vSeq === verificationSeq.current && verification) {
        setCompanyVerification(verification)
      }
      onJobUpdated?.()
    } catch (err) {
      if (seq !== requestSeq.current || activeJobId.current !== targetId) return
      setHybridError(
        sanitizeErrorMessage(
          err?.response?.data?.message || err?.message || 'Không thể làm mới dữ liệu kiểm duyệt.'
        )
      )
    } finally {
      if (seq === requestSeq.current && activeJobId.current === targetId) {
        setLoadingHybrid(false)
        setLoadingVerification(false)
      }
    }
  }

  const handleRefreshVerification = async () => {
    const targetId = activeJobId.current
    if (!targetId || refreshingVerification) return
    setRefreshingVerification(true)
    setVerificationError('')
    const seq = ++verificationSeq.current
    try {
      const res = await adminApi.refreshJobCompanyVerification(targetId)
      if (seq !== verificationSeq.current || activeJobId.current !== targetId) return
      setCompanyVerification(res || null)
    } catch (err) {
      if (seq !== verificationSeq.current || activeJobId.current !== targetId) return
      setVerificationError(sanitizeErrorMessage(err?.response?.data?.message || err?.message))
    } finally {
      if (activeJobId.current === targetId) {
        setRefreshingVerification(false)
      }
    }
  }

  const handleTriggerAnalyze = async () => {
    const targetId = activeJobId.current
    if (!targetId || analyzing) return
    setAnalyzing(true)
    setHybridError('')
    setActionFeedback('')
    const seq = ++requestSeq.current
    try {
      const view = await adminApi.analyzeJobHybridModeration(targetId)
      if (seq !== requestSeq.current || activeJobId.current !== targetId) return
      setHybridView(view)
      if (view?.analysisStatus === 'DISABLED') {
        setActionFeedback('Tính năng phân tích AI hiện đang tắt trong cấu hình hệ thống.')
      } else if (isAutomationActive(view?.automation)) {
        setActionFeedback('Đã gửi yêu cầu phân tích lại. Kết quả sẽ tự cập nhật khi hoàn tất.')
      } else {
        setActionFeedback('Đã cập nhật kết quả phân tích AI mới nhất.')
      }
      onJobUpdated?.()
    } catch (err) {
      if (seq !== requestSeq.current || activeJobId.current !== targetId) return
      setHybridError(
        sanitizeErrorMessage(
          err?.response?.data?.message || err?.message || 'Không thể gửi yêu cầu phân tích AI.'
        )
      )
    } finally {
      if (activeJobId.current === targetId) {
        setAnalyzing(false)
      }
    }
  }

  if (!currentJob) return null

  const effectiveHybrid = hybridView || currentJob.hybrid || {}
  const hybridEnabled = currentJob.hybrid?.hybridEnabled ?? effectiveHybrid.analysisStatus !== 'DISABLED'
  const analysisMeta = getAnalysisStateMeta(effectiveHybrid)
  const aiBadgeMeta = getAiResultMeta(effectiveHybrid)
  const priorityMeta = getPriorityMeta(
    effectiveHybrid.assessment?.reviewPriority ?? currentJob.hybrid?.reviewPriority,
    effectiveHybrid.analysisStatus
  )
  const assessment = hybridView?.assessment || null
  const automation = effectiveHybrid.automation || null
  const scannerMeta = getScannerMeta(currentJob.scannerRiskLevel)

  const modelThreshold =
    assessment?.modelInfo?.threshold ?? assessment?.modelInfo?.englishThreshold
  const thresholdMeta =
    effectiveHybrid.analysisStatus === 'COMPLETED' && assessment
      ? getThresholdComparisonMeta(assessment.mlScore, modelThreshold)
      : null

  const aiSummaryText = getAiContentSummary({
    analysisStatus: effectiveHybrid.analysisStatus,
    priorityCode: priorityMeta.code,
    automationState: automation?.state,
  })

  const contentSignals =
    effectiveHybrid.analysisStatus === 'COMPLETED' && assessment
      ? buildContentSignals(assessment, currentJob)
      : []

  const canAnalyze =
    hybridEnabled &&
    currentJob.status === 'PENDING_APPROVAL' &&
    !analyzing &&
    !analysisMeta.active

  const r07 = findRuleResult(companyVerification, 'R07')
  const r08 = findRuleResult(companyVerification, 'R08')
  const companyProfile = companyVerification?.companyProfile

  return (
    <DashboardDialog
      labelledBy={titleId}
      onClose={onClose}
      drawer
      drawerSide="right"
      dismissOnBackdrop
    >
      <div className="hybrid-drawer-shell">
        {/* 1. Thông tin tin tuyển dụng */}
        <header className="hybrid-drawer-head">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="mb-1.5 flex flex-wrap items-center gap-2">
                <StatusBadge status={currentJob.status} />
                <span className="text-xs font-medium text-muted tabular-nums">#{currentJob.id}</span>
              </div>
              <h2 id={titleId} className="text-lg font-bold tracking-[-0.02em] text-ink">
                {currentJob.title}
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                  <Building2 size={13} className="text-muted" aria-hidden="true" />
                  {currentJob.company?.name || 'Chưa gắn doanh nghiệp'}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin size={13} className="text-muted" aria-hidden="true" />
                  {currentJob.location || 'Chưa cập nhật địa điểm'}
                </span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Clock size={13} className="text-muted" aria-hidden="true" />
                  Đăng ngày {formatDateTime(currentJob.createdAt)}
                </span>
              </div>
            </div>
            <button
              type="button"
              data-initial-focus
              onClick={onClose}
              aria-label="Đóng chi tiết kiểm duyệt"
              className="admin-icon-action"
            >
              <X size={19} aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Scrollable Content */}
        <div className="hybrid-drawer-body thin-scrollbar">
          {actionFeedback && (
            <div className="admin-feedback" data-kind="note" role="status">
              {actionFeedback}
            </div>
          )}
          {hybridError && (
            <div className="admin-feedback" role="alert">
              {hybridError}
            </div>
          )}

          {/* 2. Kết quả kiểm duyệt */}
          <section className="mod-summary-card" aria-labelledby="mod-summary-heading">
            <div className="mod-summary-head">
              <h3 id="mod-summary-heading" className="hybrid-section-title">
                Kết quả kiểm duyệt
              </h3>
            </div>

            {/* 2A. Phân tích bằng AI */}
            <div className="mod-block">
              <div className="mod-block-head">
                <h4 className="mod-block-title" id={gaugeLabelId}>
                  <Sparkles size={14} className="text-jade-700" aria-hidden="true" />
                  <span>Phân tích bằng AI</span>
                </h4>
                <span className="hybrid-badge" data-tone={aiBadgeMeta.tone}>
                  <ResultIcon code={aiBadgeMeta.code} />
                  <span>{aiBadgeMeta.label}</span>
                </span>
              </div>

              {loadingHybrid && !hybridView ? (
                <div className="mt-2.5 space-y-2" role="status" aria-label="Đang tải kết quả phân tích AI">
                  <div className="p26c-skel h-6 w-36" />
                  <div className="p26c-skel h-3 w-full" />
                </div>
              ) : effectiveHybrid.analysisStatus === 'COMPLETED' && assessment ? (
                <div className="mt-2.5 space-y-2.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-bold tracking-tight text-ink tabular-nums">
                        {formatMlScoreLabel(assessment.mlScore)}
                      </span>
                      <span className="text-xs text-muted">Điểm rủi ro nội dung</span>
                    </div>
                    {thresholdMeta?.label && (
                      <span
                        className={`text-xs font-semibold tabular-nums ${
                          thresholdMeta.aboveThreshold ? 'text-[#9a4b06]' : 'text-[#245130]'
                        }`}
                      >
                        {thresholdMeta.label}
                      </span>
                    )}
                  </div>

                  {thresholdMeta && (
                    <div className="mod-risk-gauge">
                      <div
                        className="mod-risk-track"
                        role="meter"
                        aria-labelledby={gaugeLabelId}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Number(thresholdMeta.score100.toFixed(1))}
                        aria-valuetext={`${thresholdMeta.scoreText} trên 100${
                          thresholdMeta.label ? `, ${thresholdMeta.label}` : ''
                        }`}
                      >
                        <div
                          className={`mod-risk-fill ${
                            priorityMeta.code === 'NEEDS_REVIEW' ? 'is-review' : 'is-safe'
                          }`}
                          style={{ width: `${thresholdMeta.score100}%` }}
                        />
                        {thresholdMeta.threshold100 != null && (
                          <span
                            className="mod-risk-threshold-pin"
                            style={{ left: `${thresholdMeta.threshold100}%` }}
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <div className="mod-risk-scale" aria-hidden="true">
                        <span>0</span>
                        {thresholdMeta.thresholdText != null && (
                          <span>Ngưỡng cảnh báo: {thresholdMeta.thresholdText}</span>
                        )}
                        <span>100</span>
                      </div>
                    </div>
                  )}

                  <p className="m-0 text-xs leading-relaxed text-muted">{aiSummaryText}</p>
                </div>
              ) : (
                <div className="mt-2.5 space-y-2">
                  <p className="m-0 text-xs leading-relaxed text-muted">{aiSummaryText}</p>
                  {(automation?.lastError || effectiveHybrid.message) &&
                    ['FAILED', 'RETRY_PENDING', 'UNAVAILABLE'].includes(analysisMeta.key) && (
                      <div className="rounded-lg border border-[#f0c2be] bg-[#fbeceb] px-3 py-2 text-xs text-[#962b25]" role="alert">
                        {sanitizeErrorMessage(automation?.lastError || effectiveHybrid.message)}
                      </div>
                    )}
                </div>
              )}
            </div>

            {/* 2B. Dấu hiệu rủi ro */}
            <div className="mod-block">
              <div className="mod-block-head">
                <h4 className="mod-block-title">
                  <AlertTriangle size={14} className="text-jade-700" aria-hidden="true" />
                  <span>Dấu hiệu rủi ro</span>
                </h4>
                {contentSignals.length > 0 && (
                  <span className="hybrid-badge" data-tone="warning">
                    {contentSignals.length} dấu hiệu
                  </span>
                )}
              </div>

              <div className="mt-2 text-xs">
                {loadingHybrid && !hybridView ? (
                  <div className="p26c-skel h-4 w-64" />
                ) : effectiveHybrid.analysisStatus !== 'COMPLETED' || !assessment ? (
                  <p className="m-0 text-muted">Chưa có kết quả kiểm tra dấu hiệu rủi ro.</p>
                ) : contentSignals.length === 0 ? (
                  <p className="m-0 flex items-center gap-2 font-medium text-[#1e5c33]">
                    <CheckCircle2 size={14} className="shrink-0" aria-hidden="true" />
                    <span>Không phát hiện dấu hiệu rủi ro nào trong nội dung tin tuyển dụng.</span>
                  </p>
                ) : (
                  <ul className="mod-signal-list">
                    {contentSignals.map((sig) => (
                      <li key={sig.key} className="mod-signal-item">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-ink">{sig.label}</span>
                          <div className="flex items-center gap-1.5">
                            {sig.countText && (
                              <span className="text-[11px] font-medium text-muted tabular-nums">
                                {sig.countText}
                              </span>
                            )}
                            <span className="hybrid-badge" data-tone={sig.tone}>
                              {sig.severityLabel}
                            </span>
                          </div>
                        </div>
                        {sig.guidance && (
                          <p className="mt-1 mb-0 leading-relaxed text-muted">{sig.guidance}</p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* 2C. Xác minh doanh nghiệp */}
            <CompanyVerificationSection
              embedded
              jobId={currentJob.id}
              data={companyVerification}
              loading={loadingVerification}
              refreshing={refreshingVerification}
              error={verificationError}
              onRefresh={handleRefreshVerification}
            />

            {/* Lưu ý ngắn gọn về quyền quyết định */}
            <div className="mod-disclaimer-bar">
              Kết quả AI chỉ hỗ trợ kiểm duyệt, quyết định cuối cùng thuộc về quản trị viên.
            </div>
          </section>

          {/* Nội dung tin tuyển dụng */}
          <section className="hybrid-section" aria-labelledby="hybrid-sec-content">
            <div className="hybrid-section-head">
              <h3 id="hybrid-sec-content" className="hybrid-section-title">
                Nội dung tin tuyển dụng
              </h3>
            </div>

            <div className="hybrid-section-body">
              <dl className="hybrid-kv-grid rounded-xl border border-[#eaefe7] bg-[#fafaf7] p-3.5">
                <div>
                  <dt className="hybrid-kv-label">Mức lương &amp; hình thức</dt>
                  <dd className="hybrid-kv-val">
                    {formatSalaryRange(currentJob.minSalary, currentJob.maxSalary)} ·{' '}
                    {formatJobType(currentJob.jobType)}
                  </dd>
                </div>
                <div>
                  <dt className="hybrid-kv-label">Ngành nghề</dt>
                  <dd className="hybrid-kv-val">{formatCategory(currentJob.category)}</dd>
                </div>
                <div>
                  <dt className="hybrid-kv-label">Website / Địa chỉ doanh nghiệp</dt>
                  <dd className="hybrid-kv-val">
                    {currentJob.company?.website ? (
                      <span className="inline-flex items-center gap-1">
                        <Globe size={13} className="text-muted" aria-hidden="true" />
                        {currentJob.company.website}
                      </span>
                    ) : (
                      currentJob.company?.address || 'Chưa cập nhật'
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="hybrid-kv-label">Hạn nộp hồ sơ</dt>
                  <dd className="hybrid-kv-val">
                    {currentJob.deadline ? formatDateTime(currentJob.deadline) : 'Không giới hạn'}
                  </dd>
                </div>
                {currentJob.contact && (
                  <div className="sm:col-span-2 border-t border-[#e5ebe1] pt-2.5">
                    <dt className="hybrid-kv-label">Thông tin liên hệ</dt>
                    <dd className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-ink">
                      <span className="inline-flex items-center gap-1">
                        <UserRound size={13} className="text-muted" aria-hidden="true" />
                        {currentJob.contact.name}
                      </span>
                      {currentJob.contact.email && (
                        <span className="inline-flex items-center gap-1">
                          <Mail size={13} className="text-muted" aria-hidden="true" />
                          {currentJob.contact.email}
                        </span>
                      )}
                      {currentJob.contact.phoneNumber && (
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Phone size={13} className="text-muted" aria-hidden="true" />
                          {currentJob.contact.phoneNumber}
                        </span>
                      )}
                    </dd>
                  </div>
                )}
              </dl>

              <div>
                <h4 className="mb-1.5 text-xs font-semibold text-muted">Mô tả công việc</h4>
                <div className="whitespace-pre-line rounded-xl border border-[#e5ebe1] bg-[#fafaf7] p-3.5 text-sm leading-relaxed text-ink">
                  {currentJob.description || '—'}
                </div>
              </div>

              {currentJob.requirements && (
                <div>
                  <h4 className="mb-1.5 text-xs font-semibold text-muted">Yêu cầu ứng viên</h4>
                  <div className="whitespace-pre-line rounded-xl border border-[#e5ebe1] bg-[#fafaf7] p-3.5 text-sm leading-relaxed text-ink">
                    {currentJob.requirements}
                  </div>
                </div>
              )}

              {currentJob.benefits && (
                <div>
                  <h4 className="mb-1.5 text-xs font-semibold text-muted">Quyền lợi</h4>
                  <div className="whitespace-pre-line rounded-xl border border-[#e5ebe1] bg-[#fafaf7] p-3.5 text-sm leading-relaxed text-ink">
                    {currentJob.benefits}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* 3. Chi tiết kỹ thuật (mặc định thu gọn) */}
          <details className="hybrid-details mod-tech-details" data-testid="technical-details">
            <summary className="hybrid-details-summary">
              <span>Chi tiết kỹ thuật</span>
            </summary>
            <div className="mod-tech-body">
              {/* Thông số mô hình & Sliding Window */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-ink">Mô hình &amp; xử lý văn bản</div>
                {assessment ? (
                  <dl className="hybrid-kv-grid">
                    <div>
                      <dt className="hybrid-kv-label">Raw score / Score type</dt>
                      <dd className="hybrid-kv-val font-mono text-xs">
                        {assessment.mlScore != null ? Number(assessment.mlScore).toFixed(4) : '—'} ·{' '}
                        {assessment.modelInfo?.scoreType || '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="hybrid-kv-label">Threshold / Signal</dt>
                      <dd className="hybrid-kv-val font-mono text-xs">
                        {modelThreshold ?? '—'} · {assessment.mlSignal || '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="hybrid-kv-label">Priority / Policy reasons</dt>
                      <dd className="hybrid-kv-val font-mono text-xs">
                        {priorityMeta.rawCode || '—'}
                        {Array.isArray(assessment.priorityReasons) && assessment.priorityReasons.length > 0
                          ? ` (${assessment.priorityReasons.join(', ')})`
                          : ''}
                      </dd>
                    </div>
                    <div>
                      <dt className="hybrid-kv-label">Token gốc / Content token</dt>
                      <dd className="hybrid-kv-val">
                        {assessment.originalTokenCount?.toLocaleString('vi-VN') ?? '—'} /{' '}
                        {assessment.coveredContentTokens?.toLocaleString('vi-VN') ?? '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="hybrid-kv-label">Sliding Window &amp; độ bao phủ</dt>
                      <dd className="hybrid-kv-val">
                        {assessment.windowCount ?? '—'} cửa sổ ({assessment.modelInfo?.maxLength ?? '—'}{' '}
                        token/cửa sổ) ·{' '}
                        {assessment.fullContentCovered ? '100% nội dung' : 'Chưa bao phủ hết'}
                      </dd>
                    </div>
                    <div>
                      <dt className="hybrid-kv-label">Model &amp; CPU/Device</dt>
                      <dd className="hybrid-kv-val">
                        {assessment.modelInfo?.model || '—'}
                        {' · '}
                        {assessment.modelInfo?.version || assessment.analysisVersion || '—'}
                        {' · '}
                        {assessment.modelInfo?.device || '—'}
                        {assessment.modelInfo?.bestEpoch != null && ` · Epoch ${assessment.modelInfo.bestEpoch}`}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="hybrid-kv-label">Policy version &amp; thời điểm phân tích</dt>
                      <dd className="hybrid-kv-val font-mono text-[11px] font-normal">
                        {assessment.analysisVersion || '—'} / {assessment.priorityPolicyVersion || '—'} /{' '}
                        {automation?.policyVersion || currentJob.hybrid?.policyVersion || '—'} ·{' '}
                        {formatDateTime(effectiveHybrid.analyzedAt, { assumeUtc: true })}
                      </dd>
                    </div>
                  </dl>
                ) : (
                  <p className="m-0 text-xs text-muted">Chưa có thông số suy luận mô hình.</p>
                )}
              </div>

              {/* Mã quy tắc R01-R06 */}
              <div className="space-y-2 border-t border-[#e5ebe1] pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-ink">Bộ quy tắc nội dung (R01–R06)</span>
                  <span className="font-mono text-[11px] text-muted">
                    {assessment?.ruleVersion || '—'}
                  </span>
                </div>
                {assessment?.ruleHits?.length > 0 ? (
                  <ul className="m-0 grid list-none gap-1.5 p-0 text-xs">
                    {assessment.ruleHits.map((hit) => (
                      <li
                        key={hit.ruleId}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#e5ebe1] bg-white px-2.5 py-1.5"
                      >
                        <span>
                          <code className="mr-1.5 font-mono font-bold text-ink">{hit.ruleId}</code>
                          <span className="text-ink">{hit.label}</span>
                        </span>
                        <span className="font-mono text-[11px] text-muted">
                          {hit.severity} · {hit.matchCount} lần
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="m-0 text-xs text-muted">Không khớp quy tắc R01–R06 nào.</p>
                )}
              </div>

              {/* Xác minh doanh nghiệp R07-R08 */}
              <div className="space-y-2 border-t border-[#e5ebe1] pt-3">
                <div className="text-xs font-semibold text-ink">Quy tắc xác minh doanh nghiệp (R07–R08)</div>
                {companyVerification ? (
                  <div className="space-y-2">
                    <dl className="hybrid-kv-grid">
                      <div>
                        <dt className="hybrid-kv-label">R07 (Nhất quán)</dt>
                        <dd className="hybrid-kv-val font-mono text-xs">
                          {r07 ? `${r07.status} (${r07.ruleVersion || '—'})` : '—'}
                        </dd>
                      </div>
                      <div>
                        <dt className="hybrid-kv-label">R08 (Mạo danh)</dt>
                        <dd className="hybrid-kv-val font-mono text-xs">
                          {r08 ? `${r08.status} (${r08.ruleVersion || '—'})` : '—'}
                        </dd>
                      </div>
                      <div>
                        <dt className="hybrid-kv-label">Nguồn đối chiếu</dt>
                        <dd className="hybrid-kv-val text-xs">
                          {formatVerificationSourceLabel(companyVerification.referenceSource)}
                        </dd>
                      </div>
                      <div>
                        <dt className="hybrid-kv-label">Context fingerprint</dt>
                        <dd className="hybrid-kv-val font-mono text-[11px]">
                          {companyVerification.contextFingerprint
                            ? `${companyVerification.contextFingerprint.slice(0, 16)}…`
                            : '—'}
                        </dd>
                      </div>
                    </dl>

                    {[r07, r08]
                      .filter(Boolean)
                      .flatMap((rule) =>
                        (rule.findings || []).map((f, idx) => ({
                          ruleId: rule.ruleId,
                          finding: f,
                          idx,
                        }))
                      ).length > 0 && (
                      <ul className="m-0 grid list-none gap-1.5 p-0 text-[11px]">
                        {[r07, r08]
                          .filter(Boolean)
                          .flatMap((rule) =>
                            (rule.findings || []).map((f, idx) => ({
                              ruleId: rule.ruleId,
                              finding: f,
                              idx,
                            }))
                          )
                          .map(({ ruleId, finding, idx }) => {
                            const sev = getFindingSeverityMeta(finding.severity)
                            const metaStatus = getCompanyVerificationStatusMeta(
                              ruleId === 'R07' ? r07?.status : r08?.status
                            )
                            return (
                              <li
                                key={`${ruleId}-${finding.code || idx}`}
                                className="rounded-lg border border-[#e5ebe1] bg-white px-2.5 py-1.5"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="font-mono font-semibold text-ink">
                                    {ruleId} · {finding.code}
                                  </span>
                                  <span className="text-muted">
                                    {sev.label} · {metaStatus.shortLabel}
                                  </span>
                                </div>
                                <p className="mt-1 mb-0 text-ink">{finding.summary}</p>
                              </li>
                            )
                          })}
                      </ul>
                    )}

                    {Array.isArray(companyProfile?.recruiterContacts) &&
                      companyProfile.recruiterContacts.length > 0 && (
                        <ul className="m-0 grid list-none gap-1 p-0 text-[11px]">
                          {companyProfile.recruiterContacts.map((member, idx) => (
                            <li
                              key={`${member.userId || idx}`}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#e5ebe1] bg-white px-2.5 py-1"
                            >
                              <span className="text-ink">
                                <strong>{member.fullName || `HR #${member.userId}`}</strong> ({member.role})
                                {member.emailDomain ? ` · @${member.emailDomain}` : ''}
                              </span>
                              <span className="text-muted">
                                {getMembershipStatusLabel(member.membershipStatus)}
                                {!member.active ? ' · Khóa' : ''}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                  </div>
                ) : (
                  <p className="m-0 text-xs text-muted">Chưa có dữ liệu R07–R08.</p>
                )}
              </div>

              {/* Hàng đợi & Quét bảo mật */}
              <div className="space-y-2 border-t border-[#e5ebe1] pt-3">
                <div className="text-xs font-semibold text-ink">Hàng đợi tự động &amp; Quét bảo mật</div>
                <dl className="hybrid-kv-grid">
                  <div>
                    <dt className="hybrid-kv-label">analysisStatus / task</dt>
                    <dd className="hybrid-kv-val font-mono text-xs">
                      {effectiveHybrid.analysisStatus || '—'} ·{' '}
                      {automation ? `#${automation.taskId} (${automation.state})` : 'Không có task'}
                    </dd>
                  </div>
                  <div>
                    <dt className="hybrid-kv-label">attempt / retry / maxAttempts</dt>
                    <dd className="hybrid-kv-val font-mono text-xs">
                      {automation
                        ? `${automation.attemptCount} / ${automation.retryCount} / ${automation.maxAttempts}`
                        : '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="hybrid-kv-label">requestedAt / lastAttemptAt</dt>
                    <dd className="hybrid-kv-val text-xs font-normal">
                      {formatDateTime(automation?.requestedAt)} /{' '}
                      {formatDateTime(automation?.lastAttemptAt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="hybrid-kv-label">nextAttemptAt / lastErrorCode</dt>
                    <dd className="hybrid-kv-val font-mono text-xs font-normal">
                      {formatDateTime(automation?.nextAttemptAt)} · {automation?.lastErrorCode || '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="hybrid-kv-label">Heuristic scanner</dt>
                    <dd className="hybrid-kv-val text-xs">
                      {scannerMeta.label}
                      {currentJob.scannerTrustScore != null ? ` (${currentJob.scannerTrustScore}%)` : ''}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </details>
        </div>

        {/* Sticky Footer Actions */}
        <footer className="hybrid-drawer-footer">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleTriggerAnalyze}
              disabled={!canAnalyze}
              className="btn-secondary"
              title={
                !hybridEnabled
                  ? 'Phân tích AI đang tắt'
                  : currentJob.status !== 'PENDING_APPROVAL'
                  ? 'Chỉ phân tích tin đang chờ phê duyệt'
                  : analysisMeta.active
                  ? 'Đang có tác vụ phân tích hoạt động'
                  : 'Gửi yêu cầu phân tích lại'
              }
            >
              <Sparkles size={14} aria-hidden="true" />
              {analyzing
                ? 'Đang gửi...'
                : analysisMeta.active
                ? 'Đang xử lý...'
                : effectiveHybrid.analysisStatus === 'COMPLETED'
                ? 'Phân tích lại'
                : 'Phân tích bằng AI'}
            </button>
            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={loadingHybrid || analyzing}
              className="btn-secondary !px-3"
              aria-label="Làm mới dữ liệu kiểm duyệt"
              title="Làm mới"
            >
              <RefreshCw size={14} className={loadingHybrid ? 'animate-spin' : ''} aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {['PENDING_APPROVAL', 'PUBLISHED'].includes(currentJob.status) && (
              <button
                type="button"
                onClick={() => onOpenReject(currentJob.id)}
                disabled={actionLoading}
                className="btn-danger"
              >
                <XCircle size={15} aria-hidden="true" />
                Từ chối
              </button>
            )}
            {currentJob.status === 'PENDING_APPROVAL' && (
              <button
                type="button"
                onClick={() => onApprove(currentJob.id)}
                disabled={actionLoading}
                className="btn-primary"
              >
                <CheckCircle2 size={15} aria-hidden="true" />
                Phê duyệt tin
              </button>
            )}
          </div>
        </footer>
      </div>
    </DashboardDialog>
  )
}
