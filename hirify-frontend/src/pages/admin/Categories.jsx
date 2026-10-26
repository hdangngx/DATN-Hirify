import { Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import PageHeader from '../../components/PageHeader'
import adminApi from '../../services/adminApi'

export default function AdminCategories() {
  const [skills, setSkills] = useState([])
  const [loading, setLoading] = useState(true)
  const [newSkillName, setNewSkillName] = useState('')
  const [message, setMessage] = useState({ type: '', text: '' })

  useEffect(() => {
    fetchSkills()
  }, [])

  async function fetchSkills() {
    try {
      setLoading(true)
      const data = await adminApi.getSkills()
      setSkills(Array.isArray(data) ? data : [])
    } catch (err) {
      setMessage({
        type: 'error',
        text: err?.response?.data?.message || 'Không thể tải danh sách kỹ năng / danh mục từ hệ thống.',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleCreateSkill = async (e) => {
    e.preventDefault()
    if (!newSkillName.trim()) return
    try {
      await adminApi.createSkill({ name: newSkillName.trim() })
      setNewSkillName('')
      setMessage({ type: 'success', text: 'Thêm kỹ năng mới thành công.' })
      fetchSkills()
    } catch (err) {
      setMessage({
        type: 'error',
        text: err?.response?.data?.message || 'Không thể thêm kỹ năng mới.',
      })
    }
  }

  const handleDeleteSkill = async (id) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa kỹ năng này?')) return
    try {
      await adminApi.deleteSkill(id)
      setMessage({ type: 'success', text: 'Xóa kỹ năng thành công.' })
      fetchSkills()
    } catch (err) {
      setMessage({
        type: 'error',
        text: err?.response?.data?.message || 'Không thể xóa kỹ năng đang được liên kết trong hệ thống.',
      })
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Quản trị hệ thống"
        title="Quản lý Danh mục & Kỹ năng"
        description="Quản lý tập kỹ năng ngành nghề hiển thị cho Ứng viên và Nhà tuyển dụng."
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

      <form onSubmit={handleCreateSkill} className="card p-4 flex gap-3 items-center">
        <input
          type="text"
          placeholder="Nhập tên kỹ năng / danh mục mới..."
          value={newSkillName}
          onChange={(e) => setNewSkillName(e.target.value)}
          className="flex-1 rounded-lg border border-slate-300 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          <Plus size={16} /> Thêm mới
        </button>
      </form>

      <div className="card overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-500">Đang tải danh sách...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b text-slate-700 font-semibold">
                <tr>
                  <th className="p-4">ID</th>
                  <th className="p-4">Tên Kỹ năng / Danh mục</th>
                  <th className="p-4 text-right">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y text-slate-600">
                {skills.length === 0 ? (
                  <tr>
                    <td colSpan="3" className="p-6 text-center text-slate-500">
                      Chưa có kỹ năng nào trong cơ sở dữ liệu.
                    </td>
                  </tr>
                ) : (
                  skills.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="p-4 font-medium">{item.id}</td>
                      <td className="p-4 font-semibold text-ink">{item.name}</td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => handleDeleteSkill(item.id)}
                          className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 size={14} /> Xóa
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}