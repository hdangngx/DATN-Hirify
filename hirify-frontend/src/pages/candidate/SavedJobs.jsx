import { Bookmark } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import PageHeader from '../../components/PageHeader'
import JobCard from '../../components/JobCard'
import Pagination from '../../components/Pagination'
import publicJobService from '../../services/publicJobService'
import savedJobsApi from '../../services/savedJobsApi'

export default function SavedJobs() {
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [page, setPage] = useState(0)
  const PAGE_SIZE = 6
  const requestId = useRef(0)
  const safePage = Math.min(page, Math.max(0, Math.ceil(jobs.length / PAGE_SIZE) - 1))
  useEffect(() => { if (!loading && safePage !== page) setPage(safePage) }, [loading, safePage, page])

  useEffect(() => {
    loadJobs()
    const refresh = () => loadJobs()
    window.addEventListener('hirify:saved-jobs-changed', refresh)
    return () => { requestId.current++; window.removeEventListener('hirify:saved-jobs-changed', refresh) }
  }, [])

  async function loadJobs() {
    const id = ++requestId.current
    try {
      setLoading(true)
      setError('')
      const ids = await savedJobsApi.getIds({ force: true })
      if (id !== requestId.current) return
      if (ids.length === 0) {
        setJobs([])
        return
      }
      const results = await Promise.allSettled(
        ids.map((id) => publicJobService.getJobById(id))
      )
      const loadedJobs = results
        .filter((result) => result.status === 'fulfilled' && result.value)
        .map((result) => result.value)
      if (id !== requestId.current) return
      setJobs(loadedJobs)
      if (loadedJobs.length < ids.length) setError('Một số việc làm đã lưu không còn có thể xem được.')
    } catch (err) {
      if (id !== requestId.current) return
      setJobs([])
      setError(err?.response?.data?.message || 'Không thể tải danh sách việc làm đã lưu.')
    } finally {
      if (id === requestId.current) setLoading(false)
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Danh sách cá nhân"
        title="Việc làm đã lưu"
        description="Việc làm được lưu theo tài khoản ứng viên và đồng bộ từ backend."
      />

      {error && <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</div>}

      {loading ? (
        <div className="card p-8 text-muted">Đang tải việc làm đã lưu...</div>
      ) : jobs.length > 0 ? (
        <div className="space-y-6">
          <div className="grid gap-5 xl:grid-cols-2">
            {jobs.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE).map((job) => (
              <JobCard key={job.id} job={job} isSaved={true} />
            ))}
          </div>
          {jobs.length > PAGE_SIZE && (
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <Pagination
                page={safePage}
                totalPages={Math.ceil(jobs.length / PAGE_SIZE)}
                totalElements={jobs.length}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
              />
            </div>
          )}
        </div>
      ) : error ? null : (
        <div className="card p-12 text-center">
          <Bookmark size={30} className="mx-auto text-jade-600" />
          <h2 className="mt-4 text-xl font-semibold">Chưa có việc làm đã lưu</h2>
          <p className="mt-2 text-muted">Bạn có thể lưu việc từ danh sách hoặc trang chi tiết việc làm.</p>
        </div>
      )}
    </div>
  )
}