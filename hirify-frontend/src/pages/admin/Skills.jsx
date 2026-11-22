import DashboardDialog from '../../components/DashboardDialog'
import DeleteDialog from './DeleteDialog'
import { Code2, Edit2, Plus, Search, Trash2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import PageHeader from '../../components/PageHeader'
import Pagination from '../../components/Pagination'
import adminApi from '../../services/adminApi'

export default function AdminSkills() {
  const [skills, setSkills] = useState([])
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [editingSkill, setEditingSkill] = useState(null)
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(0)
  const PAGE_SIZE = 24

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
        setMessage({ type: 'success', text: 'Đã cập nhật kỹ năng.' })
      } else {
        await adminApi.createSkill({ name })
        setMessage({ type: 'success', text: 'Đã thêm kỹ năng.' })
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
    setDeleteTarget(null)
    try {
      await adminApi.deleteSkill(id)
      setMessage({ type: 'success', text: 'Đã xóa kỹ năng.' })
      fetchSkills()
    } catch (err) {
      setMessage({ type: 'error', text: 'Không thể xóa kỹ năng đang được ứng viên hoặc công việc sử dụng.' })
    }
  }

  const filtered = skills.filter((skill) => skill.name?.toLowerCase().includes(keyword.toLowerCase()))
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const currentPage = Math.min(page, Math.max(0, totalPages - 1))
  const paginated = filtered.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE)

  return (
    <div className="admin-page workspace-page">
      <PageHeader
        eyebrow="Quản trị hệ thống"
        title="Quản lý kỹ năng"
        description="Danh mục kỹ năng dùng trong hồ sơ ứng viên và tin tuyển dụng."
        action={
          <button type="button" className="btn-primary" onClick={() => handleOpenModal()} disabled={loading}>
            <Plus size={16} aria-hidden="true" /> Thêm kỹ năng
          </button>
        }
      />

      {message.text && !isModalOpen && (
        <p className="admin-feedback" role={message.type === 'error' ? 'alert' : 'status'}>{message.text}</p>
      )}

      <div className="card admin-filterbar">
        <label className="admin-search max-w-md">
          <span className="admin-field-label">Tìm kiếm kỹ năng</span>
          <span className="relative block">
            <Search size={16} className="admin-search-icon" aria-hidden="true" />
            <input className="input" value={keyword} placeholder="Tên kỹ năng"
              onChange={(event) => { setKeyword(event.target.value); setPage(0) }} />
          </span>
        </label>
        {!loading && <p className="admin-result-count">{filtered.length.toLocaleString('vi-VN')} kỹ năng</p>}
      </div>

      <div className="card overflow-hidden" aria-busy={loading}>
        {loading ? (
          <p className="admin-state" role="status">Đang tải danh sách kỹ năng…</p>
        ) : paginated.length > 0 ? (
          <ul className="admin-skill-grid">
            {paginated.map((skill) => (
              <li key={skill.id}>
                <Code2 size={16} className="shrink-0 text-muted" aria-hidden="true" />
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{skill.name}</span>
                <button type="button" aria-label={`Sửa kỹ năng: ${skill.name}`}
                  onClick={() => handleOpenModal(skill)} className="admin-icon-action" title="Sửa">
                  <Edit2 size={16} aria-hidden="true" />
                </button>
                <button type="button" aria-label={`Xóa kỹ năng: ${skill.name}`}
                  onClick={() => setDeleteTarget(skill)} className="admin-icon-action" data-action="delete" title="Xóa">
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="admin-state">{keyword ? `Không tìm thấy kỹ năng “${keyword}”.` : 'Chưa có kỹ năng.'}</p>
        )}
        {totalPages > 1 && !loading && (
          <Pagination page={currentPage} totalPages={totalPages} totalElements={filtered.length}
            pageSize={PAGE_SIZE} onPageChange={setPage} />
        )}
      </div>

      {deleteTarget && (
        <DeleteDialog title="Xóa kỹ năng" onClose={() => setDeleteTarget(null)}
          onConfirm={() => handleDelete(deleteTarget.id)}>
          Kỹ năng “{deleteTarget.name}” sẽ bị xóa khỏi danh mục.
        </DeleteDialog>
      )}

      {isModalOpen && (
        <DashboardDialog labelledBy="admin-skill-title" onClose={() => setIsModalOpen(false)}>
          <div className="w-sm max-w-full space-y-4 p-4 sm:p-6">
            <div className="flex items-center justify-between border-b pb-3">
              <h2 id="admin-skill-title" className="text-xl font-bold text-ink">
                {editingSkill ? 'Sửa kỹ năng' : 'Thêm kỹ năng mới'}
              </h2>
              <button type="button" aria-label="Đóng" className="admin-icon-action" onClick={() => setIsModalOpen(false)}>
                <X size={20} className="text-slate-400" />
              </button>
            </div>

            {message.type === 'error' && message.text && (
              <p className="admin-feedback" role="alert">{message.text}</p>
            )}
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
