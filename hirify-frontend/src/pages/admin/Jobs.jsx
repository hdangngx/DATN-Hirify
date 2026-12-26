import {
  AlertTriangle,
  ArrowDown,
  ArrowDownUp,
  ArrowUp,
  CheckCircle,
  Clock,
  Eye,
  Loader2,
  MinusCircle,
  RefreshCw,
  RotateCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
  XCircle,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import DashboardDialog from '../../components/DashboardDialog'
import EmptyState from '../../components/EmptyState'
import PageHeader from '../../components/PageHeader'
import Pagination from '../../components/Pagination'
import StatusBadge from '../../components/StatusBadge'
import adminApi from '../../services/adminApi'
import { sanitizeJobActionError } from '../../utils/jobManagementHelpers'
import {
  fetchModerationJobsPage,
  formatCategory,
  formatDateTime,
  formatJobType,
  formatSalaryRange,
  getAiResultMeta,
  getSummaryResultCounts,
  isAutomationActive,
  sanitizeErrorMessage,
} from '../../utils/hybridModeration'
import DeleteDialog from './DeleteDialog'
import JobModerationDrawer from './JobModerationDrawer'
import './admin-pages.css'

const PAGE_SIZE = 10
const LIST_POLL_MS = 4000
const NON_COMPLETED_ANALYSIS_STATES = new Set(['IN_PROGRESS', 'NOT_ANALYZED', 'FAILED', 'DISABLED'])

function SortDirectionIcon({ active, dir }) {
  if (!active) return <ArrowDownUp size={13} aria-hidden="true" />
  return dir === 'asc' ? (
    <ArrowUp size={13} aria-hidden="true" />
  ) : (
    <ArrowDown size={13} aria-hidden="true" />
  )
}

function AiResultCell({ hybrid }) {
  const meta = getAiResultMeta(hybrid)
  const Icon =
    meta.code === 'SAFE'
      ? ShieldCheck
      : meta.code === 'NEEDS_REVIEW'
      ? AlertTriangle
      : meta.code === 'PENDING'
      ? Clock
      : meta.code === 'PROCESSING'
      ? Loader2
      : meta.code === 'RETRY_PENDING'
      ? RotateCw
      : meta.code === 'FAILED'
      ? XCircle
      : MinusCircle

  return (
    <span className="hybrid-badge" data-tone={meta.tone}>
      <Icon
        size={13}
        className={meta.code === 'PROCESSING' ? 'motion-safe:animate-spin' : ''}
        aria-hidden="true"
      />
      <span>{meta.label}</span>
    </span>
  )
}

export default function AdminJobs() {
  const [jobs, setJobs] = useState([])
  const [totalElements, setTotalElements] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [keywordInput, setKeywordInput] = useState('')
  const [debouncedKeyword, setDebouncedKeyword] = useState('')
  const [statusFilter, setStatusFilter] = useState('PENDING_APPROVAL')
  const [aiResultFilter, setAiResultFilter] = useState('ALL')
  const [analysisFilter, setAnalysisFilter] = useState('ALL')
  const [sortBy, setSortBy] = useState('priority')
  const [sortDir, setSortDir] = useState('desc')
  const [page, setPage] = useState(0)

  const latestListSeq = useRef(0)
  const latestSummarySeq = useRef(0)
  const listAbortRef = useRef(null)
  const summaryAbortRef = useRef(null)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [selectedJob, setSelectedJob] = useState(null)
  const [rejectModalOpen, setRejectModalOpen] = useState(false)
  const [rejectTargetId, setRejectTargetId] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [actionLoading, setActionLoading] = useState(false)
  const [toast, setToast] = useState(null)
  const toastTimerRef = useRef(null)

  const showToast = useCallback((message, type = 'success') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    setToast({ message, type })
    toastTimerRef.current = setTimeout(() => setToast(null), type === 'error' ? 6000 : 3500)
  }, [])

  useEffect(() => () => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedKeyword(keywordInput.trim())
      setPage(0)
    }, 250)
    return () => clearTimeout(timer)
  }, [keywordInput])

  const fetchSummary = useCallback(async () => {
    summaryAbortRef.current?.abort()
    const controller = new AbortController()
    summaryAbortRef.current = controller
    const seq = ++latestSummarySeq.current
    try {
      const data = await adminApi.getHybridModerationSummary({ signal: controller.signal })
      if (seq === latestSummarySeq.current) {
        setSummary(data)
      }
    } catch (err) {
      if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') return
    }
  }, [])

  const fetchJobs = useCallback(
    async ({ silent = false } = {}) => {
      listAbortRef.current?.abort()
      const controller = new AbortController()
      listAbortRef.current = controller
      const seq = ++latestListSeq.current

      if (!silent) {
        setLoading(true)
        setError(null)
      }

      try {
        const parsed = await fetchModerationJobsPage(
          adminApi.getHybridModerationJobs,
          {
            status: statusFilter,
            aiResult: aiResultFilter,
            analysisState: analysisFilter,
            keyword: debouncedKeyword,
            sortBy,
            sortDir,
            page,
            size: PAGE_SIZE,
          },
          { signal: controller.signal }
        )
        if (seq !== latestListSeq.current) return
        setJobs(parsed.content)
        setTotalElements(parsed.totalElements)
        setTotalPages(parsed.totalPages)
        if (parsed.totalPages > 0 && page >= parsed.totalPages) {
          setPage(parsed.totalPages - 1)
        }
      } catch (err) {
        if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') return
        if (seq !== latestListSeq.current) return
        setError(
          sanitizeErrorMessage(
            err?.response?.data?.message || err?.message || 'Không thể tải danh sách tin tuyển dụng.'
          )
        )
      } finally {
        if (seq === latestListSeq.current && !silent) {
          setLoading(false)
        }
      }
    },
    [statusFilter, aiResultFilter, analysisFilter, sortBy, sortDir, page, debouncedKeyword]
  )

  const refreshAll = useCallback(
    async ({ silent = false } = {}) => {
      await Promise.all([fetchSummary(), fetchJobs({ silent })])
    },
    [fetchSummary, fetchJobs]
  )

  useEffect(() => {
    fetchJobs({ silent: false })
    return () => {
      latestListSeq.current++
      listAbortRef.current?.abort()
    }
  }, [fetchJobs])

  useEffect(() => {
    fetchSummary()
    return () => {
      latestSummarySeq.current++
      summaryAbortRef.current?.abort()
    }
  }, [fetchSummary])

  // Bounded list polling while queue has active tasks, paused when tab is hidden.
  const hasVisibleActive = jobs.some((j) => isAutomationActive(j?.hybrid?.automation))
  const shouldPollList = Boolean((summary?.inProgressCount ?? 0) > 0 || hasVisibleActive)

  useEffect(() => {
    if (!shouldPollList) return undefined
    let timerId = null

    const start = () => {
      if (timerId != null || document.hidden) return
      timerId = window.setInterval(() => {
        if (!document.hidden) refreshAll({ silent: true })
      }, LIST_POLL_MS)
    }

    const stop = () => {
      if (timerId != null) {
        window.clearInterval(timerId)
        timerId = null
      }
    }

    const onVisibility = () => {
      if (document.hidden) {
        stop()
      } else {
        refreshAll({ silent: true })
        start()
      }
    }

    start()
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [shouldPollList, refreshAll])

  const handleApprove = async (jobId) => {
    if (actionLoading) return
    setActionLoading(true)
    try {
      await adminApi.approveJob(jobId)
      showToast('Đã phê duyệt tin tuyển dụng thành công.')
      if (selectedJob && selectedJob.id === jobId) {
        setSelectedJob((prev) => (prev ? { ...prev, status: 'PUBLISHED' } : null))
      }
      await refreshAll({ silent: true })
    } catch (err) {
      showToast(err.response?.data?.message || 'Không thể duyệt bài đăng', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  const openRejectModal = (jobId) => {
    setRejectTargetId(jobId)
    setRejectReason('')
    setRejectModalOpen(true)
  }

  const handleConfirmReject = async () => {
    if (!rejectTargetId || actionLoading) return
    setActionLoading(true)
    try {
      await adminApi.rejectJob(rejectTargetId, rejectReason)
      showToast('Đã từ chối tin tuyển dụng.')
      setRejectModalOpen(false)
      if (selectedJob && selectedJob.id === rejectTargetId) {
        setSelectedJob((prev) => (prev ? { ...prev, status: 'REJECTED' } : null))
      }
      setRejectTargetId(null)
      await refreshAll({ silent: true })
    } catch (err) {
      showToast(err.response?.data?.message || 'Không thể từ chối tin', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  const handleDelete = async (jobId) => {
    if (actionLoading) return
    setDeleteTarget(null)
    setActionLoading(true)
    try {
      await adminApi.deleteJob(jobId)
      showToast('Đã xóa bài đăng thành công.')
      if (selectedJob && selectedJob.id === jobId) {
        setSelectedJob(null)
      }
      await refreshAll({ silent: true })
    } catch (err) {
      showToast(sanitizeJobActionError(err, 'Không thể xóa bài đăng.'), 'error')
    } finally {
      setActionLoading(false)
    }
  }

  const handleHeaderSort = (field) => {
    if (sortBy === field) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'))
    } else {
      setSortBy(field)
      setSortDir('desc')
    }
    setPage(0)
  }

  const resetFilters = () => {
    setKeywordInput('')
    setDebouncedKeyword('')
    setStatusFilter('PENDING_APPROVAL')
    setAiResultFilter('ALL')
    setAnalysisFilter('ALL')
    setSortBy('priority')
    setSortDir('desc')
    setPage(0)
  }

  const applySummaryQuickFilter = ({ nextResult = 'ALL', nextAnalysis = 'ALL' }) => {
    const isAlreadyActive =
      statusFilter === 'PENDING_APPROVAL' &&
      aiResultFilter === nextResult &&
      analysisFilter === nextAnalysis
    if (isAlreadyActive) {
      setAiResultFilter('ALL')
      setAnalysisFilter('ALL')
    } else {
      setStatusFilter('PENDING_APPROVAL')
      setAiResultFilter(nextResult)
      setAnalysisFilter(nextAnalysis)
    }
    setPage(0)
  }

  const hybridDisabled = summary && summary.hybridEnabled === false
  const { needsReviewCount, safeCount } = getSummaryResultCounts(summary)

  return (
    <div className="admin-page admin-workspace workspace-page">
      {toast && (
        <div
          className="admin-feedback admin-toast"
          role={toast.type === 'error' ? 'alert' : 'status'}
        >
          {toast.message}
        </div>
      )}

      <PageHeader
        eyebrow="Kiểm duyệt tin tuyển dụng"
        title="Kiểm duyệt tin tuyển dụng"
        description={`Giám sát hàng đợi kiểm duyệt và kết quả đánh giá AI · ${
          loading || error ? '—' : totalElements.toLocaleString('vi-VN')
        } tin phù hợp`}
        action={
          <button
            type="button"
            onClick={() => refreshAll({ silent: false })}
            disabled={loading}
            className="btn-secondary"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} aria-hidden="true" />
            Làm mới
          </button>
        }
      />

      {hybridDisabled && (
        <div
          className="rounded-xl border border-[#ebd29d] bg-[#fbf0dc] px-4 py-3 text-xs text-[#774b18]"
          role="status"
        >
          <strong>Chế độ phân tích AI đang tắt:</strong> Các nút phê duyệt, từ chối và quét bảo mật kỹ thuật vẫn
          hoạt động bình thường; hệ thống không tự gọi dịch vụ ML.
        </div>
      )}

      {/* System-wide Moderation Overview Stats (Section 5) */}
      <section className="hybrid-summary-shell admin-ui-enter admin-ui-enter-1" aria-label="Tổng quan kiểm duyệt">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <span>
            Thống kê toàn bộ hàng đợi <strong>Chờ phê duyệt</strong> (cập nhật trực tiếp từ cơ sở dữ liệu).
          </span>
          {summary && (
            <span className="tabular-nums">
              Đã duyệt: <strong className="text-ink">{summary.publishedCount.toLocaleString('vi-VN')}</strong> · Từ
              chối/Đóng:{' '}
              <strong className="text-ink">
                {(summary.rejectedCount + summary.closedCount).toLocaleString('vi-VN')}
              </strong>
            </span>
          )}
        </div>

        <div className="hybrid-stats-grid" role="group" aria-label="Bộ lọc nhanh theo số liệu kiểm duyệt">
          <button
            type="button"
            onClick={() => applySummaryQuickFilter({ nextResult: 'ALL', nextAnalysis: 'ALL' })}
            aria-pressed={
              statusFilter === 'PENDING_APPROVAL' &&
              aiResultFilter === 'ALL' &&
              analysisFilter === 'ALL'
            }
            className="hybrid-stat-card hybrid-stat-card--lead"
          >
            <div className="hybrid-stat-top">
              <span className="hybrid-stat-label">Chờ phê duyệt</span>
              <ShieldAlert size={16} aria-hidden="true" />
            </div>
            <div className="hybrid-stat-val">
              {summary ? summary.pendingApprovalCount.toLocaleString('vi-VN') : '—'}
            </div>
            <div className="hybrid-stat-foot">Tổng tin trong hàng đợi Admin</div>
          </button>

          {[
            {
              label: 'Cần xem xét',
              value: needsReviewCount,
              foot: 'Có dấu hiệu cần rà soát kỹ',
              icon: AlertTriangle,
              iconClass: 'text-[#b45309]',
              tone: 'warning',
              filter: { nextResult: 'NEEDS_REVIEW', nextAnalysis: 'COMPLETED' },
              pressed:
                statusFilter === 'PENDING_APPROVAL' &&
                aiResultFilter === 'NEEDS_REVIEW' &&
                analysisFilter === 'COMPLETED',
            },
            {
              label: 'An toàn',
              value: safeCount,
              foot: 'Chưa phát hiện dấu hiệu rủi ro',
              icon: ShieldCheck,
              iconClass: 'text-[#245130]',
              tone: 'positive',
              filter: { nextResult: 'SAFE', nextAnalysis: 'COMPLETED' },
              pressed:
                statusFilter === 'PENDING_APPROVAL' &&
                aiResultFilter === 'SAFE' &&
                analysisFilter === 'COMPLETED',
            },
            {
              label: 'Chưa phân tích',
              value: summary?.notAnalyzedCount,
              foot: 'Chưa có kết quả AI',
              icon: MinusCircle,
              iconClass: 'text-muted',
              tone: 'neutral',
              filter: { nextResult: 'ALL', nextAnalysis: 'NOT_ANALYZED' },
              pressed:
                statusFilter === 'PENDING_APPROVAL' &&
                aiResultFilter === 'ALL' &&
                analysisFilter === 'NOT_ANALYZED',
            },
            {
              label: 'Đang phân tích',
              value: summary?.inProgressCount,
              foot: 'Hệ thống đang xử lý',
              icon: Clock,
              iconClass: 'text-[#254866]',
              tone: 'info',
              filter: { nextResult: 'ALL', nextAnalysis: 'IN_PROGRESS' },
              pressed:
                statusFilter === 'PENDING_APPROVAL' &&
                aiResultFilter === 'ALL' &&
                analysisFilter === 'IN_PROGRESS',
            },
            {
              label: 'Phân tích thất bại',
              value: summary?.failedCount,
              foot: 'Cần thử lại hoặc duyệt tay',
              icon: XCircle,
              iconClass: 'text-[#962b25]',
              tone: 'danger',
              filter: { nextResult: 'ALL', nextAnalysis: 'FAILED' },
              pressed:
                statusFilter === 'PENDING_APPROVAL' &&
                aiResultFilter === 'ALL' &&
                analysisFilter === 'FAILED',
            },
          ].map((tile) => {
            const TileIcon = tile.icon
            return (
              <button
                key={tile.label}
                type="button"
                onClick={() => applySummaryQuickFilter(tile.filter)}
                aria-pressed={tile.pressed}
                data-tone={tile.tone}
                className="hybrid-stat-card"
              >
                <div className="hybrid-stat-top">
                  <span className="hybrid-stat-label">{tile.label}</span>
                  <TileIcon size={15} className={tile.iconClass} aria-hidden="true" />
                </div>
                <div className="hybrid-stat-val">
                  {tile.value != null ? Number(tile.value).toLocaleString('vi-VN') : '—'}
                </div>
                <div className="hybrid-stat-foot">{tile.foot}</div>
              </button>
            )
          })}
        </div>
      </section>

      {/* Command Bar & Filters (Section 6) */}
      <div className="admin-ui-toolbar admin-ui-toolbar--col admin-ui-enter admin-ui-enter-1">
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <search className="admin-ui-search-box">
            <label htmlFor="admin-job-search" className="sr-only">
              Tìm tin tuyển dụng
            </label>
            <Search size={15} className="admin-ui-search-icon" aria-hidden="true" />
            <input
              id="admin-job-search"
              type="search"
              className="input admin-ui-search-input"
              placeholder="Tìm theo tiêu đề, công ty, địa điểm hoặc kỹ năng..."
              value={keywordInput}
              onChange={(e) => setKeywordInput(e.target.value)}
            />
            {keywordInput && (
              <button
                type="button"
                onClick={() => setKeywordInput('')}
                aria-label="Xóa từ khóa"
                className="admin-ui-search-clear"
              >
                <X size={15} aria-hidden="true" />
              </button>
            )}
          </search>

          <div className="admin-ui-tabs" role="group" aria-label="Trạng thái tin tuyển dụng">
            {[
              { id: 'PENDING_APPROVAL', label: 'Chờ duyệt' },
              { id: 'PUBLISHED', label: 'Đang hiển thị' },
              { id: 'REJECTED_CLOSED', label: 'Từ chối / Đóng' },
              { id: 'DRAFT', label: 'Bản nháp' },
              { id: 'ALL', label: 'Tất cả' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.id)
                  setPage(0)
                }}
                className="admin-ui-tab"
                aria-pressed={statusFilter === tab.id}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="hybrid-filter-row">
          <div className="hybrid-field">
            <label htmlFor="filter-ai-result" className="hybrid-field-label">
              Kết quả AI
            </label>
            <select
              id="filter-ai-result"
              className="input"
              value={aiResultFilter}
              onChange={(e) => {
                const nextResult = e.target.value
                setAiResultFilter(nextResult)
                if (
                  (nextResult === 'NEEDS_REVIEW' || nextResult === 'SAFE') &&
                  NON_COMPLETED_ANALYSIS_STATES.has(analysisFilter)
                ) {
                  setAnalysisFilter('ALL')
                }
                setPage(0)
              }}
            >
              <option value="ALL">Tất cả kết quả AI</option>
              <option value="NEEDS_REVIEW">Cần xem xét</option>
              <option value="SAFE">An toàn</option>
              <option value="NONE">Chưa có kết quả</option>
            </select>
          </div>

          <div className="hybrid-field">
            <label htmlFor="filter-analysis" className="hybrid-field-label">
              Trạng thái phân tích
            </label>
            <select
              id="filter-analysis"
              className="input"
              value={analysisFilter}
              onChange={(e) => {
                const nextAnalysis = e.target.value
                setAnalysisFilter(nextAnalysis)
                if (NON_COMPLETED_ANALYSIS_STATES.has(nextAnalysis)) {
                  setAiResultFilter('ALL')
                }
                setPage(0)
              }}
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="COMPLETED">Đã phân tích</option>
              <option value="IN_PROGRESS">Đang phân tích</option>
              <option value="NOT_ANALYZED">Chưa phân tích</option>
              <option value="FAILED">Phân tích thất bại</option>
              <option value="DISABLED">AI đang tắt</option>
            </select>
          </div>

          <div className="hybrid-field">
            <label htmlFor="filter-sort" className="hybrid-field-label">
              Sắp xếp theo
            </label>
            <select
              id="filter-sort"
              className="input"
              value={`${sortBy}:${sortDir}`}
              onChange={(e) => {
                const [nextField, nextDir] = e.target.value.split(':')
                setSortBy(nextField)
                setSortDir(nextDir)
                setPage(0)
              }}
            >
              <option value="priority:desc">Kết quả AI (Cần xem xét trước)</option>
              <option value="priority:asc">Kết quả AI (An toàn trước)</option>
              <option value="createdAt:desc">Thời gian đăng (Mới nhất)</option>
              <option value="createdAt:asc">Thời gian đăng (Cũ nhất)</option>
              <option value="analyzedAt:desc">Phân tích gần nhất</option>
            </select>
          </div>

          <button type="button" onClick={resetFilters} className="btn-secondary whitespace-nowrap">
            Đặt lại lọc
          </button>
        </div>
      </div>

      {/* Disclaimer bar */}
      <p className="text-xs text-muted">
        Lưu ý: Kết quả AI chỉ mang tính hỗ trợ sàng lọc. Nhãn <strong>“An toàn”</strong> nghĩa là hệ thống chưa
        phát hiện dấu hiệu rủi ro, không phải kết luận chắc chắn; mở chi tiết bài đăng để xem đầy đủ phân tích
        chuyên sâu trước khi duyệt.
      </p>

      {/* Jobs Moderation Table */}
      <div className="admin-ui-panel admin-table-frame admin-ui-enter admin-ui-enter-2">
        {loading ? (
          <div className="space-y-3 p-5" role="status">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="admin-ui-skel h-14 w-full" />
            ))}
          </div>
        ) : error ? (
          <div className="admin-state space-y-3" role="alert">
            <p>{error}</p>
            <button type="button" onClick={() => refreshAll({ silent: false })} className="btn-primary">
              Thử lại
            </button>
          </div>
        ) : jobs.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="Không có tin tuyển dụng phù hợp"
              description="Thử thay đổi bộ lọc trạng thái tin, kết quả AI hoặc từ khóa tìm kiếm."
              action={
                <button type="button" onClick={resetFilters} className="btn-secondary">
                  Đặt lại bộ lọc
                </button>
              }
            />
          </div>
        ) : (
          <>
            <p className="admin-table-hint">Cuộn ngang để xem đầy đủ kết quả AI và thao tác.</p>
            <div className="dashboard-scroll" tabIndex={0} role="region" aria-labelledby="admin-jobs-table-cap">
              <table className="admin-table hybrid-jobs-table w-full min-w-[960px] text-left">
                <caption id="admin-jobs-table-cap" className="sr-only">
                  Danh sách tin tuyển dụng và kết quả phân tích AI
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Tin tuyển dụng</th>
                    <th scope="col">Doanh nghiệp</th>
                    <th
                      scope="col"
                      aria-sort={
                        sortBy === 'createdAt'
                          ? sortDir === 'asc'
                            ? 'ascending'
                            : 'descending'
                          : undefined
                      }
                    >
                      <button
                        type="button"
                        onClick={() => handleHeaderSort('createdAt')}
                        aria-description="Có thể sắp xếp"
                        className="hybrid-th-btn"
                      >
                        <span>Thời gian đăng</span>
                        <SortDirectionIcon active={sortBy === 'createdAt'} dir={sortDir} />
                      </button>
                    </th>
                    <th scope="col">Trạng thái duyệt</th>
                    <th
                      scope="col"
                      aria-sort={
                        sortBy === 'priority'
                          ? sortDir === 'asc'
                            ? 'ascending'
                            : 'descending'
                          : undefined
                      }
                    >
                      <button
                        type="button"
                        onClick={() => handleHeaderSort('priority')}
                        aria-description="Có thể sắp xếp"
                        className="hybrid-th-btn"
                      >
                        <span>Kết quả AI</span>
                        <SortDirectionIcon active={sortBy === 'priority'} dir={sortDir} />
                      </button>
                    </th>
                    <th
                      scope="col"
                      aria-sort={
                        sortBy === 'analyzedAt'
                          ? sortDir === 'asc'
                            ? 'ascending'
                            : 'descending'
                          : undefined
                      }
                    >
                      <button
                        type="button"
                        onClick={() => handleHeaderSort('analyzedAt')}
                        aria-description="Có thể sắp xếp"
                        className="hybrid-th-btn"
                      >
                        <span>Phân tích gần nhất</span>
                        <SortDirectionIcon active={sortBy === 'analyzedAt'} dir={sortDir} />
                      </button>
                    </th>
                    <th scope="col" className="text-right">
                      Thao tác
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {jobs.map((j) => (
                      <tr key={j.id}>
                        <th scope="row" data-primary>
                          <button
                            type="button"
                            onClick={() => setSelectedJob(j)}
                            className="text-left font-semibold text-ink hover:text-jade-700 hover:underline"
                          >
                            {j.title}
                          </button>
                          <div className="mt-0.5 text-xs font-normal text-muted">
                            {formatCategory(j.category)} · {formatJobType(j.jobType)} ·{' '}
                            {formatSalaryRange(j.minSalary, j.maxSalary)}
                          </div>
                        </th>
                        <td>
                          <span className="admin-cell-label" aria-hidden="true">
                            Doanh nghiệp
                          </span>
                          <div>
                            <div className="font-medium text-ink">{j.company?.name || 'Doanh nghiệp'}</div>
                            <div className="text-xs text-muted">{j.location || '—'}</div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap">
                          <span className="admin-cell-label" aria-hidden="true">
                            Thời gian đăng
                          </span>
                          <div>
                            <time dateTime={j.createdAt || undefined} className="text-xs text-ink">
                              {formatDateTime(j.createdAt)}
                            </time>
                          </div>
                        </td>
                        <td className="whitespace-nowrap">
                          <span className="admin-cell-label" aria-hidden="true">
                            Trạng thái duyệt
                          </span>
                          <div>
                            <StatusBadge status={j.status} />
                          </div>
                        </td>
                        <td className="whitespace-nowrap">
                          <span className="admin-cell-label" aria-hidden="true">
                            Kết quả AI
                          </span>
                          <div>
                            <AiResultCell hybrid={j.hybrid} />
                          </div>
                        </td>
                        <td className="whitespace-nowrap">
                          <span className="admin-cell-label" aria-hidden="true">
                            Phân tích gần nhất
                          </span>
                          <div>
                            <time
                              dateTime={j.hybrid?.analyzedAt || undefined}
                              className="text-xs text-muted"
                            >
                              {formatDateTime(j.hybrid?.analyzedAt, { assumeUtc: true })}
                            </time>
                          </div>
                        </td>
                        <td className="text-right whitespace-nowrap">
                          <span className="admin-cell-label" aria-hidden="true">
                            Thao tác
                          </span>
                          <div>
                            <div className="admin-row-actions flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => setSelectedJob(j)}
                                title="Xem chi tiết kiểm duyệt"
                                aria-label={`Xem chi tiết ${j.title}`}
                                className="admin-icon-action"
                              >
                                <Eye size={16} aria-hidden="true" />
                                <span className="admin-action-label" aria-hidden="true">
                                  Chi tiết
                                </span>
                              </button>
                              {j.status === 'PENDING_APPROVAL' && (
                                <button
                                  type="button"
                                  onClick={() => handleApprove(j.id)}
                                  disabled={actionLoading}
                                  title="Phê duyệt bài đăng"
                                  aria-label={`Phê duyệt ${j.title}`}
                                  className="admin-icon-action"
                                  data-action="approve"
                                >
                                  <CheckCircle size={16} aria-hidden="true" />
                                  <span className="admin-action-label" aria-hidden="true">
                                    Phê duyệt
                                  </span>
                                </button>
                              )}
                              {['PENDING_APPROVAL', 'PUBLISHED'].includes(j.status) && (
                                <button
                                  type="button"
                                  onClick={() => openRejectModal(j.id)}
                                  disabled={actionLoading}
                                  title="Từ chối duyệt"
                                  aria-label={`Từ chối ${j.title}`}
                                  className="admin-icon-action"
                                  data-action="reject"
                                >
                                  <XCircle size={16} aria-hidden="true" />
                                  <span className="admin-action-label" aria-hidden="true">
                                    Từ chối
                                  </span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(j)}
                                disabled={actionLoading}
                                title="Xóa tin đăng"
                                aria-label={`Xóa ${j.title}`}
                                className="admin-icon-action"
                                data-action="delete"
                              >
                                <Trash2 size={16} aria-hidden="true" />
                                <span className="admin-action-label" aria-hidden="true">
                                  Xóa
                                </span>
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        <Pagination
          page={page}
          totalPages={totalPages}
          totalElements={totalElements}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </div>

      {deleteTarget && (
        <DeleteDialog
          title="Xóa tin tuyển dụng"
          onClose={() => setDeleteTarget(null)}
          onConfirm={() => handleDelete(deleteTarget.id)}
          busy={actionLoading}
        >
          Tin “{deleteTarget.title}” sẽ bị xóa vĩnh viễn.
        </DeleteDialog>
      )}

      {selectedJob && (
        <JobModerationDrawer
          job={selectedJob}
          onClose={() => setSelectedJob(null)}
          onApprove={handleApprove}
          onOpenReject={openRejectModal}
          onJobUpdated={() => refreshAll({ silent: true })}
          actionLoading={actionLoading}
        />
      )}

      {rejectModalOpen && (
        <DashboardDialog
          labelledBy="admin-job-reject-title"
          onClose={() => setRejectModalOpen(false)}
        >
          <div className="w-md max-w-full overflow-hidden">
            <div className="border-b border-[#e5ebe1] bg-[#fafaf6] p-5 sm:p-6">
              <h3 id="admin-job-reject-title" className="text-lg font-bold text-ink">
                Từ chối bài đăng tuyển dụng
              </h3>
              <p className="mt-1 text-xs text-muted">
                Nhập lý do để nhà tuyển dụng nắm rõ và chỉnh sửa lại tin.
              </p>
            </div>
            <div className="space-y-4 p-5 sm:p-6">
              <div>
                <label className="label" htmlFor="admin-reject-reason">
                  Lý do từ chối
                </label>
                <textarea
                  rows={4}
                  placeholder="VD: Yêu cầu đóng phí/đặt cọc trái quy định, sai lệch thông tin..."
                  id="admin-reject-reason"
                  data-initial-focus
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  className="input resize-y"
                />
              </div>
              <div className="flex flex-wrap justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setRejectModalOpen(false)}
                  className="btn-secondary"
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  onClick={handleConfirmReject}
                  disabled={actionLoading}
                  className="btn-danger"
                >
                  {actionLoading ? 'Đang xử lý...' : 'Xác nhận từ chối'}
                </button>
              </div>
            </div>
          </div>
        </DashboardDialog>
      )}
    </div>
  )
}
