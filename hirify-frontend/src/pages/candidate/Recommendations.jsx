import { BrainCircuit, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import JobCard from '../../components/JobCard'
import PageHeader from '../../components/PageHeader'
import candidateApi from '../../services/candidateApi'
import publicJobService from '../../services/publicJobService'
import { buildRecommendations } from '../../utils/candidateData'

export default function Recommendations() {
  const [profile, setProfile] = useState(null)
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => { loadData() }, [])

  async function loadData() {
    try {
      setLoading(true)
      setError('')
      const [profileData, jobPage] = await Promise.all([
        candidateApi.getProfile(),
        publicJobService.getJobs({ page: 0, size: 100 }),
      ])
      setProfile(profileData)
      setJobs(buildRecommendations(profileData, jobPage?.content || []).slice(0, 20))
    } catch (err) {
      setError(err?.response?.data?.message || 'Không thể tạo danh sách gợi ý.')
    } finally {
      setLoading(false)
    }
  }

  const skillNames = (profile?.skills || []).map((skill) => skill.name).filter(Boolean)

  return (
    <div>
      <PageHeader
        eyebrow="Matching"
        title="Việc làm gợi ý cho bạn"
        description="Điểm phù hợp được tính trực tiếp từ hồ sơ của bạn và các tin tuyển dụng thật đang PUBLISHED."
      />

      <div className="mb-6 rounded-xl border border-jade-100 bg-jade-50 p-5">
        <div className="flex gap-4">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-jade-700"><BrainCircuit size={21} /></div>
          <div>
            <h3 className="text-lg font-semibold text-jade-900">Dữ liệu đang dùng để matching</h3>
            <p className="mt-1 text-base leading-6 text-jade-800/80">
              {skillNames.length > 0
                ? `Kỹ năng: ${skillNames.join(', ')}. Địa điểm: ${profile?.location || 'chưa cập nhật'}.`
                : 'Hồ sơ chưa có kỹ năng. Hãy cập nhật hồ sơ để điểm phù hợp có ý nghĩa hơn.'}
            </p>
          </div>
        </div>
      </div>

      {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</div>}
      {loading && <div className="card p-8 text-muted">Đang phân tích dữ liệu việc làm...</div>}

      {!loading && !error && (
        <div className="grid gap-5 xl:grid-cols-2">
          {jobs.map((job) => <JobCard key={job.id} job={job} showMatch />)}
          {jobs.length === 0 && <div className="card p-10 text-center text-muted xl:col-span-2">Hiện chưa có việc làm PUBLISHED để gợi ý.</div>}
        </div>
      )}

      <div className="mt-6 flex items-center justify-center gap-2 text-sm text-slate-400">
        <Sparkles size={14} /> Không dùng dữ liệu mẫu. Điểm được tính lại mỗi lần mở trang.
      </div>
    </div>
  )
}
