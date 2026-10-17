import { Download, Eye, Search, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import PageHeader from '../../components/PageHeader'
import applicationApi from '../../services/applicationApi'
import companyService from '../../services/companyService'

const statuses = [
  ['PENDING', 'Chờ xử lý'],
  ['REVIEWING', 'Đang xem xét'],
  ['INTERVIEW', 'Phỏng vấn'],
  ['ACCEPTED', 'Đã nhận'],
  ['REJECTED', 'Từ chối'],
]

export default function RecruiterApplications() {
  const [rows, setRows] = useState([])
  const [companyId, setCompanyId] = useState(null)
  const [keyword, setKeyword] = useState('')
  const [jobFilter, setJobFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [selected, setSelected] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      setLoading(true)
      setError('')

      const id = companyService.getCurrentCompanyId()

      if (!id) {
        setError('Bạn chưa chọn công ty.')
        return
      }

      setCompanyId(id)

      const data = await applicationApi.getCompanyApplications(id, 0, 200)
      setRows(data?.content || [])
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          'Không thể tải hồ sơ ứng viên.',
      )
    } finally {
      setLoading(false)
    }
  }

  async function openResume(row) {
    if (!row?.resumeUrl) {
      setError('Ứng viên chưa có CV.')
      return
    }

    try {
      setError('')
      await applicationApi.openResume(row.resumeUrl)
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          'Không thể mở CV ứng viên.',
      )
    }
  }

  async function updateStatus(id, status) {
    try {
      const updated = await applicationApi.updateStatus(
        companyId,
        id,
        status,
      )

      setRows((current) =>
        current.map((row) =>
          row.id === id ? updated : row,
        ),
      )

      if (selected?.id === id) {
        setSelected(updated)
      }
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          'Không thể cập nhật trạng thái.',
      )
    }
  }

  const positions = useMemo(
    () =>
      [...new Set(rows.map((row) => row.jobTitle).filter(Boolean))].sort(),
    [rows],
  )

  const filteredRows = useMemo(() => {
    const search = keyword.trim().toLowerCase()

    return rows.filter((row) => {
      const matchesKeyword =
        !search ||
        [row.candidateName, row.candidateEmail, row.jobTitle].some((value) =>
          String(value || '').toLowerCase().includes(search),
        )

      const matchesJob = !jobFilter || row.jobTitle === jobFilter
      const matchesStatus = !statusFilter || row.status === statusFilter

      return matchesKeyword && matchesJob && matchesStatus
    })
  }, [rows, keyword, jobFilter, statusFilter])

  return (
    <div>
      <PageHeader
        eyebrow="Hồ sơ tuyển dụng"
        title="Ứng viên"
        description="Xem hồ sơ ứng viên và cập nhật trạng thái theo quy trình tuyển dụng."
      />

      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-700">
          {error}
        </div>
      )}

      <div className="card p-4">
        <div className="grid gap-3 md:grid-cols-[1fr_220px_200px]">
          <div className="relative">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              className="input pl-10"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tên ứng viên, email, vị trí..."
            />
          </div>

          <select
            className="input"
            value={jobFilter}
            onChange={(e) => setJobFilter(e.target.value)}
          >
            <option value="">Tất cả vị trí</option>
            {positions.map((position) => (
              <option key={position} value={position}>
                {position}
              </option>
            ))}
          </select>

          <select
            className="input"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">Tất cả trạng thái</option>
            {statuses.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-base">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-5 py-3">Ứng viên</th>
                <th className="px-5 py-3">Vị trí</th>
                <th className="px-5 py-3">Kinh nghiệm</th>
                <th className="px-5 py-3">Trạng thái</th>
                <th className="px-5 py-3">Thao tác</th>
              </tr>
            </thead>

            <tbody>
              {loading && (
                <tr>
                  <td
                    colSpan="5"
                    className="px-5 py-10 text-center text-slate-400"
                  >
                    Đang tải hồ sơ...
                  </td>
                </tr>
              )}

              {!loading &&
                filteredRows.map((row) => (
                  <tr
                    key={row.id}
                    className="border-t border-slate-100"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold">
                        {row.candidateName || 'Chưa cập nhật'}
                      </p>
                      <p className="mt-1 text-sm text-slate-400">
                        Nộp {formatDate(row.appliedAt)}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {row.jobTitle}
                    </td>

                    <td className="px-5 py-4 text-slate-500">
                      {formatExperience(row.candidateExperienceYears)}
                    </td>

                    <td className="px-5 py-4">
                      <select
                        value={row.status}
                        onChange={(e) =>
                          updateStatus(row.id, e.target.value)
                        }
                        className="rounded-lg border border-slate-200 px-2 py-2 text-sm font-semibold outline-none"
                      >
                        {statuses.map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => setSelected(row)}
                          className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 hover:bg-jade-100 hover:text-jade-800"
                        >
                          <Eye size={16} />
                        </button>

                        {row.resumeUrl ? (
                          <button
                            type="button"
                            onClick={() => openResume(row)}
                            className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 hover:bg-jade-100 hover:text-jade-800"
                            aria-label="Mở CV ứng viên"
                          >
                            <Download size={16} />
                          </button>
                        ) : (
                          <button
                            disabled
                            className="grid h-9 w-9 cursor-not-allowed place-items-center rounded-lg text-slate-300"
                          >
                            <Download size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}

              {!loading && filteredRows.length === 0 && (
                <tr>
                  <td
                    colSpan="5"
                    className="px-5 py-12 text-center text-slate-400"
                  >
                    Chưa có hồ sơ ứng tuyển.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/30 p-4">
          <div className="card w-full max-w-xl p-6">
            <div className="flex justify-between">
              <div>
                <p className="text-sm font-semibold text-jade-700">
                  Hồ sơ ứng tuyển
                </p>
                <h2 className="mt-1 text-2xl font-semibold">
                  {selected.candidateName || 'Ứng viên'}
                </h2>
              </div>

              <button
                onClick={() => setSelected(null)}
                className="grid h-9 w-9 place-items-center rounded-lg hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-6 space-y-4">
              <Detail label="Email" value={selected.candidateEmail} />
              <Detail label="Vị trí ứng tuyển" value={selected.jobTitle} />
              <Detail
                label="Kinh nghiệm"
                value={formatExperience(
                  selected.candidateExperienceYears,
                )}
              />
              <Detail
                label="Địa điểm"
                value={selected.candidateLocation || 'Chưa cập nhật'}
              />
              <Detail
                label="Thư giới thiệu"
                value={
                  selected.coverLetter ||
                  'Không có thư giới thiệu.'
                }
              />
            </div>

            {selected.resumeUrl && (
              <button
                type="button"
                onClick={() => openResume(selected)}
                className="btn-primary mt-6"
              >
                <Download size={16} />
                Xem CV
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function Detail({ label, value }) {
  return (
    <div>
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 whitespace-pre-line">
        {value || 'Chưa cập nhật'}
      </p>
    </div>
  )
}

function formatExperience(years) {
  if (years === null || years === undefined) {
    return 'Chưa cập nhật'
  }

  return `${years} năm`
}

function formatDate(value) {
  if (!value) return '-'

  const date = new Date(value)

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('vi-VN')
}
