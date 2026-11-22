import { Bot, BriefcaseBusiness, FileText, FolderKanban, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import PageHeader from '../../components/PageHeader'
import StatCard from '../../components/StatCard'
import StatusBadge from '../../components/StatusBadge'
import JobCard from '../../components/JobCard'
import { useAuth } from '../../context/AuthContext'
import candidateApi from '../../services/candidateApi'
import applicationApi from '../../services/applicationApi'
import publicJobService from '../../services/publicJobService'
import { candidateService } from '../../services/candidateService'
import { buildRecommendations, getProfileCompletion } from '../../utils/candidateData'
import savedJobsApi from '../../services/savedJobsApi'

export default function CandidateDashboard() {
  const { user } = useAuth()
  const [profile, setProfile] = useState(null)
  const [applications, setApplications] = useState([])
  const [recommendations, setRecommendations] = useState([])
  const [savedCount, setSavedCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    loadData()
    const handleSavedJobsChange = () => {
      savedJobsApi.getIds().then(ids => setSavedCount(ids.length)).catch(() => setSavedCount(0))
    }
    window.addEventListener('hirify:saved-jobs-changed', handleSavedJobsChange)
    return () => window.removeEventListener('hirify:saved-jobs-changed', handleSavedJobsChange)
  }, [])

  async function loadData() {
    try {
      setLoading(true)
      setError('')

      // 1. Tải trước thông tin cốt lõi (Hồ sơ, Đơn ứng tuyển, Tin tuyển dụng) để giao diện hiển thị ngay lập tức
      const [profileData, appPage, jobPage] = await Promise.all([
        candidateApi.getProfile().catch(() => null),
        applicationApi.getMyApplications(0, 20).catch(() => null),
        publicJobService.getJobs({ page: 0, size: 100 }).catch(() => null),
      ])

      setProfile(profileData)
      setApplications(appPage?.content || (Array.isArray(appPage) ? appPage : []))
      
      // Đồng bộ số lượng việc đã lưu
      savedJobsApi.getIds().then(ids => setSavedCount(ids.length)).catch(() => setSavedCount(0))

      // Mở khóa giao diện ngay lập tức cho người dùng
      setLoading(false)

      // 2. Tải danh sách gợi ý AI song song (không chặn luồng hiển thị của Dashboard)
      try {
        const aiRecData = await candidateService.getRecommendedJobs(0, 5)
        const rawAiContent = aiRecData?.content || aiRecData?.data?.content || (Array.isArray(aiRecData) ? aiRecData : null)

        if (Array.isArray(rawAiContent) && rawAiContent.length > 0) {
          const mappedAiJobs = rawAiContent.map((item) => {
            const job = item.job || {}
            return {
              ...job,
              matchScore: item.matchScore ?? 0,
              matchReasons: item.reasons || item.matchReasons || [],
              skillMatchScore: item.skillMatchScore,
              locationMatchScore: item.locationMatchScore,
              experienceMatchScore: item.experienceMatchScore,
              titleCategoryMatchScore: item.titleCategoryMatchScore,
            }
          })
          setRecommendations(mappedAiJobs.slice(0, 5))
        } else {
          setRecommendations(buildRecommendations(profileData, jobPage?.content || []).slice(0, 5))
        }
      } catch {
        // Fallback thuật toán heuristic nhanh nếu kết nối AI bận
        setRecommendations(buildRecommendations(profileData, jobPage?.content || []).slice(0, 5))
      }

    } catch (err) {
      setError(err?.response?.data?.message || 'Không thể tải dữ liệu tổng quan.')
      setLoading(false)
    }
  }

  if (loading) return <div className="card p-8 text-muted">Đang tải dữ liệu...</div>

  const completion = getProfileCompletion(profile)
  const recent = applications.slice(0, 5)
  const strongMatches = recommendations.filter((job) => (job.matchScore || 0) >= 50).length
  const missing = [
    !profile?.headline && 'tiêu đề nghề nghiệp',
    !profile?.summary && 'giới thiệu bản thân',
    !profile?.location && 'địa điểm',
    !(profile?.skills || []).length && 'kỹ năng',
  ].filter(Boolean)

  return (
    <div>
      <PageHeader
        eyebrow="Ứng viên"
        title={`Chào ${profile?.fullName || user?.name || 'bạn'}`}
        description="Tổng quan này được tính từ hồ sơ, đơn ứng tuyển và việc làm thật trong hệ thống."
        action={<Link viewTransition to="/jobs" className="btn-primary">Tìm việc ngay</Link>}
      />

      {error && <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</div>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={FileText}
          label="Độ hoàn thiện hồ sơ"
          value={`${completion}%`}
          hint={missing.length ? `Còn thiếu: ${missing[0]}` : 'Thông tin chính đã đầy đủ'}
        />
        <StatCard
          icon={FolderKanban}
          label="Đã ứng tuyển"
          value={String(applications.length)}
          hint="Theo dữ liệu ứng tuyển hiện tại"
        />
        <StatCard
          icon={BriefcaseBusiness}
          label="Việc đã lưu"
          value={String(savedCount)}
          hint="Đồng bộ theo tài khoản"
        />
        <StatCard
          icon={Sparkles}
          label="Gợi ý từ 50%"
          value={String(strongMatches)}
          hint="Tính từ hồ sơ và job đang mở"
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,.65fr)]">
        <section className="card min-w-0 p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 id="candidate-recent-title" className="text-lg font-semibold text-ink">Ứng tuyển gần đây</h2>
              <p className="mt-1 text-sm text-muted">Trạng thái mới nhất từ backend.</p>
            </div>
            <Link viewTransition to="/candidate/applications" className="text-base font-semibold text-jade-700">
              Xem tất cả
            </Link>
          </div>

          <div className="dashboard-scroll mt-5" tabIndex={0} role="region" aria-labelledby="candidate-recent-title">
            <table className="w-full min-w-[620px] text-left text-base">
              <thead>
                <tr className="border-b border-[#e7eae4] text-sm text-muted">
                  <th scope="col" className="pb-3 font-medium">Vị trí</th>
                  <th scope="col" className="pb-3 font-medium">Ngày nộp</th>
                  <th scope="col" className="pb-3 font-medium">Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((app) => (
                  <tr key={app.id} className="border-b border-[#f0f2ee] last:border-0">
                    <td className="py-4 pr-4 [overflow-wrap:anywhere]">
                      <p className="font-medium text-ink">{app.jobTitle}</p>
                      <p className="mt-1 text-sm text-muted">{app.companyName}</p>
                    </td>
                    <td className="py-4 text-muted">{formatDate(app.appliedAt)}</td>
                    <td className="py-4"><StatusBadge status={app.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {recent.length === 0 && (
              <p className="py-8 text-center text-muted">Bạn chưa ứng tuyển công việc nào.</p>
            )}
          </div>
        </section>

        <aside className="soft-surface p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-jade-200 text-jade-800">
              <Bot size={19} />
            </span>
            <div>
              <p className="text-sm font-medium text-jade-700">Hồ sơ nghề nghiệp</p>
              <h2 className="text-lg font-semibold text-ink">Gợi ý từ dữ liệu hiện tại</h2>
            </div>
          </div>

          <p className="mt-4 text-base leading-6 text-muted">
            {missing.length
              ? `Bạn nên bổ sung ${missing.join(', ')} để matching chính xác hơn.`
              : 'Các trường hồ sơ chính đã đầy đủ. Bạn có thể xem danh sách gợi ý để so sánh mức phù hợp.'}
          </p>

          <div className="mt-5 rounded-lg bg-white p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted">Mức hoàn thiện hồ sơ</span>
              <strong className="text-ink">{completion}/100</strong>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#e9ede6]">
              <div className="h-full rounded-full bg-jade-600" style={{ width: `${completion}%` }} />
            </div>
          </div>

          <Link viewTransition to="/candidate/profile" className="mt-5 inline-flex text-base font-semibold text-jade-700">
            Cập nhật hồ sơ →
          </Link>
        </aside>
      </div>

      <section className="mt-7">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-ink">Gợi ý nổi bật cho bạn</h2>
            <p className="mt-1 text-sm text-muted">Tính từ hồ sơ hiện tại và các tin tuyển dụng đang mở.</p>
          </div>
          <Link viewTransition to="/candidate/recommendations" className="text-base font-semibold text-jade-700">
            Xem thêm →
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {recommendations.slice(0, 2).map((job) => (
            <JobCard key={job.id} job={job} showMatchDetails={true} />
          ))}
        </div>
      </section>
    </div>
  )
}

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('vi-VN')
}