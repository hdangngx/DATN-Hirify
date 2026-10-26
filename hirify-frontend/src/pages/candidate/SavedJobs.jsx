import { Bookmark } from 'lucide-react'
import { useEffect, useState } from 'react'
import PageHeader from '../../components/PageHeader'
import JobCard from '../../components/JobCard'
import publicJobService from '../../services/publicJobService'
import { getSavedJobIds } from '../../utils/candidateData'

export default function SavedJobs() {
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    loadJobs()
    const refresh = () => loadJobs()
    window.addEventListener('hirify:saved-jobs-changed', refresh)
    return () => window.removeEventListener('hirify:saved-jobs-changed', refresh)
  }, [])

  async function loadJobs() {
    const ids = getSavedJobIds()
    if (ids.length === 0) {
      setJobs([])
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setError('')
      const results = await Promise.allSettled(
        ids.map((id) => publicJobService.getJobById(id))
      )
      setJobs(
        results
          .filter((result) => result.status === 'fulfilled' && result.value)
          .map((result) => result.value)
      )
    } catch {
      setError('Không thể tải danh sách việc làm đã lưu.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Danh sách cá nhân"
        title="Việc làm đã lưu"
        description="Danh sách ID được lưu trên trình duyệt; thông tin việc làm luôn được tải lại từ backend."
      />

      {error && <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</div>}

      {loading ? (
        <div className="card p-8 text-muted">Đang tải việc làm đã lưu...</div>
      ) : jobs.length > 0 ? (
        <div className="grid gap-5 xl:grid-cols-2">
          {jobs.map((job) => (
            <JobCard key={job.id} job={job} isSaved={true} />
          ))}
        </div>
      ) : (
        <div className="card p-12 text-center">
          <Bookmark size={30} className="mx-auto text-jade-600" />
          <h2 className="mt-4 text-xl font-semibold">Chưa có việc làm đã lưu</h2>
          <p className="mt-2 text-muted">Bạn có thể lưu việc từ danh sách hoặc trang chi tiết việc làm.</p>
        </div>
      )}
    </div>
  )
}