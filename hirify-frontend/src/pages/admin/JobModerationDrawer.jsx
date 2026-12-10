import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Cpu,
  FileWarning,
  Globe,
  Loader2,
  Mail,
  MapPin,
  MinusCircle,
  Phone,
  RefreshCw,
  RotateCw,
  ShieldAlert,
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
import CompanyVerificationSection from './CompanyVerificationSection'
import {
  formatCategory,
  formatCompanyStatus,
  formatDateTime,
  formatJobType,
  formatMlScore100,
  formatMlScoreLabel,
  formatSalaryRange,
  getAnalysisStateMeta,
  getPriorityMeta,
  getRuleSeverityMeta,
  getScannerMeta,
  isAutomationActive,
  isContentHashChanged,
  sanitizeErrorMessage,
  shouldPollHybridView,
} from '../../utils/hybridModeration'

const POLL_INTERVAL_MS = 2500

function PriorityIcon({ code }) {
  if (code === 'NEEDS_REVIEW' || code === 'HIGH' || code === 'ELEVATED') {
    return <AlertTriangle size={13} aria-hidden="true" />
  }
  if (code === 'SAFE' || code === 'STANDARD') {
    return <ShieldCheck size={13} aria-hidden="true" />
  }
  return <MinusCircle size={13} aria-hidden="true" />
}

function AnalysisIcon({ stateKey }) {
  if (stateKey === 'PENDING') return <Clock size={13} aria-hidden="true" />
  if (stateKey === 'PROCESSING') return <Loader2 size={13} className="animate-spin" aria-hidden="true" />
  if (stateKey === 'RETRY_PENDING') return <RotateCw size={13} aria-hidden="true" />
  if (stateKey === 'FAILED') return <XCircle size={13} aria-hidden="true" />
  if (stateKey === 'COMPLETED') return <CheckCircle2 size={13} aria-hidden="true" />
  return <MinusCircle size={13} aria-hidden="true" />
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
  const [currentJob, setCurrentJob] = useState(job)
  const [hybridView, setHybridView] = useState(null)
  const [loadingHybrid, setLoadingHybrid] = useState(true)
  const [hybridError, setHybridError] = useState('')
  const [analyzing, setAnalyzing] = useState(false)
  const [actionFeedback, setActionFeedback] = useState('')
  const [showTechMeta, setShowTechMeta] = useState(false)

  const requestSeq = useRef(0)
  const activeJobId = useRef(job?.id ?? null)
  const currentJobRef = useRef(job)
  const abortRef = useRef(null)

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
            err?.response?.data?.message || err?.message || 'Không thể tải trạng thái phân tích AI.'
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

  useEffect(() => {
    setHybridView(null)
    setActionFeedback('')
    setHybridError('')
    fetchHybridState({ silent: false })
    return () => {
      requestSeq.current++
      abortRef.current?.abort()
    }
  }, [job?.id, fetchHybridState])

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
    setLoadingHybrid(true)
    setHybridError('')
    try {
      const [detail, view] = await Promise.all([
        adminApi.getHybridModerationJobDetail(targetId),
        adminApi.getJobHybridModeration(targetId),
      ])
      if (seq !== requestSeq.current || activeJobId.current !== targetId) return
      setCurrentJob(detail)
      currentJobRef.current = detail
      setHybridView(view)
      onJobUpdated?.()
    } catch (err) {
      if (seq !== requestSeq.current || activeJobId.current !== targetId) return
      setHybridError(
        sanitizeErrorMessage(
          err?.response?.data?.message || err?.message || 'Không thể làm mới kết quả kiểm duyệt.'
        )
      )
    } finally {
      if (seq === requestSeq.current && activeJobId.current === targetId) {
        setLoadingHybrid(false)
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
        setActionFeedback('Chế độ phân tích AI hiện đang tắt trong cấu hình hệ thống.')
      } else if (isAutomationActive(view?.automation)) {
        setActionFeedback('Đã tiếp nhận yêu cầu phân tích lại vào hàng đợi. Hệ thống sẽ tự cập nhật khi hoàn tất.')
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
  const priorityMeta = getPriorityMeta(
    effectiveHybrid.assessment?.reviewPriority ?? currentJob.hybrid?.reviewPriority,
    effectiveHybrid.analysisStatus
  )
  const assessment = hybridView?.assessment || null
  const automation = effectiveHybrid.automation || null
  const scannerMeta = getScannerMeta(currentJob.scannerRiskLevel)
  const companyStatusMeta = formatCompanyStatus(currentJob.company?.status)

  const score100 =
    effectiveHybrid.analysisStatus === 'COMPLETED'
      ? formatMlScore100(assessment?.mlScore ?? currentJob.hybrid?.mlScore)
      : null
  const modelThreshold =
    assessment?.modelInfo?.threshold ??
    assessment?.modelInfo?.englishThreshold

  const threshold100 = formatMlScore100(modelThreshold)

  const canAnalyze =
    hybridEnabled &&
    currentJob.status === 'PENDING_APPROVAL' &&
    !analyzing &&
    !analysisMeta.active

  return (
    <DashboardDialog
      labelledBy={titleId}
      onClose={onClose}
      drawer
      drawerSide="right"
      dismissOnBackdrop
    >
      <div className="hybrid-drawer-shell">
        {/* Sticky Drawer Header */}
        <header className="hybrid-drawer-head">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="mb-2 flex flex-wrap items-center gap-1.5">
                <StatusBadge status={currentJob.status} />
                <span className="hybrid-badge" data-tone={analysisMeta.tone}>
                  <AnalysisIcon stateKey={analysisMeta.key} />
                  <span>{analysisMeta.label}</span>
                </span>
                {effectiveHybrid.analysisStatus === 'COMPLETED' && priorityMeta.code !== 'UNSET' && (
                  <span className="hybrid-badge" data-tone={priorityMeta.tone}>
                    <PriorityIcon code={priorityMeta.code} />
                    <span>{priorityMeta.label}</span>
                  </span>
                )}
              </div>
              <h2 id={titleId} className="text-lg font-bold tracking-[-0.02em] text-ink">
                {currentJob.title}
              </h2>
              <p className="mt-1 text-xs text-muted">
                #{currentJob.id} · {currentJob.company?.name || 'Doanh nghiệp'} ·{' '}
                {currentJob.location || 'Chưa cập nhật địa điểm'} · Đăng lúc{' '}
                {formatDateTime(currentJob.createdAt)}
              </p>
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

        {/* Action Toolbar */}
        <div className="hybrid-drawer-actions">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={loadingHybrid || analyzing}
              className="btn-secondary"
            >
              <RefreshCw size={14} className={loadingHybrid ? 'animate-spin' : ''} aria-hidden="true" />
              Làm mới
            </button>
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
        </div>

        {/* Scrollable Content */}
        <div className="hybrid-drawer-body thin-scrollbar">
          {/* Manual Review Guarantee Notice */}
          <div className="rounded-xl border border-[#dce4d8] bg-[#f5f8f2] px-3.5 py-2.5 text-xs text-[#2d3b2f]">
            <strong>Quy tắc kiểm duyệt thủ công:</strong> Kết quả phân tích AI chỉ là tín hiệu hỗ trợ rà soát (
            <code>manualReviewRequired=true</code>, <code>automatedActionAllowed=false</code>). Admin luôn có
            quyền phê duyệt hoặc từ chối ngay cả khi dịch vụ phân tích AI đang chạy hoặc không khả dụng.
          </div>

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

          {/* D. Trạng thái tự động phân tích */}
          <section className="hybrid-section" aria-labelledby="hybrid-sec-automation">
            <div className="hybrid-section-head">
              <h3 id="hybrid-sec-automation" className="hybrid-section-title">
                <Clock size={15} className="text-jade-700" aria-hidden="true" />
                Trạng thái xử lý &amp; hàng đợi phân tích AI
              </h3>
              <button
                type="button"
                onClick={() => setShowTechMeta((v) => !v)}
                aria-expanded={showTechMeta}
                className="inline-flex items-center gap-1 text-xs font-semibold text-jade-700 hover:underline"
              >
                {showTechMeta ? 'Ẩn thông số kỹ thuật' : 'Xem thông số kỹ thuật'}
                {showTechMeta ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>
            </div>
            <div className="hybrid-section-body">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="hybrid-badge" data-tone={analysisMeta.tone}>
                  <AnalysisIcon stateKey={analysisMeta.key} />
                  <span>{analysisMeta.label}</span>
                </span>
                {automation && (
                  <span className="text-xs font-medium text-muted tabular-nums">
                    Lượt thử: {automation.attemptCount}/{automation.maxAttempts} · Retry:{' '}
                    {automation.retryCount}
                  </span>
                )}
              </div>

              <p className="text-xs text-muted">
                {effectiveHybrid.analysisStatus === 'DISABLED'
                  ? 'Tính năng phân tích rủi ro bằng AI đang tắt. Hệ thống vẫn giữ nguyên kết quả quét bảo mật kỹ thuật và quyền duyệt thủ công.'
                  : analysisMeta.key === 'PENDING'
                  ? 'Tin đã được đưa vào hàng đợi PostgreSQL và đang chờ worker xử lý.'
                  : analysisMeta.key === 'PROCESSING'
                  ? 'Worker đang gọi dịch vụ suy luận FastAPI (XLM-R + Rule engine).'
                  : analysisMeta.key === 'RETRY_PENDING'
                  ? `Tác vụ gặp lỗi tạm thời và đang chờ thử lại${
                      automation?.nextAttemptAt
                        ? ` dự kiến lúc ${formatDateTime(automation.nextAttemptAt)}`
                        : ''
                    }.`
                  : analysisMeta.key === 'FAILED'
                  ? 'Tác vụ phân tích không thành công sau số lượt thử tối đa hoặc dịch vụ không phản hồi. Không sinh điểm giả.'
                  : analysisMeta.key === 'STALE'
                  ? 'Nội dung hoặc trạng thái tin đã thay đổi nên tác vụ cũ đã hết hiệu lực.'
                  : analysisMeta.key === 'COMPLETED'
                  ? `Hoàn tất phân tích cho phiên bản nội dung hiện tại lúc ${formatDateTime(
                      effectiveHybrid.analyzedAt,
                      { assumeUtc: true }
                    )}.`
                  : 'Tin chưa có bản phân tích AI cho phiên bản nội dung hiện tại.'}
              </p>

              {(automation?.lastError || effectiveHybrid.message) &&
                ['FAILED', 'RETRY_PENDING', 'UNAVAILABLE'].includes(analysisMeta.key) && (
                  <div className="rounded-lg border border-[#f0c2be] bg-[#fbeceb] px-3 py-2 text-xs text-[#962b25]">
                    <strong>Chi tiết lỗi an toàn:</strong>{' '}
                    {automation?.lastErrorCode ? `[${automation.lastErrorCode}] ` : ''}
                    {sanitizeErrorMessage(automation?.lastError || effectiveHybrid.message)}
                  </div>
                )}

              {showTechMeta && (
                <dl className="hybrid-kv-grid rounded-lg border border-[#eaefe7] bg-[#fafaf7] p-3">
                  <div>
                    <dt className="hybrid-kv-label">analysisStatus</dt>
                    <dd className="hybrid-kv-val">{effectiveHybrid.analysisStatus || '—'}</dd>
                  </div>
                  <div>
                    <dt className="hybrid-kv-label">automation.taskId / state</dt>
                    <dd className="hybrid-kv-val">
                      {automation ? `#${automation.taskId} · ${automation.state}` : 'Không có task'}
                    </dd>
                  </div>
                  <div>
                    <dt className="hybrid-kv-label">attempt / retry / maxAttempts</dt>
                    <dd className="hybrid-kv-val">
                      {automation
                        ? `${automation.attemptCount} / ${automation.retryCount} / ${automation.maxAttempts}`
                        : '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="hybrid-kv-label">requestedAt</dt>
                    <dd className="hybrid-kv-val">{formatDateTime(automation?.requestedAt)}</dd>
                  </div>
                  <div>
                    <dt className="hybrid-kv-label">lastAttemptAt</dt>
                    <dd className="hybrid-kv-val">{formatDateTime(automation?.lastAttemptAt)}</dd>
                  </div>
                  <div>
                    <dt className="hybrid-kv-label">lastAnalyzedAt</dt>
                    <dd className="hybrid-kv-val">{formatDateTime(automation?.lastAnalyzedAt)}</dd>
                  </div>
                  <div>
                    <dt className="hybrid-kv-label">nextAttemptAt</dt>
                    <dd className="hybrid-kv-val">{formatDateTime(automation?.nextAttemptAt)}</dd>
                  </div>
                  <div>
                    <dt className="hybrid-kv-label">lastErrorCode</dt>
                    <dd className="hybrid-kv-val">{automation?.lastErrorCode || '—'}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="hybrid-kv-label">policyVersion</dt>
                    <dd className="hybrid-kv-val text-xs font-normal">
                      {automation?.policyVersion || currentJob.hybrid?.policyVersion || '—'}
                    </dd>
                  </div>
                </dl>
              )}
            </div>
          </section>

          {/* Nhóm 1: Tín hiệu học máy (XLM-R) */}
          <section className="hybrid-section" aria-labelledby="hybrid-sec-ml">
            <div className="hybrid-section-head">
              <h3 id="hybrid-sec-ml" className="hybrid-section-title">
                <Cpu size={15} className="text-jade-700" aria-hidden="true" />
                Nhóm 1 · Phân tích rủi ro tuyển dụng bằng AI
              </h3>
              {effectiveHybrid.analysisStatus === 'COMPLETED' && priorityMeta.code !== 'UNSET' && (
                <span className="hybrid-badge" data-tone={priorityMeta.tone}>
                  <PriorityIcon code={priorityMeta.code} />
                  <span>{priorityMeta.label}</span>
                </span>
              )}
            </div>

            <div className="hybrid-section-body">
              {loadingHybrid && !hybridView ? (
                <div className="space-y-2" role="status">
                  <div className="p26c-skel h-6 w-48" />
                  <div className="p26c-skel h-16 w-full" />
                </div>
              ) : effectiveHybrid.analysisStatus !== 'COMPLETED' || !assessment ? (
                <div className="rounded-xl border border-dashed border-[#cfd9ca] bg-[#fafaf7] p-4 text-xs text-muted">
                  <strong className="block text-sm text-ink">Chưa có kết quả phân tích AI</strong>
                  <p className="mt-1">
                    Không hiển thị điểm 0 hoặc nhãn “An toàn” khi tác vụ chưa phân tích, đang xử lý, thất bại
                    hoặc dịch vụ không khả dụng.
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <span className="hybrid-kv-label">Điểm tín hiệu rủi ro (thang 0–100)</span>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="text-2xl font-bold tracking-tight text-ink tabular-nums">
                          {formatMlScoreLabel(assessment.mlScore)}
                        </span>
                        <span className="text-xs text-muted tabular-nums">
                          (raw: {Number(assessment.mlScore).toFixed(4)})
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="hybrid-kv-label">Tín hiệu toàn bộ nội dung</span>
                      <span className="mt-1 inline-block rounded-md border border-[#dce3d6] bg-[#f4f7f1] px-2.5 py-1 text-xs font-semibold text-ink">
                        {['FLAG_FOR_REVIEW', 'WINDOW_SIGNAL_FOR_REVIEW'].includes(assessment.mlSignal)
                          ? 'Cần rà soát nội dung'
                          : ['BELOW_THRESHOLD', 'NO_WINDOW_SIGNAL'].includes(assessment.mlSignal)
                            ? 'Dưới ngưỡng cảnh báo'
                            : 'Chưa xác định tín hiệu'}
                      </span>
                    </div>
                  </div>

                  {score100 != null && (
                    <div>
                      <div className="hybrid-score-track max-w-full" aria-hidden="true">
                        <div
                          className={`hybrid-score-fill ${
                            priorityMeta.code === 'NEEDS_REVIEW' ? 'is-review' : 'is-safe'
                          }`}
                          style={{ width: `${score100}%` }}
                        />
                      </div>
                      <p className="mt-1.5 text-xs text-muted">
                        <strong>Lưu ý khoa học:</strong> Đây là điểm tín hiệu mô hình chưa hiệu chỉnh (
                        <code>{assessment.modelInfo?.scoreType || 'Chưa xác định'}</code>),{' '}
                        <strong>không phải xác suất lừa đảo</strong>.
                        {threshold100 != null && (
                          <>
                            {' '}
                            Ngưỡng cảnh báo của mô hình:{' '}
                            <strong className="tabular-nums">
                              {threshold100.toLocaleString('vi-VN', {
                                minimumFractionDigits: 1,
                                maximumFractionDigits: 1,
                              })}{' '}
                              / 100
                            </strong>{' '}
                            ({modelThreshold}).
                          </>
                        )}
                      </p>
                    </div>
                  )}

                  <div
                    className={`rounded-lg border px-3.5 py-2.5 text-xs ${
                      priorityMeta.code === 'SAFE'
                        ? 'border-[#bfe0c6] bg-[#f2f9f4] text-[#1e3d27]'
                        : priorityMeta.code === 'NEEDS_REVIEW'
                        ? 'border-[#f3c88b] bg-[#fff8ec] text-[#7c3a08]'
                        : 'border-[#e5ebe1] bg-[#fafaf7] text-ink'
                    }`}
                  >
                    {priorityMeta.code === 'SAFE' ? (
                      <>
                        <strong>Giải thích kết quả (An toàn):</strong> Nhãn <strong>“An toàn”</strong> chỉ có
                        nghĩa là hệ thống <strong>chưa phát hiện dấu hiệu rủi ro</strong> từ mô hình AI và bộ quy
                        tắc hiện hành, <strong>không phải kết luận chắc chắn</strong> tin tuyển dụng hợp lệ. Admin
                        vẫn cần kiểm tra thông tin doanh nghiệp và kiểm duyệt thủ công.
                      </>
                    ) : (
                      <>
                        <strong>Giải thích kết quả ({priorityMeta.label}):</strong> {priorityMeta.description}
                      </>
                    )}
                    {priorityMeta.rawCode && priorityMeta.rawCode !== 'UNSET' && (
                      <span className="mt-1 block opacity-85">
                        Mức ưu tiên phân tích AI:{' '}
                        <strong>
                          {priorityMeta.rawCode === 'HIGH'
                            ? 'Cao'
                            : priorityMeta.rawCode === 'ELEVATED'
                            ? 'Trung bình'
                            : 'Tiêu chuẩn'}
                        </strong>{' '}
                        (<code>{priorityMeta.rawCode}</code>)
                      </span>
                    )}
                    {Array.isArray(assessment.priorityReasons) && assessment.priorityReasons.length > 0 && (
                      <span className="mt-1 block opacity-85">
                        Lý do chính sách: {assessment.priorityReasons.join(' · ')}
                      </span>
                    )}
                  </div>

                  <dl className="hybrid-kv-grid">
                    <div>
                      <dt className="hybrid-kv-label">Số token gốc / được phủ</dt>
                      <dd className="hybrid-kv-val">
                        {assessment.originalTokenCount?.toLocaleString('vi-VN')} token gốc ·{' '}
                        {assessment.coveredContentTokens?.toLocaleString('vi-VN')} content token
                      </dd>
                    </div>
                    <div>
                      <dt className="hybrid-kv-label">Sliding Window &amp; độ bao phủ</dt>
                      <dd className="hybrid-kv-val">
                        {assessment.windowCount} cửa sổ ({assessment.modelInfo?.maxLength ?? '—'} token/cửa sổ) ·{' '}
                        {assessment.fullContentCovered ? 'Bao phủ 100% nội dung' : 'Chưa bao phủ hết'}
                      </dd>
                    </div>
                    <div>
                      <dt className="hybrid-kv-label">Phiên bản mô hình</dt>
                      <dd className="hybrid-kv-val">
                        {assessment.modelInfo?.model || '—'}
                        {' · '}
                        {assessment.modelInfo?.version || assessment.analysisVersion}
                        {' · '}
                        {assessment.modelInfo?.device || '—'}
                        {assessment.modelInfo?.bestEpoch != null && (
                          <> · Epoch {assessment.modelInfo.bestEpoch}</>
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="hybrid-kv-label">Phiên bản chính sách &amp; thời điểm</dt>
                      <dd className="hybrid-kv-val">
                        {assessment.analysisVersion} / {assessment.priorityPolicyVersion} ·{' '}
                        {formatDateTime(effectiveHybrid.analyzedAt, { assumeUtc: true })}
                      </dd>
                    </div>
                  </dl>
                </>
              )}
            </div>
          </section>

          {/* Nhóm 2: Dấu hiệu rủi ro tuyển dụng (Rule-based R01-R06) */}
          <section className="hybrid-section" aria-labelledby="hybrid-sec-rules">
            <div className="hybrid-section-head">
              <h3 id="hybrid-sec-rules" className="hybrid-section-title">
                <FileWarning size={15} className="text-jade-700" aria-hidden="true" />
                Nhóm 2 · Dấu hiệu rủi ro tuyển dụng (Rule-based R01–R06)
              </h3>
              {assessment?.ruleVersion && (
                <span className="text-xs font-medium text-muted">{assessment.ruleVersion}</span>
              )}
            </div>

            <div className="hybrid-section-body">
              {loadingHybrid && !hybridView ? (
                <div className="space-y-2" role="status">
                  <div className="p26c-skel h-10 w-full" />
                </div>
              ) : effectiveHybrid.analysisStatus !== 'COMPLETED' || !assessment ? (
                <p className="text-xs text-muted">
                  Chưa có kết quả quét quy tắc R01–R06 cho nội dung hiện tại.
                </p>
              ) : assessment.ruleHits?.length === 0 ? (
                <div className="rounded-lg border border-[#e1e6dc] bg-[#fafaf7] px-3.5 py-2.5 text-xs text-muted">
                  Không phát hiện mẫu khớp trong bộ quy tắc <strong>R01–R06</strong>. Lưu ý: bộ quy tắc có
                  thể bỏ sót một số cách diễn đạt (như mẫu đặt cọc gián tiếp), không coi đây là kết luận
                  tin an toàn.
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {assessment.ruleHits.map((hit) => {
                    const sev = getRuleSeverityMeta(hit.severity)
                    return (
                      <li
                        key={hit.ruleId}
                        className="rounded-xl border border-[#e2e7dd] bg-[#fafaf7] p-3 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-[#18251d] px-2 py-0.5 font-mono text-xs font-bold text-white">
                              {hit.ruleId}
                            </span>
                            <span className="font-semibold text-ink">{hit.label}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="hybrid-badge" data-tone={sev.tone}>
                              {sev.label}
                            </span>
                            <span className="font-semibold text-muted tabular-nums">
                              {hit.matchCount} lần phát hiện
                            </span>
                          </div>
                        </div>
                        {hit.reviewGuidance && (
                          <p className="mt-2 leading-relaxed text-[#38453a]">
                            <strong>Hướng dẫn xác minh:</strong> {hit.reviewGuidance}
                          </p>
                        )}
                      </li>
                    )
                  })}
                </ul>
              )}

              <div className="rounded-lg border border-[#e5ebe1] bg-[#f8f9f6] px-3 py-2 text-xs text-muted">
                <strong>Ranh giới quy tắc:</strong> Kết quả R01–R06 độc lập với dự đoán của XLM-R (không suy
                diễn nguyên nhân điểm XLM-R từ rule hits). Các quy tắc xác minh doanh nghiệp{' '}
                <strong>R07 và R08</strong> được đánh giá độc lập ở Nhóm 3 bên dưới.
              </div>
            </div>
          </section>

          {/* Nhóm 3: Xác minh doanh nghiệp (R07 / R08) */}
          <CompanyVerificationSection jobId={currentJob.id} />

          {/* Nhóm 4: Cảnh báo bảo mật kỹ thuật hiện có */}
          <section className="hybrid-section" aria-labelledby="hybrid-sec-scanner">
            <div className="hybrid-section-head">
              <h3 id="hybrid-sec-scanner" className="hybrid-section-title">
                <ShieldAlert size={15} className="text-jade-700" aria-hidden="true" />
                Nhóm 4 · Cảnh báo bảo mật kỹ thuật (Heuristic Scanner)
              </h3>
              <span className="hybrid-badge" data-tone={scannerMeta.tone}>
                {scannerMeta.label}
              </span>
            </div>
            <div className="hybrid-section-body text-xs">
              <p className="text-ink">
                {currentJob.scannerWarning || 'Không ghi nhận cảnh báo bảo mật kỹ thuật (XSS, SQLi, Prompt Injection).'}
              </p>
              {currentJob.scannerTrustScore != null && (
                <p className="text-muted tabular-nums">
                  Điểm heuristic kỹ thuật hiện hữu: {currentJob.scannerTrustScore}% (độc lập với điểm XLM-R).
                </p>
              )}
            </div>
          </section>

          {/* A. Nội dung tin tuyển dụng & Thông tin xác minh */}
          <section className="hybrid-section" aria-labelledby="hybrid-sec-content">
            <div className="hybrid-section-head">
              <h3 id="hybrid-sec-content" className="hybrid-section-title">
                <Building2 size={15} className="text-jade-700" aria-hidden="true" />
                Nội dung tin tuyển dụng &amp; thông tin xác minh
              </h3>
              <span className="hybrid-badge" data-tone={companyStatusMeta.tone}>
                {companyStatusMeta.label}
              </span>
            </div>

            <div className="hybrid-section-body">
              <dl className="hybrid-kv-grid rounded-xl border border-[#eaefe7] bg-[#fafaf7] p-3.5">
                <div>
                  <dt className="hybrid-kv-label">Doanh nghiệp</dt>
                  <dd className="hybrid-kv-val">{currentJob.company?.name || 'Chưa gắn doanh nghiệp'}</dd>
                </div>
                <div>
                  <dt className="hybrid-kv-label">Mức lương &amp; hình thức</dt>
                  <dd className="hybrid-kv-val">
                    {formatSalaryRange(currentJob.minSalary, currentJob.maxSalary)} ·{' '}
                    {formatJobType(currentJob.jobType)}
                  </dd>
                </div>
                <div>
                  <dt className="hybrid-kv-label">Địa điểm &amp; ngành nghề</dt>
                  <dd className="hybrid-kv-val">
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={13} className="text-muted" aria-hidden="true" />
                      {currentJob.location || '—'}
                    </span>{' '}
                    · {formatCategory(currentJob.category)}
                  </dd>
                </div>
                <div>
                  <dt className="hybrid-kv-label">Website / Địa chỉ công ty</dt>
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
                {currentJob.contact && (
                  <div className="sm:col-span-2 border-t border-[#e5ebe1] pt-2.5">
                    <dt className="hybrid-kv-label">Thông tin liên hệ HR</dt>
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
        </div>
      </div>
    </DashboardDialog>
  )
}
