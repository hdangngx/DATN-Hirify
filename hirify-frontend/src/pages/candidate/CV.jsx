import {
  CheckCircle2,
  ExternalLink,
  FileText,
  Plus,
  Trash2,
  UploadCloud,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import PageHeader from '../../components/PageHeader'
import candidateApi from '../../services/candidateApi'
import { getProfileCompletion } from '../../utils/candidateData'

const emptyForm = {
  title: '',
  file: null,
  isDefault: false,
}

export default function CandidateCV() {
  const [resumes, setResumes] = useState([])
  const [profile, setProfile] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const fileInputRef = useRef(null)

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      setLoading(true)
      setError('')

      const [resumeData, profileData] = await Promise.all([
        candidateApi.getResumes(),
        candidateApi.getProfile(),
      ])

      setResumes(
        Array.isArray(resumeData)
          ? resumeData
          : [],
      )
      setProfile(profileData)
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          'Không thể tải danh sách CV.',
      )
    } finally {
      setLoading(false)
    }
  }

  async function uploadResume(event) {
    event.preventDefault()

    if (!form.file) {
      setError('Vui lòng chọn file CV PDF.')
      return
    }

    try {
      setSaving(true)
      setError('')

      await candidateApi.uploadResume({
        title: form.title.trim(),
        file: form.file,
        isDefault: form.isDefault,
      })

      setForm(emptyForm)

      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }

      setShowForm(false)
      await loadData()
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          'Không thể tải CV lên.',
      )
    } finally {
      setSaving(false)
    }
  }

  async function setDefault(resume) {
    try {
      setError('')

      await Promise.all(
        resumes
          .filter(
            (item) =>
              item.id !== resume.id &&
              item.isDefault,
          )
          .map((item) =>
            candidateApi.updateResume(
              item.id,
              {
                title: item.title,
                fileUrl: item.fileUrl,
                isDefault: false,
              },
            ),
          ),
      )

      await candidateApi.updateResume(
        resume.id,
        {
          title: resume.title,
          fileUrl: resume.fileUrl,
          isDefault: true,
        },
      )

      await loadData()
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          'Không thể đặt CV mặc định.',
      )
    }
  }

  async function openResume(resume) {
    try {
      setError('')
      await candidateApi.openResume(
        resume.fileUrl,
      )
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          'Không thể mở file CV.',
      )
    }
  }

  async function removeResume(id) {
    if (!window.confirm('Xóa CV này?')) {
      return
    }

    try {
      setError('')
      await candidateApi.deleteResume(id)
      await loadData()
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          'Không thể xóa CV.',
      )
    }
  }

  const completion =
    getProfileCompletion(profile)

  return (
    <div>
      <PageHeader
        eyebrow="Hồ sơ ứng tuyển"
        title="CV của tôi"
        description="Tải CV PDF lên Hirify và sử dụng trực tiếp khi ứng tuyển."
        action={
          <button
            className="btn-primary"
            onClick={() =>
              setShowForm(
                (value) => !value,
              )
            }
          >
            <Plus size={17} />
            Tải CV lên
          </button>
        }
      />

      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
          {error}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={uploadResume}
          className="card mb-6 grid gap-5 p-6"
        >
          <div>
            <label className="label">
              Tên CV
            </label>

            <input
              className="input"
              required
              value={form.title}
              onChange={(e) =>
                setForm((current) => ({
                  ...current,
                  title: e.target.value,
                }))
              }
              placeholder="Ví dụ: CV Java Backend 2026"
            />
          </div>

          <div>
            <label className="label">
              File CV
            </label>

            <label className="mt-2 flex cursor-pointer items-center gap-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 transition hover:border-jade-400 hover:bg-jade-50/40">
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-white text-jade-700 shadow-sm">
                <UploadCloud size={20} />
              </div>

              <div className="min-w-0">
                <p className="font-semibold text-ink">
                  {form.file
                    ? form.file.name
                    : 'Chọn file PDF'}
                </p>

                <p className="mt-1 text-sm text-muted">
                  Tối đa 5 MB
                </p>
              </div>

              <input
                ref={fileInputRef}
                className="hidden"
                type="file"
                accept="application/pdf,.pdf"
                required
                onChange={(e) =>
                  setForm(
                    (current) => ({
                      ...current,
                      file:
                        e.target.files?.[0] ||
                        null,
                    }),
                  )
                }
              />
            </label>
          </div>

          <label className="flex items-center gap-3 text-base text-muted">
            <input
              type="checkbox"
              checked={form.isDefault}
              onChange={(e) =>
                setForm((current) => ({
                  ...current,
                  isDefault:
                    e.target.checked,
                }))
              }
            />
            Đặt làm CV mặc định
          </label>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setShowForm(false)
                setForm(emptyForm)
              }}
            >
              Hủy
            </button>

            <button
              type="submit"
              className="btn-primary"
              disabled={saving}
            >
              {saving
                ? 'Đang tải lên...'
                : 'Tải CV lên'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="card p-8 text-muted">
          Đang tải CV...
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {resumes.map((resume) => (
            <div
              key={resume.id}
              className="card p-5"
            >
              <div className="flex items-start gap-4">
                <div className="grid h-12 w-12 place-items-center rounded-xl bg-rose-50 text-rose-600">
                  <FileText size={22} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate font-bold">
                      {resume.title}
                    </h3>

                    {resume.isDefault && (
                      <span className="rounded-full bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-700">
                        Mặc định
                      </span>
                    )}
                  </div>

                  <p className="mt-1 truncate text-sm text-slate-500">
                    {resume.originalFileName ||
                      'CV đã lưu'}
                  </p>

                  <p className="mt-1 text-sm text-slate-400">
                    {formatFileSize(
                      resume.fileSize,
                    )}{' '}
                    • Cập nhật{' '}
                    {formatDate(
                      resume.updatedAt ||
                        resume.createdAt,
                    )}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() =>
                    openResume(resume)
                  }
                  className="btn-secondary"
                >
                  <ExternalLink
                    size={16}
                  />
                  Mở CV
                </button>

                {!resume.isDefault && (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() =>
                      setDefault(resume)
                    }
                  >
                    <CheckCircle2
                      size={16}
                    />
                    Đặt mặc định
                  </button>
                )}

                <button
                  type="button"
                  className="btn-secondary text-rose-600"
                  onClick={() =>
                    removeResume(
                      resume.id,
                    )
                  }
                >
                  <Trash2 size={16} />
                  Xóa
                </button>
              </div>
            </div>
          ))}

          {resumes.length === 0 && (
            <div className="card p-10 text-center text-muted lg:col-span-2">
              Bạn chưa có CV nào.
            </div>
          )}
        </div>
      )}

      <div className="card mt-6 p-6">
        <h2 className="text-lg font-semibold">
          Dữ liệu hồ sơ đang dùng để matching
        </h2>

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <Metric
            label="Kỹ năng"
            value={
              profile?.skills?.length ||
              0
            }
          />

          <Metric
            label="Kinh nghiệm"
            value={
              profile?.experienceYears ==
              null
                ? 'Chưa cập nhật'
                : `${profile.experienceYears} năm`
            }
          />

          <Metric
            label="Độ hoàn thiện"
            value={`${completion}%`}
          />
        </div>
      </div>
    </div>
  )
}

function Metric({ label, value }) {
  return (
    <div className="rounded-xl bg-slate-50 p-4">
      <p className="text-sm text-slate-500">
        {label}
      </p>
      <p className="mt-1 text-lg font-semibold">
        {value}
      </p>
    </div>
  )
}

function formatFileSize(value) {
  if (!value) return '—'

  if (value < 1024 * 1024) {
    return `${Math.round(
      value / 1024,
    )} KB`
  }

  return `${(
    value /
    (1024 * 1024)
  ).toFixed(1)} MB`
}

function formatDate(value) {
  if (!value) return '—'

  const date = new Date(value)

  return Number.isNaN(
    date.getTime(),
  )
    ? value
    : date.toLocaleDateString(
        'vi-VN',
      )
}
