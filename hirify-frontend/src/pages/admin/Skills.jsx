import DashboardDialog from '../../components/DashboardDialog'
import { Code2, Edit2, Plus, Trash2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import PageHeader from '../../components/PageHeader'
import adminApi from '../../services/adminApi'

export default function AdminSkills() {
  const [skills, setSkills] = useState([])
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingSkill, setEditingSkill] = useState(null)
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })

  useEffect(() => {
    fetchSkills()
  }, [])

  async function fetchSkills() {
    try {
      setLoading(true)
      const data = await adminApi.getSkills()
      setSkills(data || [])
    } catch (err) {
      setMessage({ type: 'error', text: 'Không thể tải danh sách kỹ năng.' })
    } finally {
      setLoading(false)
    }
  }

  const handleOpenModal = (skill = null) => {
    if (skill) {
      setEditingSkill(skill)
      setName(skill.name || '')
    } else {
      setEditingSkill(null)
      setName('')
    }
    setIsModalOpen(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      setSaving(true)
      setMessage({ type: '', text: '' })

      if (editingSkill) {
        await adminApi.updateSkill(editingSkill.id, { name })
        setMessage({ type: 'success', text: 'Đã cập nhật kỹ năng!' })
      } else {
        await adminApi.createSkill({ name })
        setMessage({ type: 'success', text: 'Đã tạo kỹ năng mới thành công!' })
      }

      setIsModalOpen(false)
      fetchSkills()
    } catch (err) {
      setMessage({
        type: 'error',
        text: err?.response?.data?.message || 'Không thể lưu thông tin kỹ năng.',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa kỹ năng này?')) return
    try {
      await adminApi.deleteSkill(id)
      setMessage({ type: 'success', text: 'Đã xóa kỹ năng.' })
      fetchSkills()
    } catch (err) {
      setMessage({ type: 'error', text: 'Không thể xóa kỹ năng đang được ứng viên hoặc công việc sử dụng.' })
    }
  }

  if (loading) {
    return <div className="card p-8 text-center text-slate-500">Đang tải danh sách kỹ năng...</div>
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Quản trị hệ thống"
        title="Quản lý Kỹ năng (Skills)"
        description="Quản lý danh sách kỹ năng hệ thống dành cho Ứng viên chọn vào Profile và Nhà tuyển dụng gắn vào Tin tuyển dụng."
        action={
          <button className="btn-primary flex items-center gap-2" onClick={() => handleOpenModal()}>
            <Plus size={18} /> Thêm kỹ năng
          </button>
        }
      />

      {message.text && (
        <div
          className={`rounded-xl border p-4 text-base font-medium ${
            message.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="card p-6">
        <div className="flex flex-wrap gap-3">
          {skills.map((skill) => (
            <div
              key={skill.id}
              className="inline-flex max-w-full items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate-700"
            >
              <Code2 size={16} className="shrink-0 text-jade-700" />
              <span className="min-w-0 [overflow-wrap:anywhere]">{skill.name}</span>
              <button
                onClick={() => handleOpenModal(skill)}
                className="grid min-h-7 min-w-7 shrink-0 place-items-center text-slate-400 hover:text-jade-700 ml-1"
                title="Sửa"
              >
                <Edit2 size={14} />
              </button>
              <button
                onClick={() => handleDelete(skill.id)}
                className="grid min-h-7 min-w-7 shrink-0 place-items-center text-slate-400 hover:text-rose-600"
                title="Xóa"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {isModalOpen && (
        <DashboardDialog labelledBy="admin-skill-title" onClose={() => setIsModalOpen(false)}>
          <div className="card w-full max-w-sm p-6 bg-white space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h2 id="admin-skill-title" className="text-xl font-bold text-ink">
                {editingSkill ? 'Sửa kỹ năng' : 'Thêm kỹ năng mới'}
              </h2>
              <button onClick={() => setIsModalOpen(false)}>
                <X size={20} className="text-slate-400" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="admin-skill-name" className="label">Tên kỹ năng *</label>
                <input
                  id="admin-skill-name"
                  data-initial-focus
                  className="input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ví dụ: Java, ReactJS, Docker..."
                  required
                />
              </div>

              <div className="flex flex-wrap justify-end gap-3 border-t pt-4">
                <button type="button" className="btn-secondary" onClick={() => setIsModalOpen(false)}>
                  Hủy
                </button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? 'Đang lưu...' : 'Lưu kỹ năng'}
                </button>
              </div>
            </form>
          </div>
        </DashboardDialog>
      )}
    </div>
  )
}