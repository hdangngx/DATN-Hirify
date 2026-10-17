import { Building2, Globe, Mail, MapPin, Phone, Save } from 'lucide-react'
import { useEffect, useState } from 'react'
import PageHeader from '../../components/PageHeader'
import recruiterApi from '../../services/recruiterApi'

export default function RecruiterCompany() {
  const [company, setCompany] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    websiteUrl: '',
    logoUrl: '',
    location: '',
    companySize: '',
  })

  useEffect(() => {
    fetchCompanyInfo()
  }, [])

  async function fetchCompanyInfo() {
    try {
      setLoading(true)
      const data = await recruiterApi.getCompany()
      if (data) {
        setCompany(data)
        setFormData({
          name: data.name || '',
          description: data.description || '',
          websiteUrl: data.websiteUrl || '',
          logoUrl: data.logoUrl || '',
          location: data.location || '',
          companySize: data.companySize || '',
        })
      }
    } catch (err) {
      // 404 hoặc chưa tạo công ty
      if (err?.response?.status !== 404) {
        setMessage({
          type: 'error',
          text: err?.response?.data?.message || 'Không thể lấy thông tin công ty.',
        })
      }
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      setSaving(true)
      setMessage({ type: '', text: '' })

      let res
      if (company && company.id) {
        res = await recruiterApi.updateCompany(formData)
        setMessage({ type: 'success', text: 'Đã cập nhật thông tin công ty thành công!' })
      } else {
        res = await recruiterApi.createCompany(formData)
        setMessage({ type: 'success', text: 'Đã tạo mới thông tin công ty thành công!' })
      }
      setCompany(res)
    } catch (err) {
      setMessage({
        type: 'error',
        text: err?.response?.data?.message || 'Có lỗi xảy ra khi lưu thông tin công ty.',
      })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="card p-8 text-center text-slate-500">
        Đang tải thông tin doanh nghiệp...
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        eyebrow="Nhà tuyển dụng"
        title="Thông tin Công ty"
        description="Quản lý hồ sơ công ty của bạn. Thông tin này sẽ hiển thị công khai tới các ứng viên."
      />

      {message.text && (
        <div
          className={`mb-6 rounded-xl border p-4 text-base font-medium ${
            message.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="card p-6 space-y-6">
        <h2 className="text-xl font-bold text-ink border-b pb-3">
          {company ? 'Chỉnh sửa hồ sơ công ty' : 'Tạo hồ sơ công ty mới'}
        </h2>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="label">Tên công ty *</label>
            <input
              className="input"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Ví dụ: FPT Software / Viettel Group"
              required
            />
          </div>

          <div>
            <label className="label">Quy mô công ty</label>
            <select
              className="input"
              value={formData.companySize}
              onChange={(e) => setFormData({ ...formData, companySize: e.target.value })}
            >
              <option value="">-- Chọn quy mô --</option>
              <option value="1-50">1 - 50 nhân viên</option>
              <option value="50-200">50 - 200 nhân viên</option>
              <option value="200-500">200 - 500 nhân viên</option>
              <option value="500-1000">500 - 1000 nhân viên</option>
              <option value="1000+">1000+ nhân viên</option>
            </select>
          </div>

          <div>
            <label className="label">Địa chỉ trụ sở</label>
            <input
              className="input"
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              placeholder="Ví dụ: Khu Hi-Tech Park, Hòa Lạc, Hà Nội"
            />
          </div>

          <div>
            <label className="label">Website công ty</label>
            <input
              className="input"
              value={formData.websiteUrl}
              onChange={(e) => setFormData({ ...formData, websiteUrl: e.target.value })}
              placeholder="https://company.com"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="label">Đường dẫn Logo (URL Image)</label>
            <input
              className="input"
              value={formData.logoUrl}
              onChange={(e) => setFormData({ ...formData, logoUrl: e.target.value })}
              placeholder="https://example.com/logo.png"
            />
          </div>
        </div>

        <div>
          <label className="label">Mô tả công ty</label>
          <textarea
            rows={5}
            className="input resize-none"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Giới thiệu tầm nhìn, sứ mệnh, môi trường làm việc..."
          />
        </div>

        <div className="flex justify-end border-t pt-5">
          <button
            type="submit"
            className="btn-primary flex items-center gap-2"
            disabled={saving}
          >
            <Save size={18} />
            {saving ? 'Đang lưu...' : 'Lưu thông tin công ty'}
          </button>
        </div>
      </form>
    </div>
  )
}