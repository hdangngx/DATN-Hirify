import DashboardDialog from '../../components/DashboardDialog'
import {
  FileText,
  Search,
  X,
  Calendar,
  Video,
  Clock
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router'
import PageHeader from '../../components/PageHeader'
import { useCompany } from '../../context/CompanyContext'
import applicationApi from '../../services/applicationApi'
import jobService from '../../services/jobService'
import { openResumePdf } from '../../services/resumeFileService'
import interviewApi from '../../services/interviewApi'
import Pagination from '../../components/Pagination'
import CompanyApprovalGuard from '../../components/CompanyApprovalGuard'
import { parseJobIdParam } from '../../utils/jobManagementHelpers'
import { collectPages, paginate, readPage } from '../../utils/dataIntegrity'

const statuses = [
  { value: 'PENDING', label: 'Chờ xử lý' },
  { value: 'REVIEWING', label: 'Đang xem xét' },
  { value: 'INTERVIEW', label: 'Phỏng vấn' },
  { value: 'ACCEPTED', label: 'Đã nhận' },
  { value: 'REJECTED', label: 'Từ chối' },
]

const statusColors = {
  PENDING: 'bg-slate-50 text-slate-700 border-slate-200',
  REVIEWING: 'bg-amber-50 text-amber-800 border-amber-200',
  INTERVIEW: 'bg-sky-50 text-sky-800 border-sky-200',
  ACCEPTED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  REJECTED: 'bg-rose-50 text-rose-800 border-rose-200',
}

const errorMessage = (error, fallback) =>
  typeof error?.response?.data?.message === 'string'
    ? error.response.data.message
    : error?.message || fallback

export default function RecruiterApplications() {
  const { company, isApproved, reload, loading: loadingCompanies } = useCompany()
  const companyId = company?.companyId
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const rawJobId = searchParams.get('jobId')
  const { jobId: activeJobId, isInvalid: isInvalidJobId } = useMemo(
    () => parseJobIdParam(rawJobId),
    [rawJobId]
  )

  const interviewTrigger = useRef(null)
  const currentCompanyId = useRef(companyId)
  const previousCompanyIdRef = useRef(companyId ?? null)
  currentCompanyId.current = companyId

  const [applications, setApplications] = useState([])
  const [companyJobTitles, setCompanyJobTitles] = useState([])
  const [loading, setLoading] = useState(true)
  const [viewingId, setViewingId] = useState(null)
  const [updatingId, setUpdatingId] = useState(null)
  const [error, setError] = useState('')
  const [filterError, setFilterError] = useState(false)
  const [success, setSuccess] = useState('')
  const [selectedJobTitle, setSelectedJobTitle] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedJob, setSelectedJob] = useState('ALL')
  const [selectedStatus, setSelectedStatus] = useState('ALL')
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [totalElements, setTotalElements] = useState(0)
  const pageSize = 10

  // State cho Quản lý Lịch phỏng vấn (Bổ sung mới)
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false)
  const [scheduleApp, setScheduleApp] = useState(null)
  const [scheduling, setScheduling] = useState(false)
  const [scheduleForm, setScheduleForm] = useState({
    interviewTime: '',
    locationOrLink: '',
    interviewerName: '',
    notes: ''
  })
  const [viewInterviewModalOpen, setViewInterviewModalOpen] = useState(false)
  const [currentInterviewDetail, setCurrentInterviewDetail] = useState(null)
  const [loadingInterviewDetail, setLoadingInterviewDetail] = useState(false)

  // Nếu đổi công ty khi đang xem lọc ?jobId của công ty cũ, bỏ lọc để tránh gọi nhầm tin
  useEffect(() => {
    const prev = previousCompanyIdRef.current
    previousCompanyIdRef.current = companyId ?? null
    if (prev != null && companyId != null && prev !== companyId && rawJobId != null) {
      setSearchParams({}, { replace: true })
    }
  }, [companyId, rawJobId, setSearchParams])

  // Reset phân trang và bộ lọc cục bộ khi đổi công ty hoặc đổi tin tuyển dụng trên URL
  useEffect(() => {
    setPage(0)
    setSelectedJob('ALL')
    setSelectedStatus('ALL')
    setSearchTerm('')
    setError('')
    setFilterError(false)
    setSuccess('')
    setSelectedJobTitle('')
  }, [companyId, rawJobId])

  // Tải danh sách toàn bộ tin tuyển dụng của công ty để bộ lọc "Vị trí" không bị giới hạn trong 1 trang
  useEffect(() => {
    let cancelled = false
    if (!companyId || !isApproved || activeJobId != null) {
      setCompanyJobTitles([])
      return () => { cancelled = true }
    }
    collectPages((p, s) => jobService.getCompanyJobs(companyId, p, s), {
      pageSize: 100,
      isCurrent: () => !cancelled,
    })
      .then((allJobs) => {
        if (!cancelled) {
          setCompanyJobTitles(
            [...new Set(allJobs.map((j) => j.title).filter(Boolean))]
          )
        }
      })
      .catch(() => {
        if (!cancelled) setCompanyJobTitles([])
      })
    return () => { cancelled = true }
  }, [companyId, isApproved, activeJobId])

  const hasLocalFilters = Boolean(
    searchTerm.trim() || selectedStatus !== 'ALL' || (activeJobId == null && selectedJob !== 'ALL')
  )

  useEffect(() => {
    let cancelled = false
    setApplications([])
    setError('')
    setFilterError(false)

    if (!companyId || !isApproved) {
      setLoading(false)
      return () => {
        cancelled = true
      }
    }

    if (isInvalidJobId) {
      setTotalPages(0)
      setTotalElements(0)
      setFilterError(true)
      setError('Mã tin tuyển dụng trên đường dẫn không hợp lệ.')
      setLoading(false)
      return () => {
        cancelled = true
      }
    }

    setLoading(true)
    async function loadApplications() {
      try {
        const fetchSourcePage = (p, s) =>
          activeJobId != null
            ? applicationApi.getJobApplications(companyId, activeJobId, p, s)
            : applicationApi.getCompanyApplications(companyId, p, s)

        const navTitle =
          typeof location.state?.jobTitle === 'string' && location.state.jobTitle.trim()
            ? location.state.jobTitle.trim()
            : ''

        if (hasLocalFilters) {
          const [allItems, jobDetail] = await Promise.all([
            collectPages(fetchSourcePage, {
              pageSize: 100,
              isCurrent: () => !cancelled,
            }),
            activeJobId != null
              ? jobService.getCompanyJob(companyId, activeJobId).catch(() => null)
              : Promise.resolve(null),
          ])
          if (cancelled) return

          const keyword = searchTerm.trim().toLowerCase()
          const filtered = allItems.filter((app) => {
            const matchesKeyword =
              !keyword ||
              [app.candidateName, app.candidateEmail, app.jobTitle].some((value) =>
                value?.toLowerCase().includes(keyword)
              )
            const matchesJob = activeJobId != null || selectedJob === 'ALL' || app.jobTitle === selectedJob
            const matchesStatus = selectedStatus === 'ALL' || app.status === selectedStatus
            return matchesKeyword && matchesJob && matchesStatus
          })

          const paged = paginate(filtered, page, pageSize)
          setApplications(paged.content)
          setTotalPages(paged.totalPages)
          setTotalElements(paged.totalElements)
          if (paged.page !== page) {
            setPage(paged.page)
          }
          if (activeJobId != null) {
            setSelectedJobTitle(
              jobDetail?.title || allItems[0]?.jobTitle || navTitle || `Tin tuyển dụng #${activeJobId}`
            )
          } else {
            setSelectedJobTitle('')
          }
        } else if (activeJobId != null) {
          const [data, jobDetail] = await Promise.all([
            fetchSourcePage(page, pageSize),
            jobService.getCompanyJob(companyId, activeJobId).catch(() => null),
          ])
          if (cancelled) return
          const parsed = readPage(data)
          setApplications(parsed.content)
          setTotalPages(parsed.totalPages)
          setTotalElements(parsed.totalElements)
          if (parsed.totalPages > 0 && page >= parsed.totalPages) {
            setPage(parsed.totalPages - 1)
          }
          setSelectedJobTitle(
            jobDetail?.title || parsed.content[0]?.jobTitle || navTitle || `Tin tuyển dụng #${activeJobId}`
          )
        } else {
          const data = await fetchSourcePage(page, pageSize)
          if (cancelled) return
          const parsed = readPage(data)
          setApplications(parsed.content)
          setTotalPages(parsed.totalPages)
          setTotalElements(parsed.totalElements)
          if (parsed.totalPages > 0 && page >= parsed.totalPages) {
            setPage(parsed.totalPages - 1)
          }
          setSelectedJobTitle('')
        }
      } catch (err) {
        if (!cancelled) {
          setTotalPages(0)
          setTotalElements(0)
          setFilterError(activeJobId != null)
          setError(errorMessage(err, 'Không thể tải hồ sơ ứng viên.'))
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadApplications()
    return () => {
      cancelled = true
    }
  }, [companyId, isApproved, activeJobId, isInvalidJobId, page, hasLocalFilters, searchTerm, selectedJob, selectedStatus, location.state])

  const handleViewAllApplications = () => {
    setPage(0)
    setSelectedJob('ALL')
    setSelectedStatus('ALL')
    setSearchTerm('')
    setError('')
    setFilterError(false)
    setSelectedJobTitle('')
    setSearchParams({})
  }

  const jobOptions = useMemo(() => {
    const merged = new Set([
      ...companyJobTitles,
      ...applications.map((app) => app.jobTitle).filter(Boolean),
    ])
    return [...merged]
  }, [companyJobTitles, applications])

  const filteredApplications = applications

  async function handleViewCV(app) {
    if (!app.resumeUrl) return
    setError('')
    setViewingId(app.id)
    try {
      await openResumePdf(app.resumeUrl)
    } catch (err) {
      setError(errorMessage(err, 'Không thể mở CV của ứng viên.'))
    } finally {
      setViewingId(null)
    }
  }

  // Cập nhật trạng thái ứng viên thật về PostgreSQL
  async function handleStatusChange(app, newStatus) {
    if (!companyId || newStatus === app.status || updatingId !== null) return

    // Nếu chuyển sang trạng thái INTERVIEW -> Gợi ý mở modal lên lịch phỏng vấn kèm ngày giờ
    if (newStatus === 'INTERVIEW') {
      handleOpenScheduleModal(app)
      return
    }

    const targetCompanyId = companyId
    setUpdatingId(app.id)
    setError('')
    setSuccess('')
    try {
      const updated = await applicationApi.updateStatus(targetCompanyId, app.id, newStatus)
      if (currentCompanyId.current !== targetCompanyId) return
      setApplications((current) =>
        current.map((item) =>
          item.id === app.id
            ? { ...item, ...updated, status: updated?.status || newStatus }
            : item
        )
      )
      setSuccess(
        `Đã cập nhật trạng thái của ${app.candidateName || app.candidateEmail} thành "${
          statuses.find((s) => s.value === newStatus)?.label
        }".`
      )
    } catch (err) {
      if (currentCompanyId.current === targetCompanyId) {
        setError(errorMessage(err, 'Không thể cập nhật trạng thái ứng tuyển.'))
      }
    } finally {
      setUpdatingId(null)
    }
  }

  // Mở modal lên lịch phỏng vấn
  const handleOpenScheduleModal = (app) => {
    setScheduleApp(app)
    setError('')
    setSuccess('')
    // Gợi ý ngày giờ phỏng vấn mặc định: ngày mai lúc 09:00 sáng
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    tomorrow.setHours(9, 0, 0, 0)
    const pad = (n) => String(n).padStart(2, '0')
    const defaultDateTime = `${tomorrow.getFullYear()}-${pad(tomorrow.getMonth() + 1)}-${pad(tomorrow.getDate())}T09:00`

    setScheduleForm({
      interviewTime: defaultDateTime,
      locationOrLink: 'https://meet.google.com/hirify-interview',
      interviewerName: company?.name ? `${company.name} Interview Panel` : 'Ban Tuyển dụng',
      notes: 'Ứng viên vui lòng chuẩn bị máy tính có camera, microphone và CV bản cứng/file mềm.'
    })
    setScheduleModalOpen(true)
  }

  // Xác nhận lên lịch phỏng vấn
  const handleConfirmSchedule = async (e) => {
    e.preventDefault()
    if (!companyId || !scheduleApp) return
    setScheduling(true)
    setError('')
    setSuccess('')
    try {
      await interviewApi.scheduleInterview(companyId, scheduleApp.id, scheduleForm)
      setScheduleModalOpen(false)
      setApplications((prev) =>
        prev.map((a) => (a.id === scheduleApp.id ? { ...a, status: 'INTERVIEW' } : a))
      )
      setSuccess(
        `Đã lên lịch phỏng vấn và gửi thư mời email tự động tới ${
          scheduleApp.candidateName || scheduleApp.candidateEmail
        }!`
      )
    } catch (err) {
      setError(errorMessage(err, 'Không thể lên lịch phỏng vấn. Vui lòng kiểm tra lại.'))
    } finally {
      setScheduling(false)
    }
  }

  // Xem chi tiết lịch phỏng vấn của hồ sơ
  const handleViewInterview = async (applicationId) => {
    setError('')
    setLoadingInterviewDetail(true)
    try {
      const data = await interviewApi.getInterviewByApplication(applicationId)
      if (data) {
        setCurrentInterviewDetail(data)
        setViewInterviewModalOpen(true)
      } else {
        setError('Chưa có thông tin lịch hẹn chi tiết cho ứng viên này.')
      }
    } catch (err) {
      setError(errorMessage(err, 'Không thể tải chi tiết lịch phỏng vấn.'))
    } finally {
      setLoadingInterviewDetail(false)
    }
  }

  return (
    <div className="workspace-page space-y-6">
      <PageHeader
        eyebrow="Hồ sơ tuyển dụng"
        title="Ứng viên"
        description={
          company
            ? `Quản lý hồ sơ ứng tuyển của ${company.name}.`
            : 'Xem CV ứng viên và cập nhật trạng thái theo quy trình tuyển dụng.'
        }
      />

      {!isApproved ? (
        <CompanyApprovalGuard
          company={company}
          reload={reload}
          featureName="Xem và Quản lý hồ sơ ứng viên"
        />
      ) : (
        <>
          {error && (
            <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              <span>{error}</span>
              {(filterError || activeJobId != null || isInvalidJobId) && (
                <button
                  type="button"
                  onClick={handleViewAllApplications}
                  className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-100"
                >
                  Xem toàn bộ hồ sơ ứng viên
                </button>
              )}
            </div>
          )}

      {success && (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          {success}
        </div>
      )}

      {activeJobId != null && !filterError && !isInvalidJobId && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-jade-200 bg-jade-50/70 px-4 py-3 text-sm text-ink">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-jade-700">Đang lọc theo tin tuyển dụng</p>
            <p className="font-semibold text-ink">
              {selectedJobTitle || `Tin tuyển dụng #${activeJobId}`}
              <span className="ml-2 font-normal text-slate-600">
                ({totalElements} ứng viên)
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={handleViewAllApplications}
            className="btn-secondary text-xs"
          >
            Xem toàn bộ hồ sơ ứng viên
          </button>
        </div>
      )}

      <div className="card rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
        <div className="workspace-table-filters mb-6 flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search
              size={17}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              aria-label="Tìm ứng viên"
              placeholder="Tên ứng viên, email, vị trí..."
              className="min-w-0 max-w-full w-full rounded-lg border border-slate-200 py-2 pl-10 pr-4 text-sm outline-none focus:border-jade-500 focus:ring-1 focus:ring-jade-500"
              value={searchTerm}
              onChange={(event) => { setSearchTerm(event.target.value); setPage(0) }}
            />
          </div>
          <div className="flex flex-wrap gap-3">
            {activeJobId == null && (
              <select
                aria-label="Lọc vị trí"
                className="min-w-0 max-w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                value={selectedJob}
                onChange={(event) => { setSelectedJob(event.target.value); setPage(0) }}
              >
                <option value="ALL">Tất cả vị trí</option>
                {jobOptions.map((job) => (
                  <option key={job} value={job}>
                    {job}
                  </option>
                ))}
              </select>
            )}
            <select
              aria-label="Lọc trạng thái"
              className="min-w-0 max-w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={selectedStatus}
              onChange={(event) => { setSelectedStatus(event.target.value); setPage(0) }}
            >
              <option value="ALL">Tất cả trạng thái</option>
              {statuses.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading || loadingCompanies ? (
          <div className="py-12 text-center text-sm text-slate-500">Đang tải hồ sơ ứng viên...</div>
        ) : !companyId ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Hãy chọn hoặc tạo công ty trước khi xem hồ sơ ứng viên.
          </div>
        ) : filteredApplications.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500 space-y-3">
            <p>
              {activeJobId != null && !filterError && !searchTerm.trim() && selectedStatus === 'ALL'
                ? `Chưa có ứng viên nào ứng tuyển vào tin "${selectedJobTitle || `#${activeJobId}`}".`
                : 'Không tìm thấy hồ sơ ứng tuyển phù hợp.'}
            </p>
            {activeJobId != null && (
              <button
                type="button"
                onClick={handleViewAllApplications}
                className="btn-secondary text-xs"
              >
                Xem toàn bộ hồ sơ ứng viên
              </button>
            )}
          </div>
        ) : (
          <div className="dashboard-scroll workspace-scroll" tabIndex={0} role="region" aria-label="Danh sách hồ sơ ứng viên">
            <table className="w-full min-w-[850px] text-left text-sm">
              <caption className="workspace-scroll-hint text-left">Cuộn ngang để xem thêm cột và thao tác.</caption>
              <thead className="border-b border-slate-100 bg-slate-50 font-semibold text-slate-700">
                <tr>
                  <th scope="col" className="p-4">Ứng viên</th>
                  <th scope="col" className="p-4">Vị trí</th>
                  <th scope="col" className="p-4">Kinh nghiệm</th>
                  <th scope="col" className="p-4">Trạng thái</th>
                  <th scope="col" className="workspace-table-actions p-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-600">
                {filteredApplications.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50">
                    <td className="p-4">
                      <p className="font-semibold text-ink">{app.candidateName || app.candidateEmail}</p>
                      {app.candidateEmail && (
                        <p className="text-xs text-slate-500">{app.candidateEmail}</p>
                      )}
                    </td>
                    <td className="p-4">
                      <p className="font-medium text-slate-900">{app.jobTitle}</p>
                    </td>
                    <td className="p-4">
                      {app.candidateExperienceYears != null
                        ? `${app.candidateExperienceYears} năm`
                        : '—'}
                    </td>
                    <td className="p-4">
                      <div className="flex flex-col gap-1.5">
                        <select
                          aria-label={`Trạng thái ứng tuyển của ${app.candidateName || app.candidateEmail}`}
                          title="Thay đổi trạng thái ứng tuyển"
                          value={app.status || 'PENDING'}
                          onChange={(event) => handleStatusChange(app, event.target.value)}
                          disabled={updatingId !== null}
                          className={`max-w-[170px] cursor-pointer rounded-lg border px-3 py-2 text-xs font-semibold outline-none focus:ring-2 focus:ring-jade-200 disabled:cursor-wait disabled:opacity-60 ${
                            statusColors[app.status] || statusColors.PENDING
                          }`}
                        >
                          {statuses.map((s) => (
                            <option key={s.value} value={s.value}>
                              {s.label}
                            </option>
                          ))}
                        </select>

                        {/* Nút thao tác nhanh với Lịch phỏng vấn */}
                        {app.status === 'INTERVIEW' ? (
                          <button
                            type="button"
                            disabled={loadingInterviewDetail}
                            onClick={(event) => {
                              interviewTrigger.current = event.currentTarget
                              handleViewInterview(app.id)
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-purple-700 hover:underline"
                          >
                            <Calendar size={12} /> Xem lịch hẹn PV
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleOpenScheduleModal(app)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline"
                          >
                            <Clock size={12} /> Đặt lịch phỏng vấn
                          </button>
                        )}
                      </div>
                      {updatingId === app.id && (
                        <p className="mt-1 text-xs text-muted">Đang lưu...</p>
                      )}
                    </td>
                    <td className="workspace-table-actions p-4 text-right">
                      {app.resumeUrl ? (
                        <button
                          type="button"
                          onClick={() => handleViewCV(app)}
                          disabled={viewingId === app.id}
                          className="inline-flex items-center gap-1.5 font-semibold text-jade-700 hover:underline disabled:cursor-wait disabled:opacity-50"
                        >
                          <FileText size={16} />
                          {viewingId === app.id ? 'Đang mở...' : 'Xem CV'}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Không có CV</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          page={page}
          totalPages={totalPages}
          totalElements={totalElements}
          pageSize={pageSize}
          onPageChange={setPage}
        />
      </div>

      {/* Modal Đặt lịch phỏng vấn cho Recruiter */}
      {scheduleModalOpen && scheduleApp && (
        <DashboardDialog labelledBy="recruiter-schedule-title" onClose={() => { if (!scheduling) setScheduleModalOpen(false) }}>
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <h3 id="recruiter-schedule-title" className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-emerald-600" />
                Lên lịch phỏng vấn: {scheduleApp.candidateName || scheduleApp.candidateEmail}
              </h3>
              <button
                type="button"
                onClick={() => setScheduleModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleConfirmSchedule} className="mt-4 space-y-4">
              <div>
                <label htmlFor="schedule-interviewTime" className="block text-xs font-semibold text-slate-700 mb-1">
                  Thời gian phỏng vấn *
                </label>
                <input
                  type="datetime-local"
                  required
                  id="schedule-interviewTime"
                  data-initial-focus
                  value={scheduleForm.interviewTime}
                  onChange={(e) =>
                    setScheduleForm({ ...scheduleForm, interviewTime: e.target.value })
                  }
                  className="w-full p-2.5 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label htmlFor="schedule-locationOrLink" className="block text-xs font-semibold text-slate-700 mb-1">
                  Địa điểm hoặc Link trực tuyến (Google Meet / Zoom / Văn phòng) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="VD: https://meet.google.com/xxx-yyyy-zzz hoặc Tầng 5 tòa nhà FPT..."
                  id="schedule-locationOrLink"
                  value={scheduleForm.locationOrLink}
                  onChange={(e) =>
                    setScheduleForm({ ...scheduleForm, locationOrLink: e.target.value })
                  }
                  className="w-full p-2.5 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label htmlFor="schedule-interviewerName" className="block text-xs font-semibold text-slate-700 mb-1">
                  Người đại diện / Hội đồng phỏng vấn
                </label>
                <input
                  type="text"
                  placeholder="VD: Trưởng phòng Kỹ thuật hoặc Hội đồng chuyên môn"
                  id="schedule-interviewerName"
                  value={scheduleForm.interviewerName}
                  onChange={(e) =>
                    setScheduleForm({ ...scheduleForm, interviewerName: e.target.value })
                  }
                  className="w-full p-2.5 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label htmlFor="schedule-notes" className="block text-xs font-semibold text-slate-700 mb-1">
                  Ghi chú & Hướng dẫn chuẩn bị cho ứng viên
                </label>
                <textarea
                  rows={3}
                  placeholder="Yêu cầu chuẩn bị máy tính, trang phục lịch sự, đồ án demo..."
                  id="schedule-notes"
                  value={scheduleForm.notes}
                  onChange={(e) =>
                    setScheduleForm({ ...scheduleForm, notes: e.target.value })
                  }
                  className="w-full p-2.5 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={scheduling}
                  onClick={() => setScheduleModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={scheduling}
                  className="px-4 py-2 text-xs font-semibold rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm disabled:opacity-50 inline-flex items-center gap-1.5"
                >
                  {scheduling && <Clock size={14} className="animate-spin" />}
                  {scheduling ? 'Đang gửi thư mời...' : 'Xác nhận & Gửi Email'}
                </button>
              </div>
            </form>
          </div>
        </DashboardDialog>
      )}

      {/* Modal Xem chi tiết lịch phỏng vấn */}
      {viewInterviewModalOpen && currentInterviewDetail && (
        <DashboardDialog labelledBy="recruiter-interview-title" returnFocus={interviewTrigger} onClose={() => setViewInterviewModalOpen(false)}>
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center pb-2 border-b">
              <h3 id="recruiter-interview-title" className="font-bold text-slate-900 flex items-center gap-2">
                <Calendar className="text-emerald-600 w-5 h-5" /> Thông tin buổi phỏng vấn
              </h3>
              <button
                type="button"
                onClick={() => setViewInterviewModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X size={18} />
              </button>
            </div>
            <div className="text-sm space-y-2">
              <p><strong>Ứng viên:</strong> {currentInterviewDetail.candidateName}</p>
              <p><strong>Vị trí:</strong> {currentInterviewDetail.jobTitle}</p>
              <p>
                <strong>Thời gian:</strong>{' '}
                <span className="text-emerald-700 font-semibold">
                  {currentInterviewDetail.interviewTime
                    ? new Date(currentInterviewDetail.interviewTime).toLocaleString('vi-VN')
                    : 'Chưa xác định thời gian'}
                </span>
              </p>
              <p>
                <strong>Địa điểm / Link:</strong>{' '}
                {currentInterviewDetail.locationOrLink?.startsWith('http') ? (
                  <a
                    href={currentInterviewDetail.locationOrLink}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-600 underline break-all inline-flex items-center gap-1"
                  >
                    <Video size={14} /> {currentInterviewDetail.locationOrLink}
                  </a>
                ) : (
                  <span>{currentInterviewDetail.locationOrLink || 'Chưa cập nhật địa điểm hoặc link phỏng vấn'}</span>
                )}
              </p>
              <p><strong>Hội đồng:</strong> {currentInterviewDetail.interviewerName || 'Chưa chỉ định'}</p>
              <p><strong>Ghi chú:</strong> {currentInterviewDetail.notes || 'Không có'}</p>
              <p>
                <strong>Trạng thái:</strong>{' '}
                <span className="bg-emerald-100 text-emerald-800 text-xs px-2.5 py-0.5 rounded-full font-bold">
                  {currentInterviewDetail.status}
                </span>
              </p>
            </div>
            <div className="pt-3 border-t flex justify-end">
              <button
                type="button"
                onClick={() => setViewInterviewModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
              >
                Đóng
              </button>
            </div>
          </div>
        </DashboardDialog>
      )}
        </>
      )}
    </div>
  )
}