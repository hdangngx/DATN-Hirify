import { Code2, Edit2, Plus, Search, Trash2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import DashboardDialog from '../../components/DashboardDialog'
import EmptyState from '../../components/EmptyState'
import PageHeader from '../../components/PageHeader'
import Pagination from '../../components/Pagination'
import adminApi from '../../services/adminApi'
import DeleteDialog from './DeleteDialog'
import './admin-pages.css'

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
      setSkills(
        Array.isArray(data) ? data : Array.isArray(data?.content) ? data.content : []
      )
    } catch {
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
    } catch {
      setMessage({
        type: 'error',
        text: 'Không thể xóa kỹ năng đang được ứng viên hoặc công việc sử dụng.',
      })
    }
  }

  const filtered = skills.filter((skill) =>
    skill.name?.toLowerCase().includes(keyword.toLowerCase())
  )
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const currentPage = Math.min(page, Math.max(0, totalPages - 1))
  const paginated = filtered.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE)

  return (
    <div className="admin-page admin-workspace workspace-page">
      <PageHeader
        eyebrow="Danh mục hệ thống"
        title="Quản lý kỹ năng"
        description="Danh mục kỹ năng chuẩn hóa dùng trong hồ sơ ứng viên và tin tuyển dụng."
        action={
          <button
            type="button"
            className="btn-primary"
            onClick={() => handleOpenModal()}
            disabled={loading}
          >
            <Plus size={16} aria-hidden="true" /> Thêm kỹ năng
          </button>
        }
      />

      {message.text && !isModalOpen && (
        <p className="admin-feedback" role={message.type === 'error' ? 'alert' : 'status'}>
          {message.text}
        </p>
      )}

      <div className="admin-ui-toolbar admin-ui-enter admin-ui-enter-1">
        <search className="admin-ui-search-box max-w-md">
          <label htmlFor="admin-skill-search" className="sr-only">
            Tìm kiếm kỹ năng
          </label>
          <Search size={15} className="admin-ui-search-icon" aria-hidden="true" />
          <input
            id="admin-skill-search"
            type="search"
            className="input admin-ui-search-input"
            value={keyword}
            placeholder="Tìm theo tên kỹ năng..."
            onChange={(event) => {
              setKeyword(event.target.value)
              setPage(0)
            }}
          />
          {keyword && (
            <button
              type="button"
              onClick={() => {
                setKeyword('')
                setPage(0)
              }}
              aria-label="Xóa từ khóa"
              className="admin-ui-search-clear"
            >
              <X size={15} aria-hidden="true" />
            </button>
          )}
        </search>

        {!loading && (
          <p className="admin-result-count">{filtered.length.toLocaleString('vi-VN')} kỹ năng</p>
        )}
      </div>

      <div className="admin-ui-panel admin-ui-enter admin-ui-enter-2" aria-busy={loading}>
        {loading ? (
          <div className="admin-ui-skill-grid" role="status">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="admin-ui-skel h-12 w-full" />
            ))}
          </div>
        ) : paginated.length > 0 ? (
          <ul className="admin-ui-skill-grid">
            {paginated.map((skill) => (
              <li key={skill.id} className="admin-ui-skill-card">
                <span className="admin-ui-skill-icon" aria-hidden="true">
                  <Code2 size={15} />
                </span>
                <span className="min-w-0 flex-1 text-sm font-semibold text-ink [overflow-wrap:anywhere]">
                  {skill.name}
                </span>
                <button
                  type="button"
                  aria-label={`Sửa kỹ năng: ${skill.name}`}
                  onClick={() => handleOpenModal(skill)}
                  className="admin-icon-action"
                  title="Sửa"
                >
                  <Edit2 size={15} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={`Xóa kỹ năng: ${skill.name}`}
                  onClick={() => setDeleteTarget(skill)}
                  className="admin-icon-action"
                  data-action="delete"
                  title="Xóa"
                >
                  <Trash2 size={15} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="p-6">
            <EmptyState
              title={keyword ? `Không tìm thấy kỹ năng “${keyword}”` : 'Chưa có kỹ năng'}
              description="Thử tìm với từ khóa khác hoặc thêm kỹ năng mới."
            />
          </div>
        )}

        {totalPages > 1 && !loading && (
          <Pagination
            page={currentPage}
            totalPages={totalPages}
            totalElements={filtered.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        )}
      </div>

      {deleteTarget && (
        <DeleteDialog
          title="Xóa kỹ năng"
          onClose={() => setDeleteTarget(null)}
          onConfirm={() => handleDelete(deleteTarget.id)}
        >
          Kỹ năng “{deleteTarget.name}” sẽ bị xóa khỏi danh mục.
        </DeleteDialog>
      )}

      {isModalOpen && (
        <DashboardDialog labelledBy="admin-skill-title" onClose={() => setIsModalOpen(false)}>
          <div className="w-sm max-w-full overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#e5ebe1] bg-[#fafaf6] p-5">
              <h2 id="admin-skill-title" className="text-lg font-bold text-ink">
                {editingSkill ? 'Sửa kỹ năng' : 'Thêm kỹ năng mới'}
              </h2>
              <button
                type="button"
                aria-label="Đóng"
                className="admin-icon-action"
                onClick={() => setIsModalOpen(false)}
              >
                <X size={19} aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-5">
              {message.type === 'error' && message.text && (
                <p className="admin-feedback" role="alert">
                  {message.text}
                </p>
              )}
              <div>
                <label htmlFor="admin-skill-name" className="label">
                  Tên kỹ năng *
                </label>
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

              <div className="flex flex-wrap justify-end gap-2.5 border-t border-[#e5ebe1] pt-4">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setIsModalOpen(false)}
                >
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
