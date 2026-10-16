import {
  ArrowLeft,
  Building2,
  Send,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  Link,
  useNavigate,
  useParams,
} from 'react-router'
import PageHeader from '../../components/PageHeader'
import companyService from '../../services/companyService'
import jobService from '../../services/jobService'

const categoryOptions = [
  {
    value: 'INFORMATION_TECHNOLOGY',
    label: 'Công nghệ thông tin',
  },
  {
    value: 'BUSINESS',
    label: 'Kinh doanh',
  },
  {
    value: 'MARKETING',
    label: 'Marketing',
  },
  {
    value: 'FINANCE',
    label: 'Tài chính',
  },
  {
    value: 'DESIGN',
    label: 'Thiết kế',
  },
  {
    value: 'HUMAN_RESOURCES',
    label: 'Nhân sự',
  },
  {
    value: 'OTHER',
    label: 'Khác',
  },
]

const jobTypeOptions = [
  {
    value: 'FULL_TIME',
    label: 'Toàn thời gian',
  },
  {
    value: 'PART_TIME',
    label: 'Bán thời gian',
  },
  {
    value: 'INTERNSHIP',
    label: 'Thực tập',
  },
  {
    value: 'REMOTE',
    label: 'Làm từ xa',
  },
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
}

function getErrorMessage(error) {
  return (
    error?.response?.data?.message ||
    'Đã xảy ra lỗi. Vui lòng thử lại.'
  )
}

export default function RecruiterJobForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const editing = Boolean(id)

  const [company, setCompany] =
    useState(null)

  const [form, setForm] =
    useState(emptyForm)

  const [loading, setLoading] =
    useState(true)

  const [saving, setSaving] =
    useState(false)

  const [error, setError] =
    useState('')

  useEffect(() => {
    loadData()
  }, [id])

  async function loadData() {
    try {
      setLoading(true)
      setError('')

      const companies =
        await companyService.getMyCompanies()

      const currentCompanyId =
        companyService.getCurrentCompanyId()

      const selectedCompany =
        companies.find(
          (item) =>
            item.companyId ===
            currentCompanyId,
        ) || null

      setCompany(selectedCompany)

      if (!selectedCompany) return

      if (editing) {
        const job =
          await jobService.getJobById(
            Number(id),
          )

        if (
          job.company?.id !==
          selectedCompany.companyId
        ) {
          setError(
            'Tin tuyển dụng này không thuộc công ty đang được chọn.',
          )
          return
        }

        setForm({
          title: job.title || '',
          location:
            job.location || '',
          category:
            job.category || '',
          jobType:
            job.jobType || '',
          minSalary:
            job.minSalary ?? '',
          maxSalary:
            job.maxSalary ?? '',
          deadline:
            job.deadline || '',
          description:
            job.description || '',
          requirements:
            job.requirements || '',
        })
      }
    } catch (err) {
      setError(
        getErrorMessage(err),
      )
    } finally {
      setLoading(false)
    }
  }

  function handleChange(event) {
    const { name, value } =
      event.target

    setForm((current) => ({
      ...current,
      [name]: value,
    }))
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (!company) return

    try {
      setSaving(true)
      setError('')

      const payload = {
        title:
          form.title.trim(),

        description:
          form.description.trim(),

        requirements:
          form.requirements.trim() ||
          null,

        location:
          form.location.trim(),

        category:
          form.category,

        jobType:
          form.jobType,

        minSalary:
          form.minSalary === ''
            ? null
            : Number(
                form.minSalary,
              ),

        maxSalary:
          form.maxSalary === ''
            ? null
            : Number(
                form.maxSalary,
              ),

        deadline:
          form.deadline || null,

        skillIds: [],
      }

      if (editing) {
        await jobService.updateJob(
          company.companyId,
          Number(id),
          payload,
        )
      } else {
        await jobService.createJob(
          company.companyId,
          payload,
        )
      }

      navigate(
        '/recruiter/jobs',
        {
          viewTransition: true,
        },
      )
    } catch (err) {
      setError(
        getErrorMessage(err),
      )
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="card p-8 text-muted">
        Đang tải dữ liệu...
      </div>
    )
  }

  if (!company) {
    return (
      <div>
        <Link
          viewTransition
          to="/recruiter/jobs"
          className="mb-5 inline-flex items-center gap-2 font-semibold text-slate-500 hover:text-jade-800"
        >
          <ArrowLeft size={17} />
          Quay lại
        </Link>

        <div className="card p-10 text-center">
          <Building2
            size={32}
            className="mx-auto text-jade-700"
          />

          <h2 className="mt-4 text-2xl font-semibold">
            Chưa chọn công ty
          </h2>

          <p className="mt-2 text-muted">
            Chọn công ty trước khi đăng tin
            tuyển dụng.
          </p>

          <Link
            viewTransition
            to="/recruiter/company"
            className="btn-primary mt-6"
          >
            Chọn công ty
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div>
      <Link
        viewTransition
        to="/recruiter/jobs"
        className="mb-5 inline-flex items-center gap-2 font-semibold text-slate-500 hover:text-jade-800"
      >
        <ArrowLeft size={17} />
        Quay lại danh sách
      </Link>

      <PageHeader
        eyebrow="Tin tuyển dụng"
        title={
          editing
            ? 'Chỉnh sửa tin tuyển dụng'
            : 'Đăng tin tuyển dụng mới'
        }
        description={`Tin tuyển dụng này thuộc ${company.name}.`}
      />

      {error && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-red-700">
          {error}
        </div>
      )}

      <div className="mb-6 flex items-center gap-3 rounded-xl border border-jade-200 bg-jade-50 px-5 py-4">
        <div className="grid h-10 w-10 place-items-center rounded-lg bg-white font-semibold text-jade-800">
          {company.name
            ?.charAt(0)
            .toUpperCase()}
        </div>

        <div>
          <p className="font-semibold">
            {company.name}
          </p>

          <p className="text-sm text-muted">
            {company.role === 'MAIN_HR'
              ? 'Main HR'
              : 'HR'}
          </p>
        </div>
      </div>

      <form
        className="space-y-6"
        onSubmit={handleSubmit}
      >
        <section className="card p-6">
          <h2 className="text-xl font-semibold">
            Thông tin cơ bản
          </h2>

          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field
                label="Tên vị trí"
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="Ví dụ: Java Backend Developer"
                required
              />
            </div>

            <Field
              label="Địa điểm"
              name="location"
              value={form.location}
              onChange={handleChange}
              placeholder="Ví dụ: Hà Nội"
              required
            />

            <Field
              label="Hạn nộp"
              type="date"
              name="deadline"
              value={form.deadline}
              onChange={handleChange}
            />

            <SelectField
              label="Ngành nghề"
              name="category"
              value={form.category}
              onChange={handleChange}
              options={
                categoryOptions
              }
              placeholder="Chọn ngành nghề"
              required
            />

            <SelectField
              label="Hình thức làm việc"
              name="jobType"
              value={form.jobType}
              onChange={handleChange}
              options={
                jobTypeOptions
              }
              placeholder="Chọn hình thức"
              required
            />

            <Field
              label="Lương tối thiểu"
              type="number"
              name="minSalary"
              value={form.minSalary}
              onChange={handleChange}
              placeholder="15000000"
              min="0"
            />

            <Field
              label="Lương tối đa"
              type="number"
              name="maxSalary"
              value={form.maxSalary}
              onChange={handleChange}
              placeholder="30000000"
              min="0"
            />
          </div>
        </section>

        <section className="card p-6">
          <h2 className="text-xl font-semibold">
            Nội dung tuyển dụng
          </h2>

          <div className="mt-5 grid gap-5">
            <Area
              label="Mô tả công việc"
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Mô tả nhiệm vụ và công việc chính..."
              required
            />

            <Area
              label="Yêu cầu ứng viên"
              name="requirements"
              value={form.requirements}
              onChange={handleChange}
              placeholder="Kinh nghiệm, kiến thức và yêu cầu đối với ứng viên..."
            />
          </div>
        </section>

        <div className="flex justify-end gap-3">
          <Link
            viewTransition
            to="/recruiter/jobs"
            className="btn-secondary"
          >
            Hủy
          </Link>

          <button
            type="submit"
            className="btn-primary"
            disabled={saving}
          >
            <Send size={17} />

            {saving
              ? 'Đang lưu...'
              : editing
                ? 'Lưu thay đổi'
                : 'Đăng tin'}
          </button>
        </div>
      </form>
    </div>
  )
}

function Field({
  label,
  name,
  value,
  onChange,
  placeholder,
  type = 'text',
  required = false,
  min,
}) {
  return (
    <div>
      <label className="label">
        {label}
      </label>

      <input
        className="input"
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        min={min}
      />
    </div>
  )
}

function SelectField({
  label,
  name,
  value,
  onChange,
  options,
  placeholder,
  required = false,
}) {
  return (
    <div>
      <label className="label">
        {label}
      </label>

      <select
        className="input"
        name={name}
        value={value}
        onChange={onChange}
        required={required}
      >
        <option value="">
          {placeholder}
        </option>

        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
          >
            {option.label}
          </option>
        ))}
      </select>
    </div>
  )
}

function Area({
  label,
  name,
  value,
  onChange,
  placeholder,
  required = false,
}) {
  return (
    <div>
      <label className="label">
        {label}
      </label>

      <textarea
        className="input min-h-40 resize-y"
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
      />
    </div>
  )
}