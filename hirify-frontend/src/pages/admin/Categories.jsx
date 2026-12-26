import { Info, Search, Tags, X, ArrowUpRight } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import EmptyState from '../../components/EmptyState'
import PageHeader from '../../components/PageHeader'
import adminApi from '../../services/adminApi'
import './admin-pages.css'

export default function AdminCategories() {
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [keyword, setKeyword] = useState('')

  useEffect(() => {
    let active = true
    adminApi
      .getCategories()
      .then((data) => {
        if (active) setCategories(Array.isArray(data) ? data : [])
      })
      .catch((err) => {
        if (active) setError(err?.response?.data?.message || 'Không thể tải danh sách ngành nghề.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase()
    const list = !q
      ? categories
      : categories.filter(
          (c) =>
            (c.label || '').toLowerCase().includes(q) || (c.code || '').toLowerCase().includes(q)
        )
    return [...list].sort((a, b) => Number(b.publishedJobs || 0) - Number(a.publishedJobs || 0))
  }, [categories, keyword])

  const totalJobs = useMemo(
    () => categories.reduce((sum, c) => sum + Number(c.publishedJobs || 0), 0),
    [categories]
  )

  return (
    <div className="admin-page admin-workspace workspace-page">
      <PageHeader
        eyebrow="Danh mục hệ thống"
        title="Danh mục ngành nghề"
        description="Theo dõi cơ cấu ngành nghề và số tin tuyển dụng đang hoạt động."
        action={
          <Link to="/admin/skills" viewTransition className="btn-secondary">
            Quản lý kỹ năng
          </Link>
        }
      />

      <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-[#d6e2d2] bg-[#f1f5ee] px-4 py-3 text-sm text-[#2f4533]">
        <Info size={16} className="shrink-0 text-[#2f5235]" aria-hidden="true" />
        <span>
          Danh mục ngành nghề được đồng bộ từ cấu hình hệ thống (chế độ chỉ đọc).{' '}
          <Link className="font-semibold underline" to="/admin/skills">
            Chuyển sang quản lý kỹ năng
          </Link>
        </span>
      </div>

      {error && (
        <div className="admin-feedback" role="alert">
          {error}
        </div>
      )}

      <div className="admin-ui-toolbar admin-ui-enter admin-ui-enter-1">
        <search className="admin-ui-search-box max-w-md">
          <label htmlFor="admin-category-search" className="sr-only">
            Tìm ngành nghề
          </label>
          <Search size={15} className="admin-ui-search-icon" aria-hidden="true" />
          <input
            id="admin-category-search"
            type="search"
            className="input admin-ui-search-input"
            placeholder="Tìm theo mã hoặc tên ngành..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
          {keyword && (
            <button
              type="button"
              onClick={() => setKeyword('')}
              aria-label="Xóa từ khóa"
              className="admin-ui-search-clear"
            >
              <X size={15} aria-hidden="true" />
            </button>
          )}
        </search>

        {!loading && (
          <span className="admin-result-count">
            {filtered.length.toLocaleString('vi-VN')} ngành nghề · Tổng: {totalJobs.toLocaleString('vi-VN')} tin
          </span>
        )}
      </div>

      <div className="admin-ui-panel admin-table-frame admin-ui-enter admin-ui-enter-2">
        {loading ? (
          <div className="space-y-3 p-5" role="status">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="admin-ui-skel h-11 w-full" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="Chưa có danh mục phù hợp"
              description={
                error
                  ? 'Không thể hiển thị dữ liệu ngành nghề.'
                  : 'Thử thay đổi từ khóa tìm kiếm.'
              }
            />
          </div>
        ) : (
          <>
            <p className="admin-table-hint">Cuộn ngang để xem thêm cột và thao tác.</p>
            <div className="dashboard-scroll" tabIndex={0} role="region" aria-label="Danh sách ngành nghề">
              <table
                role="table"
                className="admin-table admin-table--categories w-full min-w-[480px] text-left"
              >
                <thead role="rowgroup">
                  <tr role="row">
                    <th role="columnheader" scope="col">Mã ngành</th>
                    <th role="columnheader" scope="col">Tên ngành nghề</th>
                    <th role="columnheader" scope="col">Mật độ tin tuyển dụng</th>
                    <th role="columnheader" scope="col" className="text-right">Tin đang tuyển</th>
                  </tr>
                </thead>
                <tbody role="rowgroup">
                  {filtered.map((item, index) => {
                    const count = Number(item.publishedJobs || 0)
                    const pct = totalJobs > 0 ? (count / totalJobs) * 100 : 0
                    const pctText = totalJobs > 0 ? `${(Math.round(pct * 10) / 10).toFixed(1)}%` : '0%'
                    return (
                      <tr role="row" key={item.code || item.id || index}>
                        <td role="cell" className="font-mono text-xs text-muted">
                          <span className="admin-cell-label" aria-hidden="true">Mã ngành</span>
                          <div>{item.code}</div>
                        </td>
                        <th role="rowheader" scope="row" data-primary>
                          <span className="inline-flex items-center gap-2 font-semibold text-ink">
                            <Tags size={14} className="text-jade-700" aria-hidden="true" />
                            {item.label}
                          </span>
                        </th>
                        <td role="cell">
                          <span className="admin-cell-label" aria-hidden="true">Mật độ</span>
                          <div className="flex items-center gap-3">
                            <div className="admin-ui-trust-track flex-1 max-w-[200px]" aria-hidden="true">
                              <div
                                className="admin-ui-trust-fill is-safe"
                                style={{ width: `${Math.max(count > 0 ? 5 : 0, Math.round(pct))}%` }}
                              />
                            </div>
                            <span className="text-xs font-semibold text-slate-600 min-w-10">
                              {pctText}
                            </span>
                          </div>
                        </td>
                        <td role="cell" className="text-right font-semibold tabular-nums">
                          <span className="admin-cell-label" aria-hidden="true">Tin đang tuyển</span>
                          <Link
                            to={`/admin/jobs?keyword=${encodeURIComponent(item.label)}`}
                            viewTransition
                            className="inline-flex items-center gap-1 text-jade-700 hover:text-jade-900 hover:underline"
                            title={`Xem các tin tuyển dụng ngành ${item.label}`}
                          >
                            <span>{count.toLocaleString('vi-VN')}</span>
                            <ArrowUpRight size={13} className="opacity-70" />
                          </Link>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
