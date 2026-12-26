import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  FileText,
  MapPin,
  Share2,
  WalletCards,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import JobCard from '../../components/JobCard'
import Modal from '../../components/Modal'
import { useAuth } from '../../context/AuthContext'
import applicationApi from '../../services/applicationApi'
import candidateService from '../../services/candidateService'
import publicJobService from '../../services/publicJobService'
import savedJobsApi from '../../services/savedJobsApi'
import { jobCategories, jobLabel, jobTypes } from './jobLabels'

export default function JobDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [job, setJob] = useState(null)
  const [relatedJobs, setRelatedJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  // Application Modal state
  const [applyOpen, setApplyOpen] = useState(false)
  const [resumes, setResumes] = useState([])
  const [resumeId, setResumeId] = useState('')
  const [coverLetter, setCoverLetter] = useState('')
  const [resumesLoading, setResumesLoading] = useState(false)
  const [applying, setApplying] = useState(false)
  const [applyError, setApplyError] = useState('')
  const [done, setDone] = useState(false)

  useEffect(() => {
    loadJob()
    checkSaved()
  }, [id, user?.role])

  async function loadJob() {
    try {
      setLoading(true)
      setError('')
      const data = await publicJobService.getJobById(Number(id))
      setJob(data)
      await loadRelatedJobs(data)
    } catch (err) {
      setError(
        err?.response?.data?.message || 'Không thể tải thông tin việc làm.'
      )
    } finally {
      setLoading(false)
    }
  }

  async function loadRelatedJobs(currentJob) {
    try {
      const data = await publicJobService.getJobs({
        location: currentJob.location || '',
        page: 0,
        size: 4,
      })
      const related = (data?.content || [])
        .filter((item) => item.id !== currentJob.id)
        .slice(0, 3)
      setRelatedJobs(related)
    } catch {
      setRelatedJobs([])
    }
  }

  async function checkSaved() {
    setSaved(false)
    if (user?.role !== 'candidate') return
    try {
      const ids = await savedJobsApi.getIds()
      setSaved(ids.includes(Number(id)))
    } catch {
      setSaveError('Không thể kiểm tra trạng thái lưu việc làm.')
    }
  }

  async function toggleSaved() {
    if (user?.role !== 'candidate') {
      if (user) setSaveError('Chỉ tài khoản ứng viên mới có thể lưu việc làm.')
      else navigate('/login')
      return
    }
    if (saving) return
    setSaving(true)
    setSaveError('')
    try {
      if (saved) await savedJobsApi.unsave(Number(id))
      else await savedJobsApi.save(Number(id))
      setSaved(!saved)
    } catch (err) {
      setSaveError(err?.response?.data?.message || 'Không thể thay đổi việc làm đã lưu.')
    } finally {
      setSaving(false)
    }
  }

  async function handleShare() {
    const shareData = {
      title: job?.title || 'Hirify',
      text: job
        ? `${job.title} tại ${getCompanyName(job)}`
        : 'Việc làm trên Hirify',
      url: window.location.href,
    }
    try {
      if (navigator.share) {
        await navigator.share(shareData)
      } else {
        await navigator.clipboard.writeText(window.location.href)
      }
    } catch {
      // Bỏ qua khi người dùng đóng dialog share
    }
  }

  async function openApplyModal() {
    setApplyOpen(true)
    setApplyError('')
    setDone(false)

    if (!user || user.role !== 'candidate') {
      return
    }

    try {
      setResumesLoading(true)
      const data = await candidateService.getMyResumes()
      const list = Array.isArray(data) ? data : data?.data || []
      setResumes(list)
      const defaultResume = list.find((resume) => resume.isDefault) || list[0]
      setResumeId(defaultResume ? String(defaultResume.id) : '')
    } catch (err) {
      setApplyError(
        err?.response?.data?.message || 'Không thể tải danh sách CV của bạn.'
      )
    } finally {
      setResumesLoading(false)
    }
  }

  async function submitApplication() {
    if (!job || !resumeId) {
      return
    }
    try {
      setApplying(true)
      setApplyError('')
      await applicationApi.applyJob({
        jobId: job.id,
        resumeId: Number(resumeId),
        coverLetter,
      })
      setDone(true)
    } catch (err) {
      setApplyError(
        err?.response?.data?.message || 'Không thể gửi hồ sơ ứng tuyển.'
      )
    } finally {
      setApplying(false)
    }
  }

  const requirementItems = useMemo(
    () => toLines(job?.requirements),
    [job?.requirements]
  )

  const benefitItems = useMemo(
    () => toLines(job?.benefits),
    [job?.benefits]
  )

  const skills = useMemo(() => {
    if (!Array.isArray(job?.skills)) {
      return []
    }
    return job.skills
      .map((skill) => (typeof skill === 'string' ? skill : skill?.name))
      .filter(Boolean)
  }, [job?.skills])

  if (loading) {
    return <LoadingState />
  }

  if (error || !job) {
    return (
      <div className="container-page py-16">
        <div className="card mx-auto max-w-2xl p-10 text-center">
          <h1 className="text-2xl font-semibold">Không thể mở việc làm</h1>
          <p className="mt-3 text-muted">{error || 'Việc làm không tồn tại.'}</p>
          <div className="mt-6 flex justify-center gap-3">
            <Link viewTransition to="/jobs" className="btn-secondary">
              <ArrowLeft size={17} />
              Danh sách việc làm
            </Link>
            <button type="button" onClick={loadJob} className="btn-primary">
              Thử lại
            </button>
          </div>
        </div>
      </div>
    )
  }

  const company = typeof job.company === 'object' ? job.company : null
  const companyName = getCompanyName(job)
  const companyId = company?.id || job.companyId
  const applicationsClosed = Boolean(job.status && job.status !== 'PUBLISHED')

  function renderApplyButton(className) {
    return (
      <button
        type="button"
        onClick={openApplyModal}
        className={`btn-primary w-full ${className}`}
        disabled={applicationsClosed}
      >
        Ứng tuyển ngay
        <ArrowRight size={18} aria-hidden="true" />
      </button>
    )
  }

  return (
    <div className="job-market market-detail min-h-screen pb-6 lg:pb-20">
      <section className="market-detail-banner">
        <div className="container-page market-detail-heading" data-enter>
          <Link
            viewTransition
            to="/jobs"
            className="market-back"
          >
            <ArrowLeft size={17} />
            Quay lại việc làm
          </Link>
          <div className="flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <StatusBadge status={job.status} />
              <div className="mt-5 flex items-start gap-5">
                {company?.logoUrl ? (
                  <img
                    src={company.logoUrl}
                    alt={companyName}
                    className="market-detail-logo object-cover"
                  />
                ) : (
                  <div className="market-detail-logo">
                    {companyName?.charAt(0).toUpperCase() || 'C'}
                  </div>
                )}
                <div className="min-w-0">
                  <h1 className="market-detail-title">
                    {job.title}
                  </h1>
                  {companyId ? (
                    <Link
                      viewTransition
                      to={`/companies/${companyId}`}
                      className="market-detail-company hover:underline"
                    >
                      <Building2 size={19} />
                      {companyName}
                    </Link>
                  ) : (
                    <p className="market-detail-company">
                      <Building2 size={19} />
                      {companyName}
                    </p>
                  )}
                </div>
              </div>
            </div>
            <div className="market-detail-actions">
              <button
                type="button"
                onClick={toggleSaved}
                disabled={saving}
                aria-pressed={saved}
                className={saved ? 'btn-primary' : 'btn-secondary'}
              >
                <Bookmark size={18} fill={saved ? 'currentColor' : 'none'} />
                {saving ? 'Đang lưu...' : saved ? 'Đã lưu' : 'Lưu việc'}
              </button>
              {saveError && <p role="alert" className="text-sm text-rose-700">{saveError}</p>}
              <button type="button" onClick={handleShare} className="btn-secondary">
                <Share2 size={18} />
                Chia sẻ
              </button>
            </div>
          </div>
          {applicationsClosed && (
            <p className="market-mobile-closed lg:hidden">Tin tuyển dụng này hiện không nhận hồ sơ.</p>
          )}
        </div>
      </section>

      <div className="container-page market-detail-layout">
        <section aria-label="Thông tin việc làm" className="min-w-0">
          <div className="market-detail-facts">
            <Info
              icon={WalletCards}
              label="Mức lương"
              value={formatSalary(job.minSalary, job.maxSalary)}
            />
            <Info
              icon={MapPin}
              label="Địa điểm"
              value={job.location || 'Chưa cập nhật'}
            />
            <Info
              icon={CalendarDays}
              label="Hạn nộp"
              value={job.deadline ? formatDate(job.deadline) : 'Không giới hạn'}
            />
            <Info
              icon={Clock3}
              label="Đăng tuyển"
              value={formatPosted(job.createdAt)}
            />
          </div>

          <nav className="hx-detail-nav" aria-label="Nội dung việc làm"><a href="#job-description">Mô tả</a>{requirementItems.length > 0 && <a href="#job-requirements">Yêu cầu</a>}{benefitItems.length > 0 && <a href="#job-benefits">Quyền lợi</a>}{skills.length > 0 && <a href="#job-skills">Kỹ năng</a>}</nav>
          <div>
            <Section id="job-description" title="Mô tả công việc">
              <TextContent value={job.description} />
            </Section>

            {requirementItems.length > 0 && (
              <Section id="job-requirements" title="Yêu cầu ứng viên">
                <BulletList items={requirementItems} />
              </Section>
            )}

            {benefitItems.length > 0 && (
              <Section id="job-benefits" title="Quyền lợi">
                <BulletList items={benefitItems} />
              </Section>
            )}

            {skills.length > 0 && (
              <Section id="job-skills" title="Kỹ năng liên quan">
                <div className="flex flex-wrap gap-2.5">
                  {skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-lg bg-jade-50 px-3.5 py-2 text-base font-medium text-jade-800"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </Section>
            )}
          </div>
        </section>

        <aside aria-label="Ứng tuyển và thông tin bổ sung">
          <div className="card market-apply-card">
            <div className="market-apply-intro">
              <h2>Ứng tuyển vị trí này</h2>
              <p>Gửi CV trực tiếp tới nhà tuyển dụng trên Hirify.</p>
              <div className="hidden lg:block">
                {renderApplyButton('mt-5')}
                {applicationsClosed && (
                  <p className="market-apply-closed">Tin tuyển dụng này hiện không nhận hồ sơ.</p>
                )}
              </div>
            </div>
            <div className="market-apply-facts">
              <Meta label="Công ty" value={companyName} />
              <Meta label="Địa điểm" value={job.location || 'Chưa cập nhật'} />
              <Meta
                label="Hạn nộp"
                value={job.deadline ? formatDate(job.deadline) : 'Không giới hạn'}
              />
              {job.category && <Meta label="Ngành nghề" value={jobLabel(jobCategories, job.category)} />}
              {job.jobType && <Meta label="Hình thức" value={jobLabel(jobTypes, job.jobType)} />}
              {job.level && <Meta label="Cấp bậc" value={job.level} />}
            </div>
            <p className="hx-apply-note"><FileText size={16} aria-hidden="true" />Chọn CV và thêm lời nhắn trước khi gửi hồ sơ.</p>
          </div>
        </aside>
      </div>

      {relatedJobs.length > 0 && (
        <section className="container-page pt-4">
          <div className="border-t border-[#d8ded4] pt-9">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-2xl font-semibold text-ink">Việc làm tương tự</h2>
                <p className="mt-1 text-base text-muted">Một số cơ hội khác bạn có thể quan tâm.</p>
              </div>
              <Link viewTransition to="/jobs" className="market-inline-link">
                Xem tất cả →
              </Link>
            </div>
            <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
              {relatedJobs.map((item) => (
                <JobCard presentation="editorial" key={item.id} job={item} />
              ))}
            </div>
          </div>
        </section>
      )}

      {!applicationsClosed && (
        <div className="market-mobile-apply lg:hidden">
          <div className="container-page">
            <span className="hx-mobile-salary">{formatSalary(job.minSalary, job.maxSalary)}</span>
            {renderApplyButton('')}
          </div>
        </div>
      )}

      {/* Modal Ứng tuyển */}
      <Modal
        animated
        open={applyOpen}
        onClose={() => {
          if (applying) return
          setApplyOpen(false)
          setApplyError('')
          setDone(false)
        }}
        title={done ? 'Ứng tuyển thành công' : `Ứng tuyển ${job.title}`}
        footer={
          !done && user?.role === 'candidate' && resumes.length > 0 ? (
            <>
              <button
                type="button"
                className="btn-secondary"
                disabled={applying}
                onClick={() => setApplyOpen(false)}
              >
                Hủy
              </button>
              <button
                type="button"
                className="btn-primary"
                disabled={applying || !resumeId}
                onClick={submitApplication}
              >
                {applying ? 'Đang gửi...' : 'Xác nhận ứng tuyển'}
              </button>
            </>
          ) : null
        }
      >
        {done ? (
          <ApplicationSuccess />
        ) : !user ? (
          <LoginRequired />
        ) : user.role !== 'candidate' ? (
          <div className="rounded-xl border border-[#e1e5de] bg-[#fafbf9] p-5 text-base leading-7 text-muted">
            Chỉ tài khoản ứng viên mới có thể ứng tuyển công việc.
          </div>
        ) : resumesLoading ? (
          <div className="py-8 text-center text-muted">Đang tải CV của bạn...</div>
        ) : resumes.length === 0 ? (
          <div className="text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-xl bg-jade-50 text-jade-700">
              <FileText size={24} />
            </div>
            <h3 className="mt-4 text-xl font-semibold">Bạn chưa có CV</h3>
            <p className="mt-2 text-muted">Thêm CV trước khi gửi hồ sơ ứng tuyển.</p>
            <Link
              viewTransition
              to="/candidate/cv"
              className="btn-primary mt-5"
              onClick={() => setApplyOpen(false)}
            >
              Quản lý CV
            </Link>
          </div>
        ) : (
          <div>
            {applyError && (
              <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {applyError}
              </div>
            )}
            <label className="label" htmlFor="public-apply-resume">Chọn CV</label>
            <select
              id="public-apply-resume"
              className="input"
              value={resumeId}
              onChange={(event) => setResumeId(event.target.value)}
            >
              {resumes.map((resume) => (
                <option key={resume.id} value={resume.id}>
                  {resume.title}
                  {resume.isDefault ? ' - Mặc định' : ''}
                </option>
              ))}
            </select>
            <label className="label mt-5" htmlFor="public-apply-note">Lời nhắn cho nhà tuyển dụng</label>
            <textarea
              id="public-apply-note"
              className="input min-h-36 resize-y"
              value={coverLetter}
              onChange={(event) => setCoverLetter(event.target.value)}
              placeholder="Giới thiệu ngắn gọn về kinh nghiệm và lý do bạn phù hợp với vị trí..."
            />
          </div>
        )}
      </Modal>
    </div>
  )
}

function LoginRequired() {
  return (
    <div className="text-center">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-xl bg-jade-50 text-jade-700">
        <FileText size={24} />
      </div>
      <h3 className="mt-4 text-xl font-semibold">Đăng nhập để ứng tuyển</h3>
      <p className="mt-2 text-base text-muted">Bạn cần đăng nhập bằng tài khoản ứng viên để gửi CV.</p>
      <Link viewTransition to="/login" className="btn-primary mt-5">
        Đăng nhập
      </Link>
    </div>
  )
}

function ApplicationSuccess() {
  return (
    <div className="py-5 text-center">
      <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-jade-100 text-jade-800">
        <CheckCircle2 size={29} />
      </div>
      <h3 className="mt-4 text-xl font-semibold">Hồ sơ đã được gửi</h3>
      <p className="mt-2 text-base leading-7 text-muted">
        Bạn có thể theo dõi trạng thái hồ sơ trong mục Đã ứng tuyển.
      </p>
      <Link viewTransition to="/candidate/applications" className="btn-secondary mt-5">
        Xem hồ sơ đã ứng tuyển
      </Link>
    </div>
  )
}

function LoadingState() {
  return (
    <div className="container-page py-12">
      <div className="animate-pulse">
        <div className="h-8 w-32 rounded bg-slate-100" />
        <div className="mt-8 flex gap-5">
          <div className="h-20 w-20 rounded-2xl bg-slate-100" />
          <div className="flex-1">
            <div className="h-9 max-w-2xl rounded bg-slate-100" />
            <div className="mt-4 h-5 w-48 rounded bg-slate-100" />
          </div>
        </div>
        <div className="mt-10 grid gap-5 lg:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="h-28 rounded-xl bg-slate-100" />
          ))}
        </div>
      </div>
    </div>
  )
}

function Info({ icon: Icon, label, value }) {
  return (
    <div className="market-detail-fact">
      <div><Icon size={16} aria-hidden="true" />{label}</div>
      <p>{value}</p>
    </div>
  )
}

function Section({ id, title, children }) {
  return (
    <section id={id} className="card market-detail-section">
      <h2 className="market-detail-section-title">{title}</h2>
      <div className="market-detail-section-body">{children}</div>
    </section>
  )
}

function BulletList({ items }) {
  return (
    <ul className="space-y-3.5">
      {items.map((item, index) => (
        <li key={`${item}-${index}`} className="flex gap-3">
          <Check size={20} className="mt-1 shrink-0 text-jade-700" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  )
}

function TextContent({ value }) {
  const paragraphs = String(value || '')
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean)
  if (paragraphs.length === 0) {
    return <p>Chưa có mô tả chi tiết.</p>
  }
  return (
    <div className="space-y-4">
      {paragraphs.map((paragraph, index) => (
        <p key={`${paragraph}-${index}`}>{paragraph}</p>
      ))}
    </div>
  )
}

function Meta({ label, value }) {
  return (
    <div className="market-detail-meta">
      <span className="text-muted">{label}</span>
      <strong className="font-semibold text-ink">{value}</strong>
    </div>
  )
}

function StatusBadge({ status }) {
  const config = {
    PUBLISHED: {
      label: 'Đang tuyển',
      className: 'bg-jade-100 text-jade-900',
    },
    DRAFT: {
      label: 'Nháp',
      className: 'bg-amber-50 text-amber-700',
    },
    CLOSED: {
      label: 'Đã đóng',
      className: 'bg-slate-100 text-slate-600',
    },
  }
  const current = config[status] || config.PUBLISHED
  return (
    <span className={`market-job-status inline-flex items-center gap-2 rounded-lg px-3 py-2 font-semibold ${current.className}`}>
      <span className="h-2.5 w-2.5 rounded-full bg-current" />
      {current.label}
    </span>
  )
}

function toLines(value) {
  if (!value) return []
  if (Array.isArray(value)) {
    return value.filter(Boolean)
  }
  return String(value)
    .split(/\r?\n|•/)
    .map((item) => item.replace(/^[-–]\s*/, '').trim())
    .filter(Boolean)
}

function getCompanyName(job) {
  if (typeof job?.company === 'object') {
    return job.company?.name || 'Chưa cập nhật công ty'
  }
  return job?.company || 'Chưa cập nhật công ty'
}

function formatSalary(minSalary, maxSalary) {
  const format = (value) => Number(value).toLocaleString('vi-VN')
  if (minSalary && maxSalary) {
    return `${format(minSalary)} - ${format(maxSalary)} đ`
  }
  if (minSalary) {
    return `Từ ${format(minSalary)} đ`
  }
  if (maxSalary) {
    return `Đến ${format(maxSalary)} đ`
  }
  return 'Thỏa thuận'
}

function formatDate(value) {
  if (!value) return ''
  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) {
    return value
  }
  return date.toLocaleDateString('vi-VN')
}

function formatPosted(value) {
  if (!value) return 'Mới đăng'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Mới đăng'
  const days = Math.floor((Date.now() - date.getTime()) / 86400000)
  if (days <= 0) return 'Hôm nay'
  if (days === 1) return '1 ngày trước'
  if (days < 30) return `${days} ngày trước`
  return date.toLocaleDateString('vi-VN')
}

