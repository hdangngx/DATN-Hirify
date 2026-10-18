import { Building2, Save, Globe, MapPin, Users, Image } from 'lucide-react'
import { useEffect, useState } from 'react'
import PageHeader from '../../components/PageHeader'
import recruiterApi from '../../services/recruiterApi'

export default function RecruiterCompany() {
  const [company, setCompany] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    name: '',
    companySize: '',
    address: '',
    website: '',
    logoUrl: '',
    description: '',
  })

  useEffect(() => {
    fetchCompanyInfo()
  }, [])

  async function fetchCompanyInfo() {
    try {
      setLoading(true)
      setError('')
      const companies = await recruiterApi.getMyCompanies()
      if (companies && companies.length > 0) {
        const myComp = companies[0]
        setCompany(myComp)
        setForm({
          name: myComp.name || '',
          companySize: myComp.companySize || '',
          address: myComp.address || '',
          website: myComp.website || '',
          logoUrl: myComp.logoUrl || '',
          description: myComp.description || '',
        })
      } else {
        setCompany(null)
      }
    } catch (err) {
      console.error('Lỗi tải thông tin công ty:', err)
      setError('Không thể lấy thông tin công ty. Vui lòng kiểm tra lại kết nối API.')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      setSaving(true)
      setSuccessMsg('')
      setError('')
      
      await recruiterApi.createCompany(form)
      setSuccessMsg('Lưu thông tin hồ sơ công ty thành công!')
      await fetchCompanyInfo()
    } catch (err) {
      console.error('Lỗi khi lưu thông tin công ty:', err)
      setError(err?.response?.data?.message || err.message || 'Lỗi khi lưu thông tin công ty.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Nhà tuyển dụng"
          title="Thông tin Công ty"
          description="Quản lý hồ sơ công ty của bạn. Thông tin này sẽ hiển thị công khai tới các ứng viên."
        />
        <div className="card p-12 text-center text-slate-500">
          Đang tải thông tin công ty...
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Nhà tuyển dụng"
        title="Thông tin Công ty"
        description="Quản lý hồ sơ công ty của bạn. Thông tin này sẽ hiển thị công khai tới các ứng viên."
      />

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
          {successMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="card space-y-6 p-6">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
          <Building2 className="h-6 w-6 text-jade-600" />
          <h3 className="text-lg font-bold text-ink">
            {company ? 'Cập nhật thông tin công ty' : 'Tạo hồ sơ công ty mới'}
          </h3>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <label className="label mb-1 block text-sm font-medium text-slate-700">
              Tên công ty <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              className="input w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-jade-500 focus:outline-none focus:ring-1 focus:ring-jade-500"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Ví dụ: Tập đoàn Công nghệ FPT"
              required
            />
          </div>

          <div>
            <label className="label mb-1 block text-sm font-medium text-slate-700">
              Quy mô công ty
            </label>
            <div className="relative">
              <input
                type="text"
                className="input w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-jade-500 focus:outline-none focus:ring-1 focus:ring-jade-500"
                value={form.companySize}
                onChange={(e) => setForm({ ...form, companySize: e.target.value })}
                placeholder="Ví dụ: 100 - 500 nhân viên"
              />
            </div>
          </div>

          <div>
            <label className="label mb-1 block text-sm font-medium text-slate-700">
              Địa chỉ trụ sở
            </label>
            <input
              type="text"
              className="input w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-jade-500 focus:outline-none focus:ring-1 focus:ring-jade-500"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="Ví dụ: Khu Công nghệ cao Hòa Lạc, Hà Nội"
            />
          </div>

          <div>
            <label className="label mb-1 block text-sm font-medium text-slate-700">
              Website công ty
            </label>
            <input
              type="text"
              className="input w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-jade-500 focus:outline-none focus:ring-1 focus:ring-jade-500"
              value={form.website}
              onChange={(e) => setForm({ ...form, website: e.target.value })}
              placeholder="https://company.com"
            />
          </div>
        </div>

        <div>
          <label className="label mb-1 block text-sm font-medium text-slate-700">
            Đường dẫn Logo (URL)
          </label>
          <input
            type="text"
            className="input w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-jade-500 focus:outline-none focus:ring-1 focus:ring-jade-500"
            value={form.logoUrl}
            onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
            placeholder="https://example.com/logo.png"
          />
        </div>

        <div>
          <label className="label mb-1 block text-sm font-medium text-slate-700">
            Mô tả chi tiết công ty
          </label>
          <textarea
            className="input min-h-[140px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-jade-500 focus:outline-none focus:ring-1 focus:ring-jade-500"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Giới thiệu về lịch sử phát triển, tầm nhìn, môi trường làm việc và chế độ đãi ngộ..."
          />
        </div>

        <div className="flex justify-end border-t border-slate-100 pt-4">
          <button
            type="submit"
            disabled={saving}
            className="btn-primary flex items-center gap-2 rounded-lg bg-jade-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-jade-700 disabled:opacity-50"
          >
            <Save size={18} />
            {saving ? 'Đang lưu...' : 'Lưu thông tin công ty'}
          </button>
        </div>
      </form>
    </div>
  )
}