import { Building2, Save, Plus, Search, Users, UserCheck, UserX, Trash2, LogOut } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import PageHeader from '../../components/PageHeader'
import { useCompany } from '../../context/CompanyContext'
import companyService from '../../services/companyService'

const empty = { name: '', companySize: '', address: '', website: '', logoUrl: '', description: '' }
const msg = (e) => e?.response?.data?.message || e.message || 'Đã xảy ra lỗi.'

export default function RecruiterCompany() {
  const { companies, company, companyId, selectCompany, reload } = useCompany()
  const { user } = useAuth()
  const [form, setForm] = useState(empty)
  const [mode, setMode] = useState('detail')
  const [members, setMembers] = useState([])
  const [requests, setRequests] = useState([])
  const [search, setSearch] = useState('')
  const [results, setResults] = useState([])
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setForm(company ? Object.fromEntries(Object.keys(empty).map((k) => [k, company[k] || ''])) : empty)
    setMode(company ? 'detail' : 'create')
    setError('')
    setSuccess('')
  }, [
    companyId,
    company?.name,
    company?.description,
    company?.address,
    company?.companySize,
    company?.website,
    company?.logoUrl,
  ])

  useEffect(() => {
    let active = true
    if (!companyId) {
      setMembers([])
      setRequests([])
      return
    }
    Promise.all([
      companyService.getMembers(companyId),
      company?.role === 'MAIN_HR' ? companyService.getJoinRequests(companyId) : Promise.resolve([]),
    ])
      .then(([m, r]) => {
        if (active) {
          setMembers(Array.isArray(m) ? m : [])
          setRequests(Array.isArray(r) ? r : [])
        }
      })
      .catch((e) => {
        if (active) setError(msg(e))
      })
    return () => {
      active = false
    }
  }, [companyId, company?.role, success])

  async function submit(e) {
    e.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      if (mode === 'create') {
        const result = await companyService.createCompany(form)
        if (result?.companyId) {
          companyService.setCurrentCompanyId(result.companyId, user.id)
        }
        await reload()
        setSuccess('Đã tạo công ty và cấp quyền Main HR.')
      } else {
        await companyService.updateCompany(companyId, form)
        await reload()
        setSuccess('Đã cập nhật công ty (Hồ sơ chuyển về trạng thái chờ Admin duyệt lại).')
      }
      setMode('detail')
    } catch (e) {
      setError(msg(e))
    } finally {
      setSaving(false)
    }
  }

  async function doAction(action, successText) {
    setError('')
    setSuccess('')
    try {
      await action()
      await reload()
      setSuccess(successText)
    } catch (e) {
      setError(msg(e))
    }
  }

  async function searchCompanies(e) {
    e.preventDefault()
    setError('')
    try {
      const data = await companyService.searchCompanies(search)
      setResults(Array.isArray(data) ? data : [])
    } catch (e) {
      setError(msg(e))
    }
  }

  async function handleDeleteCompany(c) {
    if (!c || !c.companyId || c.role !== 'MAIN_HR') return
    const confirmMsg =
      `Bạn có chắc chắn muốn xóa công ty "${c.name}" không?\n\nToàn bộ dữ liệu tin tuyển dụng và thông tin liên quan sẽ bị xóa vĩnh viễn. Hành động này không thể hoàn tác.`

    if (!window.confirm(confirmMsg)) return

    setError('')
    setSuccess('')
    try {
      await companyService.deleteCompany(c.companyId)
      if (companyId === c.companyId && user?.id) {
        companyService.clearCurrentCompany(user.id)
      }
      await reload()
      setSuccess(`Đã xóa công ty "${c.name}" thành công.`)
    } catch (e) {
      setError(msg(e))
    }
  }

  async function handleLeaveCompany(c) {
    if (!c || !c.companyId || c.role === 'MAIN_HR') return
    const confirmMsg = `Bạn có chắc chắn muốn rời khỏi công ty "${c.name}" không?`

    if (!window.confirm(confirmMsg)) return

    setError('')
    setSuccess('')
    try {
      await companyService.leaveCompany(c.companyId)
      if (companyId === c.companyId && user?.id) {
        companyService.clearCurrentCompany(user.id)
      }
      await reload()
      setSuccess(`Đã rời khỏi công ty "${c.name}" thành công.`)
    } catch (e) {
      setError(msg(e))
    }
  }

  const isMain = company?.role === 'MAIN_HR'

  return (
    <div className="workspace-page space-y-6">
      <PageHeader
        eyebrow="Nhà tuyển dụng"
        title="Công ty của tôi"
        description="Quản lý nhiều doanh nghiệp và vai trò HR trong từng công ty."
      />

      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-700">
          {error}
        </div>
      )}

      {success && (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-800">
          {success}
        </div>
      )}

      {/* DANH SÁCH CÔNG TY ĐANG QUẢN LÝ */}
      <section className="workspace-companies card space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Công ty đang quản lý</h2>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setForm(empty)
                setMode('create')
              }}
            >
              <Plus size={17} /> Tạo công ty
            </button>
            <button type="button" className="btn-secondary" onClick={() => setMode('join')}>
              <Search size={17} /> Tham gia công ty
            </button>
          </div>
        </div>

        {companies.length ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {companies.map((c) => (
              <div
                key={c.companyId}
                onClick={() => {
                  selectCompany(c.companyId)
                  setMode('detail')
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    selectCompany(c.companyId)
                    setMode('detail')
                  }
                }}
                aria-pressed={companyId === c.companyId}
                className={`workspace-company-card group relative flex cursor-pointer items-start justify-between rounded-xl border p-4 text-left transition-all ${
                  companyId === c.companyId
                    ? 'border-jade-600 bg-jade-50 ring-1 ring-jade-600/30'
                    : 'border-slate-200 hover:border-jade-300 hover:bg-slate-50/60'
                }`}
              >
                <div className="flex-1 min-w-0 pr-2">
                  <span className="flex items-center gap-2 font-semibold text-slate-900 truncate">
                    <Building2 size={18} className="shrink-0 text-slate-700" />
                    <span className="truncate">{c.name}</span>
                  </span>
                  <span className="mt-2 block text-sm text-slate-500">
                    {c.role === 'MAIN_HR' ? 'Main HR' : 'HR'} ·{' '}
                    <span
                      className={`font-medium ${
                        c.companyStatus === 'APPROVED'
                          ? 'text-emerald-700'
                          : c.companyStatus === 'REJECTED'
                          ? 'text-rose-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {c.companyStatus === 'APPROVED'
                        ? 'Đã duyệt'
                        : c.companyStatus === 'REJECTED'
                        ? 'Từ chối'
                        : 'Chờ duyệt'}
                    </span>
                  </span>
                </div>

                {/* Nút xóa công ty (MAIN_HR) hoặc rời công ty (HR) */}
                <button
                  type="button"
                  title={c.role === 'MAIN_HR' ? 'Xóa công ty' : 'Rời khỏi công ty'}
                  aria-label={c.role === 'MAIN_HR' ? `Xóa công ty ${c.name}` : `Rời khỏi công ty ${c.name}`}
                  onClick={(e) => {
                    e.stopPropagation()
                    if (c.role === 'MAIN_HR') {
                      handleDeleteCompany(c)
                    } else {
                      handleLeaveCompany(c)
                    }
                  }}
                  className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors shrink-0"
                >
                  {c.role === 'MAIN_HR' ? (
                    <Trash2 size={16} aria-hidden="true" />
                  ) : (
                    <LogOut size={16} aria-hidden="true" />
                  )}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-slate-500">
            Bạn chưa tham gia công ty nào. Hãy tạo công ty hoặc tìm công ty để gửi yêu cầu.
          </p>
        )}
      </section>

      {/* TÌM KIẾM ĐỂ THAM GIA CÔNG TY */}
      {mode === 'join' ? (
        <section className="card space-y-4 p-6">
          <h2 className="text-lg font-semibold">Tìm công ty để tham gia</h2>
          <form onSubmit={searchCompanies} className="flex gap-2">
            <input
              className="input flex-1"
              placeholder="Tên công ty..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button className="btn-primary">Tìm kiếm</button>
          </form>

          {results
            .filter((c) => !companies.some((myComp) => Number(myComp.companyId) === Number(c.id)))
            .map((c) => (
              <div key={c.id} className="flex items-center justify-between gap-3 border-b py-3">
                <span>{c.name}</span>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() =>
                    doAction(
                      () => companyService.requestToJoinCompany(c.id),
                      'Đã gửi yêu cầu tham gia, chờ phê duyệt.'
                    )
                  }
                >
                  Xin tham gia
                </button>
              </div>
            ))}

          {results.length > 0 &&
            results.filter((c) => !companies.some((myComp) => Number(myComp.companyId) === Number(c.id))).length === 0 && (
              <p className="py-2 text-sm text-slate-500">
                Các công ty tìm thấy đều là công ty bạn đã tham gia hoặc đang quản lý.
              </p>
            )}
        </section>
      ) : (
        (mode === 'create' || company) && (
          <section className="card space-y-5 p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                {mode === 'create' ? 'Tạo công ty mới' : `Thông tin công ty · ${company?.name}`}
              </h2>
              {mode !== 'create' && (
                <span className="text-sm font-semibold text-jade-700">
                  {isMain ? 'Main HR' : 'HR'}
                </span>
              )}
            </div>

            <form onSubmit={submit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  ['name', 'Tên công ty *'],
                  ['companySize', 'Quy mô công ty'],
                  ['address', 'Địa chỉ'],
                  ['website', 'Website'],
                  ['logoUrl', 'Logo (URL)'],
                ].map(([key, label]) => (
                  <label
                    key={key}
                    className={`block text-sm font-medium ${
                      key === 'logoUrl' ? 'sm:col-span-2' : ''
                    }`}
                  >
                    {label}
                    <input
                      className="input mt-2 w-full"
                      required={key === 'name'}
                      value={form[key]}
                      disabled={mode !== 'create' && !isMain}
                      onChange={(e) => setForm((v) => ({ ...v, [key]: e.target.value }))}
                    />
                  </label>
                ))}
              </div>

              <label className="block text-sm font-medium">
                Mô tả công ty
                <textarea
                  className="input mt-2 min-h-32 w-full"
                  value={form.description}
                  disabled={mode !== 'create' && !isMain}
                  onChange={(e) => setForm((v) => ({ ...v, description: e.target.value }))}
                />
              </label>

              {(mode === 'create' || isMain) && (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  {mode !== 'create' && isMain ? (
                    <button
                      type="button"
                      onClick={() => handleDeleteCompany(company)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-100 transition-colors"
                    >
                      <Trash2 size={16} aria-hidden="true" /> Xóa công ty này
                    </button>
                  ) : <div />}

                  <button className="btn-primary" disabled={saving}>
                    <Save size={17} aria-hidden="true" />
                    {saving ? 'Đang lưu...' : mode === 'create' ? 'Tạo công ty' : 'Lưu thay đổi'}
                  </button>
                </div>
              )}

              {mode !== 'create' && !isMain && company && (
                <div className="flex justify-start pt-2">
                  <button
                    type="button"
                    onClick={() => handleLeaveCompany(company)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-100 transition-colors"
                  >
                    <LogOut size={16} aria-hidden="true" /> Rời khỏi công ty
                  </button>
                </div>
              )}
            </form>
          </section>
        )
      )}

      {/* DANH SÁCH THÀNH VIÊN VÀ YÊU CẦU GIA NHẬP */}
      {company && mode === 'detail' && (
        <section className="card space-y-5 p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <Users size={20} /> Thành viên HR
          </h2>
          {!members.length && <p className="text-slate-500">Chưa có thành viên.</p>}
          {members.map((m) => (
            <div
              key={m.membershipId}
              className="flex flex-wrap items-center justify-between gap-3 border-b pb-3"
            >
              <div>
                <p className="font-medium">{m.recruiterName}</p>
                <p className="text-sm text-slate-500">
                  {m.recruiterEmail} · {m.role === 'MAIN_HR' ? 'Main HR' : 'HR'}
                </p>
              </div>
              {isMain && m.role === 'HR' && (
                <button
                  type="button"
                  className="text-sm font-semibold text-rose-600"
                  onClick={() => {
                    if (window.confirm('Xóa quyền HR khỏi công ty?')) {
                      doAction(
                        () => companyService.removeMember(companyId, m.membershipId),
                        'Đã xóa HR.'
                      )
                    }
                  }}
                >
                  <Trash2 size={16} className="inline" /> Xóa HR
                </button>
              )}
            </div>
          ))}

          {isMain && (
            <div className="space-y-3 border-t pt-4">
              <h3 className="font-semibold">Yêu cầu tham gia ({requests.length})</h3>
              {requests.length === 0 && (
                <p className="text-sm text-slate-500">Chưa có yêu cầu chờ duyệt.</p>
              )}
              {requests.map((r) => (
                <div
                  key={r.membershipId}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 p-3"
                >
                  <div>
                    <p className="font-medium">{r.recruiterName}</p>
                    <p className="text-sm text-slate-500">{r.recruiterEmail}</p>
                  </div>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      className="font-semibold text-jade-700"
                      onClick={() =>
                        doAction(
                          () => companyService.approveJoinRequest(companyId, r.membershipId),
                          'Đã duyệt HR.'
                        )
                      }
                    >
                      <UserCheck size={16} className="inline" /> Duyệt
                    </button>
                    <button
                      type="button"
                      className="font-semibold text-rose-600"
                      onClick={() =>
                        doAction(
                          () => companyService.rejectJoinRequest(companyId, r.membershipId),
                          'Đã từ chối yêu cầu.'
                        )
                      }
                    >
                      <UserX size={16} className="inline" /> Từ chối
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  )
}