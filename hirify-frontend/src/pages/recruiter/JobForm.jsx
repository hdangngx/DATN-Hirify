import {
  AlertCircle,
  ArrowLeft,
  Check,
  Loader2,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import CompanyApprovalGuard from '../../components/CompanyApprovalGuard'
import PageHeader from '../../components/PageHeader'
import { useCompany } from '../../context/CompanyContext'
import candidateService from '../../services/candidateService'
import jobService from '../../services/jobService'
import {
  SKILL_CATEGORY_OPTIONS,
  buildJobPayload,
  extractJobSkillsState,
  filterSkills,
  getLevelOptionsWithCurrent,
  mergeSkillCatalog,
  normalizeJobLevel,
  toggleSkillSelection,
} from '../../utils/jobFormHelpers'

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
          <Loader2 className="w-5 h-5 animate-spin text-emerald-600" aria-hidden="true" />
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

  // Skill selector state (decoupled from job load so API failure never wipes saved skills)
  const [selectedSkillIds, setSelectedSkillIds] = useState([])
  const [fallbackSkills, setFallbackSkills] = useState([])
  const [catalogSkills, setCatalogSkills] = useState([])
  const [skillsLoading, setSkillsLoading] = useState(false)
  const [skillsError, setSkillsError] = useState('')
  const [skillSearch, setSkillSearch] = useState('')
  const [activeSkillCategory, setActiveSkillCategory] = useState('ALL')

  const skillSearchId = useId()
  const skillsHeadingId = useId()
  const skillsHintId = useId()
  const skillsRequestRef = useRef(0)

  // Khóa đồng bộ chống double-submit và spam request
  const isSubmittingRef = useRef(false)

  const loadSkillsCatalog = useCallback(async () => {
    if (!isApproved || !selectedCompany) return
    const reqId = ++skillsRequestRef.current
    try {
      setSkillsLoading(true)
      setSkillsError('')
      const skillsData = await candidateService.getAllSkills()
      if (reqId !== skillsRequestRef.current) return
      if (!Array.isArray(skillsData)) {
        throw new Error('Phản hồi danh sách kỹ năng không hợp lệ.')
      }
      setCatalogSkills(skillsData)
    } catch (err) {
      if (reqId !== skillsRequestRef.current) return
      setSkillsError(
        getErrorMessage(err) || 'Không thể tải danh sách kỹ năng từ hệ thống.'
      )
    } finally {
      if (reqId === skillsRequestRef.current) {
        setSkillsLoading(false)
      }
    }
  }, [isApproved, selectedCompany])

  useEffect(() => {
    loadData()
  }, [id, selectedCompany?.companyId, isApproved])

  useEffect(() => {
    loadSkillsCatalog()
    return () => {
      skillsRequestRef.current++
    }
  }, [loadSkillsCatalog])

  async function loadData() {
    try {
      setLoading(true)
      setError('')
      setLoadError('')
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
          level: normalizeJobLevel(job.level),
        })
        const { selectedSkillIds: initialIds, fallbackSkills: initialSkills } =
          extractJobSkillsState(job)
        setSelectedSkillIds(initialIds)
        setFallbackSkills(initialSkills)
      }
    } catch (err) {
      setLoadError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const allSkills = useMemo(
    () => mergeSkillCatalog(catalogSkills, fallbackSkills),
    [catalogSkills, fallbackSkills]
  )

  const selectedIdSet = useMemo(
    () => new Set(selectedSkillIds.map(Number)),
    [selectedSkillIds]
  )

  const selectedSkills = useMemo(
    () =>
      allSkills
        .filter((skill) => selectedIdSet.has(skill.id))
        .sort((a, b) => a.name.localeCompare(b.name, 'vi', { sensitivity: 'base' })),
    [allSkills, selectedIdSet]
  )

  const filteredSkills = useMemo(
    () =>
      filterSkills(allSkills, {
        keyword: skillSearch,
        category: activeSkillCategory,
      }),
    [allSkills, skillSearch, activeSkillCategory]
  )

  const levelOptions = useMemo(
    () => getLevelOptionsWithCurrent(form.level),
    [form.level]
  )

  function handleChange(event) {
    const { name, value } = event.target
    setForm((current) => ({
      ...current,
      [name]: value,
    }))
  }

  function handleToggleSkill(skillId) {
    if (saving) return
    setSelectedSkillIds((prev) => toggleSkillSelection(prev, skillId))
  }

  function handleRemoveSkill(skillId) {
    if (saving) return
    const targetId = Number(skillId)
    setSelectedSkillIds((prev) => prev.filter((item) => Number(item) !== targetId))
  }

  function handleClearAllSkills() {
    if (saving) return
    setSelectedSkillIds([])
  }

  function handleSkillSearchKeyDown(event) {
    if (event.key !== 'Enter') return
    if (event.nativeEvent?.isComposing) return
    event.preventDefault()
    if (!skillSearch.trim() || saving) return
    const firstUnselected = filteredSkills.find((skill) => !selectedIdSet.has(skill.id))
    if (firstUnselected) {
      setSelectedSkillIds((prev) => toggleSkillSelection(prev, firstUnselected.id))
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!company) return

    // Chặn tức thì mọi cú nhấp đúp submit liên tiếp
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
      const payload = buildJobPayload(form, selectedSkillIds)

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
    return (
      <div className="workspace-page">
        <div className="card p-8 text-muted flex items-center gap-3">
          <Loader2 size={18} className="animate-spin text-jade-700" aria-hidden="true" />
          <span>Đang tải dữ liệu...</span>
        </div>
      </div>
    )
  }

  if (loadError) {
    return (
      <div role="alert" className="workspace-page card p-8">
        {loadError}
      </div>
    )
  }

  if (!isApproved || !company) {
    return (
      <div className="workspace-page max-w-4xl space-y-6">
        <Link
          viewTransition
          to="/recruiter/jobs"
          className="mb-5 inline-flex items-center gap-2 font-semibold text-slate-500 hover:text-jade-800"
        >
          <ArrowLeft size={17} aria-hidden="true" /> Quay lại danh sách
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

  const salaryInvalid =
    form.minSalary !== '' &&
    form.maxSalary !== '' &&
    Number(form.minSalary) > Number(form.maxSalary)

  return (
    <div className="workspace-page">
      <Link
        viewTransition
        to="/recruiter/jobs"
        className="mb-5 inline-flex items-center gap-2 font-semibold text-slate-500 hover:text-jade-800"
      >
        <ArrowLeft size={17} aria-hidden="true" /> Quay lại danh sách
      </Link>
      <PageHeader
        eyebrow="Tin tuyển dụng"
        title={editing ? 'Chỉnh sửa tin tuyển dụng' : 'Đăng tin tuyển dụng mới'}
        description={`Tin tuyển dụng này thuộc ${company.name}.`}
      />

      {error && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-red-700"
        >
          {error}
        </div>
      )}

      <div className="mb-6 flex items-center gap-3 rounded-xl border border-jade-200 bg-jade-50 px-5 py-4">
        <div
          aria-hidden="true"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-white font-semibold text-jade-800"
        >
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

            <SelectField
              label="Cấp bậc công việc"
              name="level"
              value={form.level}
              onChange={handleChange}
              options={levelOptions}
              placeholder="Chọn cấp bậc (không bắt buộc)"
              disabled={saving}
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

            <div className="sm:col-span-2">
              <Field
                label="Địa điểm"
                name="location"
                value={form.location}
                onChange={handleChange}
                placeholder="Ví dụ: Hà Nội"
                disabled={saving}
                required
              />
            </div>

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
                salaryInvalid ? 'Lương tối thiểu không được lớn hơn lương tối đa' : null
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

            {salaryInvalid && (
              <div
                role="alert"
                className="sm:col-span-2 -mt-2 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700"
              >
                <AlertCircle size={15} className="shrink-0" aria-hidden="true" />
                <span>
                  Lương tối thiểu ({Number(form.minSalary).toLocaleString('vi-VN')} đ) luôn luôn
                  phải nhỏ hơn hoặc bằng lương tối đa (
                  {Number(form.maxSalary).toLocaleString('vi-VN')} đ).
                </span>
              </div>
            )}
          </div>
        </section>

        <section className="card p-6" aria-labelledby={skillsHeadingId}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 id={skillsHeadingId} className="flex items-center gap-2 text-xl font-semibold">
                <Sparkles size={18} className="text-jade-700" aria-hidden="true" />
                <span>Kỹ năng yêu cầu</span>
              </h2>
              <p id={skillsHintId} className="mt-1 text-sm text-muted">
                Chọn các kỹ năng chuyên môn để AI Matching đánh giá độ phù hợp ứng viên chính xác
                hơn (không bắt buộc).
              </p>
            </div>
            <span className="inline-flex min-h-8 items-center rounded-full border border-jade-200 bg-jade-50 px-3 py-1 text-xs font-semibold text-jade-800 tabular-nums">
              {selectedSkills.length} kỹ năng
            </span>
          </div>

          {/* Selected skills tag tray */}
          <div className="mt-5 rounded-xl border border-jade-200 bg-jade-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-ink tabular-nums">
                Kỹ năng đã chọn ({selectedSkills.length})
              </h3>
              {selectedSkills.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAllSkills}
                  disabled={saving}
                  className="text-xs font-semibold text-jade-800 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Xóa tất cả
                </button>
              )}
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {selectedSkills.map((skill) => (
                <button
                  key={skill.id}
                  type="button"
                  onClick={() => handleRemoveSkill(skill.id)}
                  disabled={saving}
                  aria-label={`Xóa kỹ năng ${skill.name}`}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[#28472e] bg-[#2f5235] px-3 py-1.5 text-xs font-semibold text-[#f4f8f3] transition hover:bg-[#1c2b22] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Check size={13} aria-hidden="true" />
                  <span>{skill.name}</span>
                  <X size={13} aria-hidden="true" />
                </button>
              ))}
              {selectedSkills.length === 0 && (
                <p className="m-0 text-sm text-muted">
                  Chưa chọn kỹ năng nào. Có thể để trống hoặc tìm chọn bên dưới.
                </p>
              )}
            </div>
          </div>

          {/* Catalog search & category filters */}
          <div className="mt-5 space-y-3">
            <search className="relative">
              <label htmlFor={skillSearchId} className="sr-only">
                Tìm kiếm kỹ năng theo tên
              </label>
              <Search
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
              />
              <input
                id={skillSearchId}
                name="skillSearch"
                type="search"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                value={skillSearch}
                onChange={(e) => setSkillSearch(e.target.value)}
                onKeyDown={handleSkillSearchKeyDown}
                disabled={saving}
                aria-describedby={skillsHintId}
                placeholder="Tìm kiếm kỹ năng theo tên (ví dụ: Java, React, PostgreSQL)..."
                className="input !pl-11 !pr-11 !py-3 disabled:bg-slate-50"
              />
              {skillSearch && (
                <button
                  type="button"
                  onClick={() => setSkillSearch('')}
                  aria-label="Xóa từ khóa tìm kiếm kỹ năng"
                  className="absolute right-2.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-muted transition hover:bg-jade-100 hover:text-ink"
                >
                  <X size={15} aria-hidden="true" />
                </button>
              )}
            </search>

            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label="Lọc kỹ năng theo nhóm ngành"
            >
              {SKILL_CATEGORY_OPTIONS.map((category) => {
                const isActive = activeSkillCategory === category.value
                return (
                  <button
                    key={category.value}
                    type="button"
                    aria-pressed={isActive}
                    disabled={saving}
                    onClick={() => setActiveSkillCategory(category.value)}
                    className={`min-h-9 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                      isActive
                        ? 'border-[#141f18] bg-[#141f18] text-[#f3f7f2]'
                        : 'border-[#dce3da] bg-white text-muted hover:border-[#adc2a7] hover:text-ink'
                    } disabled:cursor-not-allowed disabled:opacity-60`}
                  >
                    {category.label}
                  </button>
                )
              })}
            </div>

            {skillsError && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span>
                    Không thể tải danh sách kỹ năng ({skillsError}).
                    {editing && selectedSkills.length > 0
                      ? ' Các kỹ năng đã lưu của tin vẫn được giữ nguyên.'
                      : ' Bạn vẫn có thể lưu tin hoặc bấm Thử lại.'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={loadSkillsCatalog}
                  disabled={skillsLoading || saving}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <RefreshCw
                    size={13}
                    className={skillsLoading ? 'animate-spin' : ''}
                    aria-hidden="true"
                  />
                  <span>Thử lại</span>
                </button>
              </div>
            )}

            <div className="border-t border-[#e8ede5] pt-4">
              {skillsLoading && catalogSkills.length === 0 ? (
                <div className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-jade-200 bg-[#fafbf9] px-4 py-6 text-sm text-muted">
                  <Loader2 size={16} className="animate-spin text-jade-700" aria-hidden="true" />
                  <span>Đang tải danh sách kỹ năng...</span>
                </div>
              ) : filteredSkills.length === 0 ? (
                <div className="rounded-xl border border-dashed border-jade-200 bg-[#fafbf9] px-4 py-6 text-center text-sm text-muted">
                  {allSkills.length === 0 && !skillsError
                    ? 'Hiện chưa có kỹ năng nào trong hệ thống.'
                    : 'Không tìm thấy kỹ năng phù hợp với từ khóa hoặc nhóm ngành đang chọn.'}
                </div>
              ) : (
                <>
                  <div className="mb-2.5 flex items-center justify-between gap-2 text-xs text-muted">
                    <span>Nhấp để chọn hoặc bỏ chọn kỹ năng</span>
                    <span className="tabular-nums">{filteredSkills.length} kỹ năng</span>
                  </div>
                  <div className="thin-scrollbar flex max-h-64 flex-wrap gap-2 overflow-y-auto pr-1">
                    {filteredSkills.map((skill) => {
                      const isSelected = selectedIdSet.has(skill.id)
                      return (
                        <button
                          key={skill.id}
                          type="button"
                          onClick={() => handleToggleSkill(skill.id)}
                          aria-pressed={isSelected}
                          disabled={saving}
                          className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                            isSelected
                              ? 'border-[#28472e] bg-[#2f5235] text-[#f4f8f3] hover:bg-[#1c2b22]'
                              : 'border-[#dce4d8] bg-[#f4f6f2] text-[#324235] hover:border-[#bdd0b8] hover:bg-[#e4ede0] hover:text-[#141f18]'
                          }`}
                        >
                          {isSelected && <Check size={13} aria-hidden="true" />}
                          <span>{skill.name}</span>
                        </button>
                      )
                    })}
                  </div>
                </>
              )}
            </div>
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

        <div className="flex flex-wrap justify-end gap-3">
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
                <Loader2 size={17} className="animate-spin" aria-hidden="true" />
                <span>Đang kiểm duyệt &amp; lưu...</span>
              </>
            ) : (
              <>
                <Send size={17} aria-hidden="true" />
                <span>{editing ? 'Lưu thay đổi' : 'Đăng tin'}</span>
              </>
            )}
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
  disabled = false,
  error,
}) {
  const fieldId = useId()
  const errorId = useId()
  return (
    <div>
      <label htmlFor={fieldId} className="label">
        {label}
        {required && (
          <span aria-hidden="true" className="ml-1 font-bold text-red-500">
            *
          </span>
        )}
      </label>
      <input
        id={fieldId}
        className={`input disabled:bg-slate-50 ${error ? 'border-red-500 focus:ring-red-500' : ''}`}
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        min={min}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
      />
      {error && (
        <p id={errorId} className="mt-1 text-xs font-medium text-red-600">
          {error}
        </p>
      )}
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
  disabled = false,
}) {
  const fieldId = useId()
  return (
    <div>
      <label htmlFor={fieldId} className="label">
        {label}
        {required && (
          <span aria-hidden="true" className="ml-1 font-bold text-red-500">
            *
          </span>
        )}
      </label>
      <select
        id={fieldId}
        className="input disabled:bg-slate-50"
        name={name}
        value={value}
        onChange={onChange}
        required={required}
        disabled={disabled}
      >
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
  const fieldId = useId()
  return (
    <div>
      <label htmlFor={fieldId} className="label">
        {label}
        {required && (
          <span aria-hidden="true" className="ml-1 font-bold text-red-500">
            *
          </span>
        )}
      </label>
      <textarea
        id={fieldId}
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
