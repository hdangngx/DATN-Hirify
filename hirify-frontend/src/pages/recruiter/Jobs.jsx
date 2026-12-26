import StatusBadge from '../../components/StatusBadge'
import { Plus, Power, PowerOff, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import PageHeader from '../../components/PageHeader'
import Pagination from '../../components/Pagination'
import jobService from '../../services/jobService'
import { useCompany } from '../../context/CompanyContext'
import CompanyApprovalGuard from '../../components/CompanyApprovalGuard'
import { buildRecruiterJobApplicationsUrl, sanitizeJobActionError } from '../../utils/jobManagementHelpers'
import { readPage } from '../../utils/dataIntegrity'

export default function RecruiterJobs() {
  const { company: selectedCompany, isApproved, reload } = useCompany()
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [success, setSuccess] = useState('')
  const [actionId, setActionId] = useState(null)
  const [companyId, setCompanyId] = useState(null)
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [totalElements, setTotalElements] = useState(0)
  const pageSize = 10

  useEffect(() => {
    setPage(0)
  }, [selectedCompany?.companyId])

  useEffect(() => {
    initCompanyAndJobs()
  }, [selectedCompany?.companyId, page, isApproved])

  async function initCompanyAndJobs() {
    try {
      setLoading(true)
      setLoadError('')
      if (!isApproved) {
        setJobs([])
        setCompanyId(selectedCompany?.companyId || null)
        setTotalPages(0)
        setTotalElements(0)
        setLoading(false)
        return
      }
      if (!selectedCompany) {
        setJobs([])
        setCompanyId(null)
        setTotalPages(0)
        setTotalElements(0)
        setLoadError('Hãy tạo hoặc chọn công ty trước.')
        return
      }
      const targetCompanyId = selectedCompany.companyId
      setCompanyId(targetCompanyId)
      const jobsData = await jobService.getCompanyJobs(targetCompanyId, page, pageSize)
      const parsed = readPage(jobsData)
      setJobs(parsed.content)
      setTotalPages(parsed.totalPages)
      setTotalElements(parsed.totalElements)
      if (parsed.totalPages > 0 && page >= parsed.totalPages) {
        setPage(parsed.totalPages - 1)
      }
    } catch (err) {
      setLoadError(sanitizeJobActionError(err, 'Không thể tải danh sách công việc. Vui lòng thử lại sau!'))
    } finally {
      setLoading(false)
    }
  }

  // Đóng tin tuyển dụng thật
  const handleCloseJob = async (jobId) => {
    if (!companyId) return
    try {
      setActionId(jobId)
      setActionError('')
      setSuccess('')
      const updated = await jobService.closeJob(companyId, jobId)
      setSuccess('Đã đóng tin tuyển dụng thành công.')
      setJobs((prev) =>
        prev.map((j) => (j.id === jobId ? { ...j, status: updated.status } : j))
      )
    } catch (err) {
      setActionError(sanitizeJobActionError(err, 'Không thể đóng tin tuyển dụng.'))
    } finally {
      setActionId(null)
    }
  }

  // Mở lại tin tuyển dụng thật
  const handlePublishJob = async (jobId) => {
    if (!companyId) return
    try {
      setActionId(jobId)
      setActionError('')
      setSuccess('')
      const updated = await jobService.publishJob(companyId, jobId)
      setSuccess('Đã gửi lại bài đăng tuyển dụng để kiểm duyệt.')
      setJobs((prev) =>
        prev.map((j) => (j.id === jobId ? { ...j, status: updated.status } : j))
      )
    } catch (err) {
      setActionError(sanitizeJobActionError(err, 'Không thể mở lại tin tuyển dụng.'))
    } finally {
      setActionId(null)
    }
  }

  // Xóa tin tuyển dụng
  const handleDeleteJob = async (jobId) => {
    if (!companyId) return
    if (!window.confirm('Bạn có chắc chắn muốn xóa tin tuyển dụng này không? Thao tác này sẽ xóa vĩnh viễn và không thể hoàn tác.')) return
    try {
      setActionId(jobId)
      setActionError('')
      setSuccess('')
      await jobService.deleteJob(companyId, jobId)
      setSuccess('Đã xóa tin tuyển dụng thành công.')
      await initCompanyAndJobs()
    } catch (err) {
      setActionError(sanitizeJobActionError(err, 'Không thể xóa tin tuyển dụng.'))
    } finally {
      setActionId(null)
    }
  }

  return (
    <div className="workspace-page space-y-6">
      <PageHeader
        eyebrow="Nhà tuyển dụng"
        title="Quản lý tin tuyển dụng"
        description="Xem danh sách tin đăng, chỉnh sửa nội dung hoặc thay đổi trạng thái tuyển dụng."
        action={
          isApproved ? (
            <Link to="/recruiter/jobs/new" className="btn-primary flex items-center gap-2">
              <Plus size={18} /> Đăng tin mới
            </Link>
          ) : null
        }
      />

      {!isApproved ? (
        <CompanyApprovalGuard
          company={selectedCompany}
          reload={reload}
          featureName="Đăng bài & Quản lý tin tuyển dụng"
        />
      ) : (
        <>

      {(actionError || loadError) && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-base font-medium text-rose-800">
          {actionError || loadError}
        </div>
      )}

      {success && (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-base font-medium text-emerald-800">
          {success}
        </div>
      )}

      {(!loadError || jobs.length > 0) && (
        <div className="card overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-slate-500">Đang tải danh sách công việc...</div>
          ) : jobs.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              Công ty của bạn chưa có tin tuyển dụng nào.
            </div>
          ) : (
            <div className="dashboard-scroll workspace-scroll" tabIndex={0} role="region" aria-label="Danh sách tin tuyển dụng">
              <table className="w-full min-w-[550px] text-left text-sm">
                <thead className="border-b bg-slate-50 font-semibold text-slate-700">
                  <tr>
                    <th scope="col" className="p-4">Tiêu đề công việc</th>
                    <th scope="col" className="p-4">Địa điểm</th>
                    <th scope="col" className="p-4">Hình thức</th>
                    <th scope="col" className="p-4">Trạng thái</th>
                    <th scope="col" className="p-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-slate-600">
                  {jobs.map((job) => (
                    <tr key={job.id} className="hover:bg-slate-50">
                      <td className="p-4 font-semibold text-ink">
                        <Link
                          to={buildRecruiterJobApplicationsUrl(job.id)}
                          state={{ jobTitle: job.title }}
                          className="text-ink hover:text-jade-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jade-500 rounded-sm"
                          title="Xem danh sách ứng viên của tin tuyển dụng này"
                        >
                          {job.title}
                        </Link>
                      </td>
                      <td className="p-4">{job.location || '—'}</td>
                      <td className="p-4">{job.jobType || '—'}</td>
                      <td className="p-4">
                        <StatusBadge status={job.status} />
                      </td>
                      <td className="workspace-table-actions p-4 text-right space-x-3">
                        <Link
                          to={`/recruiter/jobs/${job.id}/edit`}
                          className="inline-flex items-center text-xs font-semibold text-jade-700 hover:underline"
                        >
                          Chỉnh sửa
                        </Link>

                        {/* Hiện Mở lại khi CLOSED, Đóng tin khi đang nháp/chờ duyệt/đang tuyển */}
                        {job.status === 'CLOSED' ? (
                          <button
                            type="button"
                            disabled={actionId === job.id}
                            onClick={() => handlePublishJob(job.id)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:underline disabled:opacity-50"
                            title="Mở lại tin tuyển dụng"
                          >
                            <Power size={13} /> Mở lại
                          </button>
                        ) : ['PUBLISHED', 'DRAFT', 'PENDING_APPROVAL'].includes(job.status) ? (
                          <button
                            type="button"
                            disabled={actionId === job.id}
                            onClick={() => handleCloseJob(job.id)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 hover:underline disabled:opacity-50"
                            title="Đóng tin tuyển dụng"
                          >
                            <PowerOff size={13} /> Đóng tin
                          </button>
                        ) : null}

                        {/* Nút Xóa tin tuyển dụng */}
                        <button
                          type="button"
                          disabled={actionId === job.id}
                          onClick={() => handleDeleteJob(job.id)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-800 hover:underline disabled:opacity-50"
                          title="Xóa tin tuyển dụng"
                        >
                          <Trash2 size={13} /> Xóa
                        </button>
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
      )}
        </>
      )}
    </div>
  )
}