import { ArrowLeft, Building2, Send, Loader2 } from 'lucide-react'
import { useEffect, useState, useRef } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import PageHeader from '../../components/PageHeader'
import { useCompany } from '../../context/CompanyContext'
import jobService from '../../services/jobService'
import CompanyApprovalGuard from '../../components/CompanyApprovalGuard'

const categoryOptions = [
  { value: 'INFORMATION_TECHNOLOGY', label: 'Công nghệ thông tin' },
  { value: 'BUSINESS', label: 'Kinh doanh' },
  { value: 'MARKETING', label: 'Marketing' },
  { value: 'FINANCE', label: 'Tài chính' },
  { value: 'DESIGN', label: 'Thiết kế' },
  { value: 'HUMAN_RESOURCES', label: 'Nhân sự' },
  { value: 'OTHER', label: 'Khác' },
]

const jobTypeOptions = [
  { value: 'FULL_TIME', label: 'Toàn thời gian' },
  { value: 'PART_TIME', label: 'Bán thời gian' },
  { value: 'INTERNSHIP', label: 'Thực tập' },
  { value: 'REMOTE', label: 'Làm từ xa' },
]

const emptyForm = {
  title: '',
  location: '',
  category: '',
  jobType: '',
  minSalary: '',
  maxSalary: '',
  deadline: '',
  description: '',
  requirements: '',
  benefits: '',
  level: '',
}

function getErrorMessage(error) {
  return error?.response?.data?.message || error?.message || 'Đã xảy ra lỗi. Vui lòng thử lại.'
}

function getMinDeadlineDate() {
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const y = tomorrow.getFullYear()
  const m = String(tomorrow.getMonth() + 1).padStart(2, '0')
  const d = String(tomorrow.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export default function RecruiterJobForm() {
  const { company: selectedCompany, isApproved, reload, loading: companyLoading } = useCompany()
  const { id } = useParams()

  if (companyLoading) {
    return (
      <div className="workspace-page max-w-4xl p-8">
        <div className="card p-8 text-center text-muted flex items-center justify-center gap-3">
          <Loader2 className="w-5 h-5 animate-spin text-emerald-600" />
          <span>Đang tải thông tin doanh nghiệp...</span>
        </div>
      </div>
    )
  }

  return (
    <CompanyJobForm
      key={`${selectedCompany?.companyId || 'no-comp'}:${id || 'new'}`}
      selectedCompany={selectedCompany}
      isApproved={isApproved}
      reload={reload}
      id={id}
    />
  )
}

function CompanyJobForm({ selectedCompany, isApproved, reload, id }) {
  const navigate = useNavigate()
  const editing = Boolean(id)
  const company = selectedCompany
  const [loadError, setLoadError] = useState('')

  const [form, setForm] = useState(emptyForm)
  const [loading, setLoading] = useState(editing)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Khóa đồng bộ chống double-submit và spam request (Mục 5.2)
  const isSubmittingRef = useRef(false)

  useEffect(() => {
    loadData()
  }, [id, selectedCompany?.companyId, isApproved])

  async function loadData() {
    try {
      setLoading(true)
      setError('')
      if (!isApproved || !selectedCompany) {
        setLoading(false)
        return
      }

      if (editing) {
        const job = await jobService.getCompanyJob(selectedCompany.companyId, Number(id))
        const jobCompanyId = job?.company?.id || job?.companyId
        if (jobCompanyId && jobCompanyId !== selectedCompany.companyId) {
          setLoadError('Tin tuyển dụng này không thuộc công ty đang được chọn.')
          return
        }
        setForm({
          title: job.title || '',
          location: job.location || '',
          category: job.category || '',
          jobType: job.jobType || '',
          minSalary: job.minSalary ?? '',
          maxSalary: job.maxSalary ?? '',
          deadline: job.deadline || '',
          description: job.description || '',
          requirements: job.requirements || '',
          benefits: job.benefits || '',
          level: job.level || '',
        })
      }
    } catch (err) {
      setLoadError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  function handleChange(event) {
    const { name, value } = event.target
    setForm((current) => ({
      ...current,
      [name]: value,
    }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!company) return

    // Chặn tức thì mọi cú nhấp đúp submit liên tiếp (Mục 5.2)
    if (isSubmittingRef.current || saving) return
    isSubmittingRef.current = true

    if (form.deadline) {
      const selectedDeadline = new Date(`${form.deadline}T00:00:00`)
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      if (selectedDeadline <= today) {
        setError('Hạn nộp hồ sơ không được trước ngày hôm nay (phải sau ngày hôm nay).')
        isSubmittingRef.current = false
        return
      }
    }

    const minSal = form.minSalary === '' ? null : Number(form.minSalary)
    const maxSal = form.maxSalary === '' ? null : Number(form.maxSalary)

    if (minSal !== null && minSal < 0) {
      setError('Lương tối thiểu không được là số âm.')
      isSubmittingRef.current = false
      return
    }
    if (maxSal !== null && maxSal < 0) {
      setError('Lương tối đa không được là số âm.')
      isSubmittingRef.current = false
      return
    }
    if (minSal !== null && maxSal !== null && minSal > maxSal) {
      setError('Lương tối thiểu luôn luôn phải nhỏ hơn hoặc bằng lương tối đa.')
      isSubmittingRef.current = false
      return
    }

    try {
      setSaving(true)
      setError('')
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        requirements: form.requirements.trim() || null,
        benefits: form.benefits.trim() || null,
        level: form.level.trim() || null,
        location: form.location.trim(),
        category: form.category,
        jobType: form.jobType,
        minSalary: minSal,
        maxSalary: maxSal,
        deadline: form.deadline || null,
      }

      if (editing) {
        await jobService.updateJob(company.companyId, Number(id), payload)
      } else {
        await jobService.createJob(company.companyId, payload)
      }

      navigate('/recruiter/jobs', { viewTransition: true })
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      isSubmittingRef.current = false
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="card p-8 text-muted">Đang tải dữ liệu...</div>
  }

  if (loadError) return <div role="alert" className="card p-8">{loadError}</div>

  if (!isApproved || !company) {
    return (
      <div className="workspace-page max-w-4xl space-y-6">
        <Link
          viewTransition
          to="/recruiter/jobs"
          className="mb-5 inline-flex items-center gap-2 font-semibold text-slate-500 hover:text-jade-800"
        >
          <ArrowLeft size={17} /> Quay lại danh sách
        </Link>
        <PageHeader
          eyebrow="Tin tuyển dụng"
          title={editing ? 'Chỉnh sửa tin tuyển dụng' : 'Đăng tin tuyển dụng mới'}
          description="Soạn thảo thông tin tuyển dụng để tìm kiếm ứng viên phù hợp."
        />
        <CompanyApprovalGuard
          company={selectedCompany}
          reload={reload}
          featureName="Đăng bài tuyển dụng"
        />
      </div>
    )
  }

  return (
    <div className="workspace-page">
      <Link
        viewTransition
        to="/recruiter/jobs"
        className="mb-5 inline-flex items-center gap-2 font-semibold text-slate-500 hover:text-jade-800"
      >
        <ArrowLeft size={17} /> Quay lại danh sách
      </Link>
      <PageHeader
        eyebrow="Tin tuyển dụng"
        title={editing ? 'Chỉnh sửa tin tuyển dụng' : 'Đăng tin tuyển dụng mới'}
        description={`Tin tuyển dụng này thuộc ${company.name}.`}
      />

      {error && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-red-700">
          {error}
        </div>
      )}

      <div className="mb-6 flex items-center gap-3 rounded-xl border border-jade-200 bg-jade-50 px-5 py-4">
        <div className="grid h-10 w-10 place-items-center rounded-lg bg-white font-semibold text-jade-800">
          {company.name?.charAt(0)?.toUpperCase() || 'C'}
        </div>
        <div>
          <p className="font-semibold">{company.name}</p>
          <p className="text-sm text-muted">
            {company.role === 'MAIN_HR' ? 'Main HR' : 'HR'}
          </p>
        </div>
      </div>

      <form className="space-y-6" onSubmit={handleSubmit}>
        <section className="card p-6">
          <h2 className="text-xl font-semibold">Thông tin cơ bản</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field
                label="Tên vị trí"
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="Ví dụ: Java Backend Developer"
                disabled={saving}
                required
              />
            </div>

            <Field
              label="Địa điểm"
              name="location"
              value={form.location}
              onChange={handleChange}
              placeholder="Ví dụ: Hà Nội"
              disabled={saving}
              required
            />

            <Field
              label="Hạn nộp"
              type="date"
              name="deadline"
              value={form.deadline}
              onChange={handleChange}
              disabled={saving}
              min={getMinDeadlineDate()}
            />

            <SelectField
              label="Ngành nghề"
              name="category"
              value={form.category}
              onChange={handleChange}
              options={categoryOptions}
              placeholder="Chọn ngành nghề"
              disabled={saving}
              required
            />

            <SelectField
              label="Hình thức làm việc"
              name="jobType"
              value={form.jobType}
              onChange={handleChange}
              options={jobTypeOptions}
              placeholder="Chọn hình thức"
              disabled={saving}
              required
            />

            <Field
              label="Lương tối thiểu (VNĐ)"
              type="number"
              name="minSalary"
              value={form.minSalary}
              onChange={handleChange}
              placeholder="15000000"
              disabled={saving}
              min="0"
              error={
                form.minSalary !== '' &&
                form.maxSalary !== '' &&
                Number(form.minSalary) > Number(form.maxSalary)
                  ? 'Lương tối thiểu không được lớn hơn lương tối đa'
                  : null
              }
            />

            <Field
              label="Lương tối đa (VNĐ)"
              type="number"
              name="maxSalary"
              value={form.maxSalary}
              onChange={handleChange}
              placeholder="30000000"
              disabled={saving}
              min="0"
            />

            {form.minSalary !== '' &&
              form.maxSalary !== '' &&
              Number(form.minSalary) > Number(form.maxSalary) && (
                <div className="sm:col-span-2 -mt-2 p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-xs font-semibold flex items-center gap-2">
                  <span>⚠️ Lương tối thiểu ({Number(form.minSalary).toLocaleString('vi-VN')} đ) luôn luôn phải nhỏ hơn hoặc bằng lương tối đa ({Number(form.maxSalary).toLocaleString('vi-VN')} đ).</span>
                </div>
            )}
          </div>
        </section>

        <section className="card p-6">
          <h2 className="text-xl font-semibold">Nội dung tuyển dụng</h2>
          <div className="mt-5 grid gap-5">
            <Area
              label="Mô tả công việc"
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Mô tả nhiệm vụ và công việc chính..."
              disabled={saving}
              required
            />

            <Area
              label="Yêu cầu ứng viên"
              name="requirements"
              value={form.requirements}
              onChange={handleChange}
              disabled={saving}
              placeholder="Kinh nghiệm, kiến thức và yêu cầu đối với ứng viên..."
            />

            <Area
              label="Quyền lợi"
              name="benefits"
              value={form.benefits}
              onChange={handleChange}
              disabled={saving}
              placeholder="Bảo hiểm, thưởng, phúc lợi hấp dẫn..."
            />
          </div>
        </section>

        <div className="flex justify-end gap-3">
          <Link
            viewTransition
            to="/recruiter/jobs"
            className={`btn-secondary ${saving ? 'pointer-events-none opacity-50' : ''}`}
          >
            Hủy
          </Link>
          <button
            type="submit"
            className="btn-primary flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={saving}
          >
            {saving ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                <span>Đang kiểm duyệt & lưu...</span>
              </>
            ) : (
              <>
                <Send size={17} />
                <span>{editing ? 'Lưu thay đổi' : 'Đăng tin'}</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}

function Field({ label, name, value, onChange, placeholder, type = 'text', required = false, min, disabled = false, error }) {
  return (
    <div>
      <label className="label">
        {label}
        {required && <span className="text-red-500 font-bold ml-1">*</span>}
      </label>
      <input
        className={`input disabled:bg-slate-50 ${error ? 'border-red-500 focus:ring-red-500' : ''}`}
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        min={min}
        disabled={disabled}
      />
      {error && <p className="text-xs text-red-500 mt-1 font-medium">{error}</p>}
    </div>
  )
}

function SelectField({ label, name, value, onChange, options, placeholder, required = false, disabled = false }) {
  return (
    <div>
      <label className="label">
        {label}
        {required && <span className="text-red-500 font-bold ml-1">*</span>}
      </label>
      <select className="input disabled:bg-slate-50" name={name} value={value} onChange={onChange} required={required} disabled={disabled}>
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  )
}

function Area({ label, name, value, onChange, placeholder, required = false, disabled = false }) {
  return (
    <div>
      <label className="label">
        {label}
        {required && <span className="text-red-500 font-bold ml-1">*</span>}
      </label>
      <textarea
        className="input min-h-36 resize-y disabled:bg-slate-50"
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
      />
    </div>
  )
}