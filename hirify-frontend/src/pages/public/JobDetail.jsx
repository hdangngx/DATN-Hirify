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
import {
  useEffect,
  useMemo,
  useState,
} from 'react'
import {
  Link,
  useNavigate,
  useParams,
} from 'react-router'
import JobCard from '../../components/JobCard'
import Modal from '../../components/Modal'
import { useAuth } from '../../context/AuthContext'
import applicationApi from '../../services/applicationApi'
import candidateApi from '../../services/candidateApi'
import publicJobService from '../../services/publicJobService'

const SAVED_JOBS_KEY = 'hirify_saved_job_ids'

export default function JobDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [job, setJob] = useState(null)
  const [relatedJobs, setRelatedJobs] =
    useState([])

  const [loading, setLoading] =
    useState(true)
  const [error, setError] = useState('')

  const [saved, setSaved] =
    useState(false)

  const [applyOpen, setApplyOpen] =
    useState(false)

  const [resumes, setResumes] =
    useState([])

  const [resumeId, setResumeId] =
    useState('')

  const [coverLetter, setCoverLetter] =
    useState('')

  const [resumesLoading, setResumesLoading] =
    useState(false)

  const [applying, setApplying] =
    useState(false)

  const [applyError, setApplyError] =
    useState('')

  const [done, setDone] =
    useState(false)

  useEffect(() => {
    loadJob()
    checkSaved()
  }, [id])

  async function loadJob() {
    try {
      setLoading(true)
      setError('')

      const data =
        await publicJobService.getJobById(
          Number(id),
        )

      setJob(data)

      await loadRelatedJobs(data)
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          'Không thể tải thông tin việc làm.',
      )
    } finally {
      setLoading(false)
    }
  }

  async function loadRelatedJobs(
    currentJob,
  ) {
    try {
      const data =
        await publicJobService.getJobs({
          location:
            currentJob.location || '',
          page: 0,
          size: 4,
        })

      const related =
        (data?.content || [])
          .filter(
            (item) =>
              item.id !== currentJob.id,
          )
          .slice(0, 3)

      setRelatedJobs(related)
    } catch {
      setRelatedJobs([])
    }
  }

  function checkSaved() {
    const ids = getSavedJobIds()

    setSaved(
      ids.includes(Number(id)),
    )
  }

  function toggleSaved() {
    const jobId = Number(id)
    const ids = getSavedJobIds()

    const next = ids.includes(jobId)
      ? ids.filter(
          (item) => item !== jobId,
        )
      : [...ids, jobId]

    localStorage.setItem(
      SAVED_JOBS_KEY,
      JSON.stringify(next),
    )

    setSaved(next.includes(jobId))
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
        await navigator.share(
          shareData,
        )
      } else {
        await navigator.clipboard.writeText(
          window.location.href,
        )
      }
    } catch {
      // Người dùng đóng share sheet
    }
  }

  async function openApplyModal() {
    setApplyOpen(true)
    setApplyError('')
    setDone(false)

    if (
      !user ||
      user.role !== 'candidate'
    ) {
      return
    }

    try {
      setResumesLoading(true)

      const data =
        await candidateApi.getResumes()

      const list =
        Array.isArray(data)
          ? data
          : []

      setResumes(list)

      const defaultResume =
        list.find(
          (resume) =>
            resume.isDefault,
        ) || list[0]

      setResumeId(
        defaultResume
          ? String(defaultResume.id)
          : '',
      )
    } catch (err) {
      setApplyError(
        err?.response?.data?.message ||
          'Không thể tải danh sách CV.',
      )
    } finally {
      setResumesLoading(false)
    }
  }

  async function submitApplication() {
    if (
      !job ||
      !resumeId
    ) {
      return
    }

    try {
      setApplying(true)
      setApplyError('')

      await applicationApi.applyJob({
        jobId: job.id,
        resumeId: Number(
          resumeId,
        ),
        coverLetter,
      })

      setDone(true)
    } catch (err) {
      setApplyError(
        err?.response?.data?.message ||
          'Không thể gửi hồ sơ ứng tuyển.',
      )
    } finally {
      setApplying(false)
    }
  }

  const requirementItems =
    useMemo(
      () =>
        toLines(
          job?.requirements,
        ),
      [job?.requirements],
    )

  const benefitItems =
    useMemo(
      () =>
        toLines(
          job?.benefits,
        ),
      [job?.benefits],
    )

  const skills =
    useMemo(() => {
      if (
        !Array.isArray(job?.skills)
      ) {
        return []
      }

      return job.skills
        .map((skill) =>
          typeof skill === 'string'
            ? skill
            : skill?.name,
        )
        .filter(Boolean)
    }, [job?.skills])

  if (loading) {
    return <LoadingState />
  }

  if (error || !job) {
    return (
      <div className="container-page py-16">
        <div className="card mx-auto max-w-2xl p-10 text-center">
          <h1 className="text-2xl font-semibold">
            Không thể mở việc làm
          </h1>

          <p className="mt-3 text-muted">
            {error ||
              'Việc làm không tồn tại.'}
          </p>

          <div className="mt-6 flex justify-center gap-3">
            <Link
              viewTransition
              to="/jobs"
              className="btn-secondary"
            >
              <ArrowLeft size={17} />
              Danh sách việc làm
            </Link>

            <button
              type="button"
              onClick={loadJob}
              className="btn-primary"
            >
              Thử lại
            </button>
          </div>
        </div>
      </div>
    )
  }

  const company =
    typeof job.company ===
    'object'
      ? job.company
      : null

  const companyName =
    getCompanyName(job)

  const companyId =
    company?.id ||
    job.companyId

  return (
    <div className="min-h-screen bg-canvas pb-20">
      <section className="border-b border-[#d8ded4] bg-[#eef1eb]">
        <div className="container-page py-10 sm:py-12">
          <Link
            viewTransition
            to="/jobs"
            className="mb-7 inline-flex items-center gap-2 text-base font-semibold text-muted hover:text-jade-800"
          >
            <ArrowLeft size={17} />
            Quay lại việc làm
          </Link>

          <div className="flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <StatusBadge
                status={job.status}
              />

              <div className="mt-5 flex items-start gap-5">
                {company?.logoUrl ? (
                  <img
                    src={
                      company.logoUrl
                    }
                    alt={companyName}
                    className="h-20 w-20 shrink-0 rounded-2xl border border-[#d4dbcf] bg-white object-cover shadow-sm"
                  />
                ) : (
                  <div className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl border border-[#d4dbcf] bg-white text-3xl font-semibold text-jade-700 shadow-sm">
                    {companyName
                      ?.charAt(0)
                      .toUpperCase() ||
                      'C'}
                  </div>
                )}

                <div className="min-w-0">
                  <h1 className="max-w-4xl text-3xl font-semibold leading-tight tracking-[-0.035em] text-ink sm:text-4xl">
                    {job.title}
                  </h1>

                  {companyId ? (
                    <Link
                      viewTransition
                      to={`/companies/${companyId}`}
                      className="mt-3 inline-flex items-center gap-2 text-lg font-medium text-muted hover:text-jade-800"
                    >
                      <Building2
                        size={19}
                      />
                      {companyName}
                    </Link>
                  ) : (
                    <p className="mt-3 inline-flex items-center gap-2 text-lg font-medium text-muted">
                      <Building2
                        size={19}
                      />
                      {companyName}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={toggleSaved}
                className={
                  saved
                    ? 'btn-primary'
                    : 'btn-secondary'
                }
              >
                <Bookmark
                  size={18}
                  fill={
                    saved
                      ? 'currentColor'
                      : 'none'
                  }
                />

                {saved
                  ? 'Đã lưu'
                  : 'Lưu việc'}
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="btn-secondary"
              >
                <Share2 size={18} />
                Chia sẻ
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="container-page grid gap-8 py-10 lg:grid-cols-[minmax(0,1fr)_360px] xl:gap-10">
        <main>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Info
              icon={WalletCards}
              label="Mức lương"
              value={formatSalary(
                job.minSalary,
                job.maxSalary,
              )}
            />

            <Info
              icon={MapPin}
              label="Địa điểm"
              value={
                job.location ||
                'Chưa cập nhật'
              }
            />

            <Info
              icon={CalendarDays}
              label="Hạn nộp"
              value={
                job.deadline
                  ? formatDate(
                      job.deadline,
                    )
                  : 'Không giới hạn'
              }
            />

            <Info
              icon={Clock3}
              label="Đăng tuyển"
              value={formatPosted(
                job.createdAt,
              )}
            />
          </div>

          <div className="mt-8 space-y-5">
            <Section title="Mô tả công việc">
              <TextContent
                value={
                  job.description
                }
              />
            </Section>

            {requirementItems.length >
              0 && (
              <Section title="Yêu cầu ứng viên">
                <BulletList
                  items={
                    requirementItems
                  }
                />
              </Section>
            )}

            {benefitItems.length >
              0 && (
              <Section title="Quyền lợi">
                <BulletList
                  items={benefitItems}
                />
              </Section>
            )}

            {skills.length > 0 && (
              <Section title="Kỹ năng liên quan">
                <div className="flex flex-wrap gap-2.5">
                  {skills.map(
                    (skill) => (
                      <span
                        key={skill}
                        className="rounded-lg bg-jade-50 px-3.5 py-2 text-base font-medium text-jade-800"
                      >
                        {skill}
                      </span>
                    ),
                  )}
                </div>
              </Section>
            )}
          </div>
        </main>

        <aside>
          <div className="card sticky top-28 p-6">
            <p className="text-base font-semibold text-jade-700">
              Ứng tuyển vị trí này
            </p>

            <p className="mt-2 text-2xl font-semibold tracking-[-0.025em] text-ink">
              Sẵn sàng cho bước tiếp
              theo?
            </p>

            <p className="mt-3 text-base leading-7 text-muted">
              Gửi CV của bạn trực tiếp
              tới nhà tuyển dụng trên
              Hirify.
            </p>

            <button
              type="button"
              onClick={
                openApplyModal
              }
              className="btn-primary mt-6 w-full"
              disabled={
                job.status &&
                job.status !==
                  'PUBLISHED'
              }
            >
              Ứng tuyển ngay
              <ArrowRight size={18} />
            </button>

            {job.status &&
              job.status !==
                'PUBLISHED' && (
                <p className="mt-3 text-sm text-[#9a5548]">
                  Tin tuyển dụng này
                  hiện không nhận hồ sơ.
                </p>
              )}

            <div className="my-6 border-t border-[#e4e8e1]" />

            <Meta
              label="Công ty"
              value={companyName}
            />

            <Meta
              label="Địa điểm"
              value={
                job.location ||
                'Chưa cập nhật'
              }
            />

            <Meta
              label="Hạn nộp"
              value={
                job.deadline
                  ? formatDate(
                      job.deadline,
                    )
                  : 'Không giới hạn'
              }
            />

            {job.category && (
              <Meta
                label="Ngành nghề"
                value={job.category}
              />
            )}

            {job.type && (
              <Meta
                label="Hình thức"
                value={job.type}
              />
            )}

            {job.level && (
              <Meta
                label="Cấp bậc"
                value={job.level}
              />
            )}
          </div>
        </aside>
      </div>

      {relatedJobs.length > 0 && (
        <section className="container-page pt-4">
          <div className="border-t border-[#d8ded4] pt-9">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-2xl font-semibold text-ink">
                  Việc làm tương tự
                </h2>

                <p className="mt-1 text-base text-muted">
                  Một số cơ hội khác
                  bạn có thể quan tâm.
                </p>
              </div>

              <Link
                viewTransition
                to="/jobs"
                className="font-semibold text-jade-700"
              >
                Xem tất cả →
              </Link>
            </div>

            <div className="mt-5 grid gap-5">
              {relatedJobs.map(
                (item) => (
                  <JobCard
                    key={item.id}
                    job={item}
                  />
                ),
              )}
            </div>
          </div>
        </section>
      )}

      <Modal
        open={applyOpen}
        onClose={() => {
          if (applying) return

          setApplyOpen(false)
          setApplyError('')
          setDone(false)
        }}
        title={
          done
            ? 'Ứng tuyển thành công'
            : `Ứng tuyển ${job.title}`
        }
        footer={
          !done &&
          user?.role ===
            'candidate' &&
          resumes.length > 0 ? (
            <>
              <button
                type="button"
                className="btn-secondary"
                disabled={applying}
                onClick={() =>
                  setApplyOpen(false)
                }
              >
                Hủy
              </button>

              <button
                type="button"
                className="btn-primary"
                disabled={
                  applying ||
                  !resumeId
                }
                onClick={
                  submitApplication
                }
              >
                {applying
                  ? 'Đang gửi...'
                  : 'Xác nhận ứng tuyển'}
              </button>
            </>
          ) : null
        }
      >
        {done ? (
          <ApplicationSuccess />
        ) : !user ? (
          <LoginRequired />
        ) : user.role !==
          'candidate' ? (
          <div className="rounded-xl border border-[#e1e5de] bg-[#fafbf9] p-5 text-base leading-7 text-muted">
            Chỉ tài khoản ứng viên
            mới có thể ứng tuyển công
            việc.
          </div>
        ) : resumesLoading ? (
          <div className="py-8 text-center text-muted">
            Đang tải CV của bạn...
          </div>
        ) : resumes.length === 0 ? (
          <div className="text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-xl bg-jade-50 text-jade-700">
              <FileText size={24} />
            </div>

            <h3 className="mt-4 text-xl font-semibold">
              Bạn chưa có CV
            </h3>

            <p className="mt-2 text-muted">
              Thêm CV trước khi gửi
              hồ sơ ứng tuyển.
            </p>

            <Link
              viewTransition
              to="/candidate/cv"
              className="btn-primary mt-5"
              onClick={() =>
                setApplyOpen(false)
              }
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

            <label className="label">
              Chọn CV
            </label>

            <select
              className="input"
              value={resumeId}
              onChange={(event) =>
                setResumeId(
                  event.target.value,
                )
              }
            >
              {resumes.map(
                (resume) => (
                  <option
                    key={resume.id}
                    value={resume.id}
                  >
                    {resume.title}
                    {resume.isDefault
                      ? ' - Mặc định'
                      : ''}
                  </option>
                ),
              )}
            </select>

            <label className="label mt-5">
              Lời nhắn cho nhà tuyển
              dụng
            </label>

            <textarea
              className="input min-h-36 resize-y"
              value={coverLetter}
              onChange={(event) =>
                setCoverLetter(
                  event.target.value,
                )
              }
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

      <h3 className="mt-4 text-xl font-semibold">
        Đăng nhập để ứng tuyển
      </h3>

      <p className="mt-2 text-base text-muted">
        Bạn cần đăng nhập bằng tài
        khoản ứng viên để gửi CV.
      </p>

      <Link
        viewTransition
        to="/login"
        className="btn-primary mt-5"
      >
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

      <h3 className="mt-4 text-xl font-semibold">
        Hồ sơ đã được gửi
      </h3>

      <p className="mt-2 text-base leading-7 text-muted">
        Bạn có thể theo dõi trạng
        thái hồ sơ trong mục Đã ứng
        tuyển.
      </p>

      <Link
        viewTransition
        to="/candidate/applications"
        className="btn-secondary mt-5"
      >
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
          {[1, 2, 3, 4].map(
            (item) => (
              <div
                key={item}
                className="h-28 rounded-xl bg-slate-100"
              />
            ),
          )}
        </div>
      </div>
    </div>
  )
}

function Info({
  icon: Icon,
  label,
  value,
}) {
  return (
    <div className="card p-5">
      <div className="flex items-center gap-2 text-base font-medium text-muted">
        <Icon
          size={19}
          className="text-jade-700"
        />
        {label}
      </div>

      <p className="mt-2 text-lg font-semibold text-ink">
        {value}
      </p>
    </div>
  )
}

function Section({
  title,
  children,
}) {
  return (
    <section className="card p-6 sm:p-8">
      <h2 className="text-2xl font-semibold text-ink">
        {title}
      </h2>

      <div className="mt-5 text-lg leading-8 text-[#5f665c]">
        {children}
      </div>
    </section>
  )
}

function BulletList({ items }) {
  return (
    <ul className="space-y-3.5">
      {items.map(
        (item, index) => (
          <li
            key={`${item}-${index}`}
            className="flex gap-3"
          >
            <Check
              size={20}
              className="mt-1 shrink-0 text-jade-700"
            />

            <span>{item}</span>
          </li>
        ),
      )}
    </ul>
  )
}

function TextContent({ value }) {
  const paragraphs = String(
    value || '',
  )
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean)

  if (paragraphs.length === 0) {
    return (
      <p>Chưa có mô tả chi tiết.</p>
    )
  }

  return (
    <div className="space-y-4">
      {paragraphs.map(
        (paragraph, index) => (
          <p
            key={`${paragraph}-${index}`}
          >
            {paragraph}
          </p>
        ),
      )}
    </div>
  )
}

function Meta({
  label,
  value,
}) {
  return (
    <div className="flex justify-between gap-4 border-b border-[#e4e8e1] py-3.5 text-base last:border-0">
      <span className="text-muted">
        {label}
      </span>

      <strong className="text-right font-semibold text-ink">
        {value}
      </strong>
    </div>
  )
}

function StatusBadge({ status }) {
  const config = {
    PUBLISHED: {
      label: 'Đang tuyển',
      className:
        'bg-emerald-50 text-emerald-700',
    },

    DRAFT: {
      label: 'Nháp',
      className:
        'bg-amber-50 text-amber-700',
    },

    CLOSED: {
      label: 'Đã đóng',
      className:
        'bg-slate-100 text-slate-600',
    },
  }

  const current =
    config[status] ||
    config.PUBLISHED

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-base font-semibold ${current.className}`}
    >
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
    .map((item) =>
      item
        .replace(/^[-–]\s*/, '')
        .trim(),
    )
    .filter(Boolean)
}

function getCompanyName(job) {
  if (
    typeof job?.company ===
    'object'
  ) {
    return (
      job.company?.name ||
      'Chưa cập nhật công ty'
    )
  }

  return (
    job?.company ||
    'Chưa cập nhật công ty'
  )
}

function formatSalary(
  minSalary,
  maxSalary,
) {
  const format = (value) =>
    Number(value).toLocaleString(
      'vi-VN',
    )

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

  const date = new Date(
    `${value}T00:00:00`,
  )

  if (
    Number.isNaN(date.getTime())
  ) {
    return value
  }

  return date.toLocaleDateString(
    'vi-VN',
  )
}

function formatPosted(value) {
  if (!value) {
    return 'Mới đăng'
  }

  const date = new Date(value)

  if (
    Number.isNaN(date.getTime())
  ) {
    return 'Mới đăng'
  }

  const days = Math.floor(
    (Date.now() -
      date.getTime()) /
      86400000,
  )

  if (days <= 0) {
    return 'Hôm nay'
  }

  if (days === 1) {
    return '1 ngày trước'
  }

  if (days < 30) {
    return `${days} ngày trước`
  }

  return date.toLocaleDateString(
    'vi-VN',
  )
}

function getSavedJobIds() {
  try {
    const value =
      JSON.parse(
        localStorage.getItem(
          SAVED_JOBS_KEY,
        ) || '[]',
      )

    return Array.isArray(value)
      ? value
      : []
  } catch {
    return []
  }
}