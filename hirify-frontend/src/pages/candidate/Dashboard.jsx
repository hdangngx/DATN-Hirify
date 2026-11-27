import {
  AlertCircle,
  ArrowRight,
  Bot,
  Bookmark,
  BriefcaseBusiness,
  CheckCircle2,
  FileText,
  FolderKanban,
  Search,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import StatusBadge from '../../components/StatusBadge'
import candidateApi from '../../services/candidateApi'
import applicationApi from '../../services/applicationApi'
import { candidateService } from '../../services/candidateService'
import { getProfileChecklist, getProfileCompletion } from '../../utils/candidateData'
import savedJobsApi from '../../services/savedJobsApi'
import { readPage } from '../../utils/dataIntegrity'
import './dashboard-p25a.css'

/* ─── Helpers ─── */
function formatDate(value) {
  if (!value) return '—'
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString('vi-VN')
}

function getInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('')
}

/* ─── Loading Skeleton ─── */
function DashboardSkeleton() {
  return (
    <div className="p25a-dashboard" aria-label="Đang tải tổng quan..." aria-busy="true">
      {/* Welcome skeleton */}
      <div className="p25a-skeleton" style={{ height: 180, marginBottom: 28 }} />

      {/* Stats skeleton */}
      <div className="p25a-stats-grid" style={{ marginBottom: 28 }}>
        {[...Array(4)].map((_, i) => (
          <div key={i} className="p25a-card" style={{ padding: 20, minHeight: 110 }}>
            <div className="p25a-skeleton" style={{ width: 36, height: 36, borderRadius: 10, marginBottom: 14 }} />
            <div className="p25a-skeleton-line" style={{ width: '50%', marginBottom: 10 }} />
            <div className="p25a-skeleton-line" style={{ width: '30%', height: 28 }} />
          </div>
        ))}
      </div>

      {/* Quick actions skeleton */}
      <div className="p25a-actions-row" style={{ marginBottom: 28 }}>
        {[...Array(4)].map((_, i) => (
          <div key={i} className="p25a-card" style={{ padding: 16, minHeight: 80 }}>
            <div className="p25a-skeleton" style={{ width: 32, height: 32, borderRadius: 8, marginBottom: 10 }} />
            <div className="p25a-skeleton-line" style={{ width: '60%' }} />
          </div>
        ))}
      </div>

      {/* Bento skeleton */}
      <div className="p25a-bento">
        <div className="p25a-skeleton" style={{ minHeight: 320, borderRadius: 16 }} />
        <div className="p25a-skeleton" style={{ minHeight: 280, borderRadius: 16 }} />
      </div>
    </div>
  )
}

/* ─── Progress ring ─── */
function ProgressRing({ pct }) {
  return (
    <div className="p25a-welcome-aside">
      <div className="p25a-ring-wrap">
        <svg className="p25a-ring-svg" width="88" height="88" viewBox="0 0 88 88" aria-hidden="true">
          <circle className="p25a-ring-bg" cx="44" cy="44" r="40" />
          <circle
            className="p25a-ring-fill"
            cx="44"
            cy="44"
            r="40"
            style={{ '--p25a-pct': pct }}
          />
        </svg>
        <div className="p25a-ring-label">
          <span>{pct}%</span>
          <small>Hồ sơ</small>
        </div>
      </div>
      <div className="p25a-welcome-aside-label">Mức hoàn thiện</div>
    </div>
  )
}

/* ─── Main Component ─── */
export default function CandidateDashboard() {
  const [profile, setProfile]           = useState(null)
  const [resumes, setResumes] = useState([])
  const [applications, setApplications] = useState([])
  const [recommendations, setRecommendations] = useState([])
  const [savedCount, setSavedCount]     = useState(0)
  const [loading, setLoading]           = useState(true)
  const [error, setError]               = useState('')

  const [applicationTotal, setApplicationTotal] = useState(null)
  const [recommendationStatus, setRecommendationStatus] = useState('loading')
  const requestId = useRef(0)
  const savedRequestId = useRef(0)

  useEffect(() => {
    loadData()
    const handleSaved = async () => {
      const id = ++savedRequestId.current
      try {
        const ids = await savedJobsApi.getIds()
        if (id === savedRequestId.current) setSavedCount(ids.length)
      } catch {
        if (id === savedRequestId.current) setSavedCount(null)
      }
    }
    window.addEventListener('hirify:saved-jobs-changed', handleSaved)
    return () => {
      requestId.current++
      savedRequestId.current++
      window.removeEventListener('hirify:saved-jobs-changed', handleSaved)
    }
  }, [])

  async function loadData() {
    const id = ++requestId.current
    const savedId = ++savedRequestId.current
    setLoading(true)
    setError('')
    setRecommendationStatus('loading')
    setRecommendations([])
    try {
      const [profileData, appPage, savedIds, resumeList] = await Promise.all([
        candidateApi.getProfile(), applicationApi.getMyApplications(0, 5), savedJobsApi.getIds(),
        candidateApi.getMyResumes(),
      ])
      if (id !== requestId.current) return
      const result = readPage(appPage)
      if (!profileData) throw new Error('Không nhận được hồ sơ ứng viên.')
      setProfile(profileData)
      setResumes(resumeList)
      setApplications(result.content)
      setApplicationTotal(result.totalElements)
      if (savedId === savedRequestId.current) setSavedCount(savedIds.length)
      setLoading(false)
    } catch (err) {
      if (id !== requestId.current) return
      setError(err?.response?.data?.message || err.message || 'Không thể tải dữ liệu tổng quan.')
      setLoading(false)
      return
    }
    try {
      const result = readPage(await candidateService.getRecommendedJobs(0, 5))
      if (id !== requestId.current) return
      setRecommendations(result.content.map(item => ({
        ...(item.job || {}), matchScore: item.matchScore ?? null, matchReasons: item.reasons || item.matchReasons || [],
      })))
      setRecommendationStatus('success')
    } catch {
      if (id === requestId.current) setRecommendationStatus('error')
    }
  }

  if (loading) return <DashboardSkeleton />
  if (error) return <div role="alert" className="workspace-page card p-5">{error} <button className="btn-secondary" onClick={loadData}>Thử lại</button></div>

  /* ─── Derived state ─── */
  const completion   = getProfileCompletion(profile, resumes)
  const recent       = applications.slice(0, 5)
  const strongMatches = recommendations.filter((j) => (j.matchScore || 0) >= 50).length
  const firstName    = profile?.fullName?.split(' ').at(-1) || profile?.fullName || 'bạn'
  const missing = getProfileChecklist(profile, resumes)
    .filter(item => !item.done)
    .map(item => item.label)

  /* ─── Quick action definitions ─── */
  const actions = [
    {
      to: '/jobs',
      icon: Search,
      bg: '#e4ede0',
      color: '#2f5235',
      label: 'Tìm việc làm',
      desc: 'Khám phá cơ hội mới',
    },
    {
      to: '/candidate/cv',
      icon: FileText,
      bg: '#e9ede5',
      color: '#3a5e40',
      label: 'Quản lý CV',
      desc: 'Cập nhật hồ sơ ứng tuyển',
    },
    {
      to: '/candidate/recommendations',
      icon: Sparkles,
      bg: '#edf3ea',
      color: '#3c6042',
      label: 'Gợi ý AI',
      desc: recommendationStatus === 'success' ? `${strongMatches} trong 5 gợi ý đầu` : 'Xem gợi ý từ hệ thống',
    },
    {
      to: '/candidate/ai',
      icon: Bot,
      bg: '#f0f5ee',
      color: '#4a7050',
      label: 'Trợ lý AI',
      desc: 'Tư vấn nghề nghiệp',
    },
  ]

  return (
    <div className="p25a-dashboard workspace-page workspace-overview">

      {/* ── Error banner ── */}
      {error && (
        <div className="p25a-error p25a-enter p25a-enter-1" role="alert">
          <div className="p25a-error-icon"><AlertCircle size={16} /></div>
          <span>{error}</span>
          <button className="p25a-error-retry" onClick={loadData}>Thử lại</button>
        </div>
      )}

      {/* ══════════════ WELCOME HERO ══════════════ */}
      <section className="p25a-welcome p25a-enter p25a-enter-1" aria-label="Chào mừng">
        <div className="p25a-welcome-mesh" aria-hidden="true" />
        <div className="p25a-welcome-circle" aria-hidden="true" />
        <div className="p25a-welcome-body">
          <div className="p25a-welcome-eyebrow">
            <span className="p25a-welcome-dot" aria-hidden="true" />
            Không gian nghề nghiệp của bạn
          </div>
          <h1 className="p25a-welcome-title">
            Chào mừng trở lại,{' '}
            <span>{firstName}</span>
          </h1>
          <p className="p25a-welcome-sub">
            {applicationTotal > 0
              ? `Bạn đang theo dõi ${applicationTotal} đơn ứng tuyển. Hãy tiếp tục hành trình sự nghiệp của bạn.`
              : 'Hãy bắt đầu hành trình tìm việc của bạn. Hàng trăm cơ hội đang chờ đón.'}
          </p>
          <div className="p25a-welcome-actions">
            <Link viewTransition to="/jobs" className="p25a-btn-primary">
              <Search size={15} />
              Tìm việc ngay
            </Link>
            <Link viewTransition to="/candidate/applications" className="p25a-btn-ghost">
              <FolderKanban size={14} />
              Đơn ứng tuyển
            </Link>
          </div>
        </div>
        <ProgressRing pct={completion} />
      </section>

      {/* ══════════════ STAT CARDS ══════════════ */}
      <div className="p25a-stats-grid" role="list" aria-label="Thống kê tổng quan">

        <article
          className="p25a-stat p25a-stat-applications p25a-enter p25a-enter-2"
          role="listitem"
          style={{ '--p25a-anim-delay': '90ms' }}
        >
          <div className="p25a-stat-icon" aria-hidden="true">
            <FolderKanban size={18} strokeWidth={1.8} />
          </div>
          <div className="p25a-stat-value">{applicationTotal ?? '—'}</div>
          <div className="p25a-stat-label">Đã ứng tuyển</div>
          <div className="p25a-stat-hint">Tổng số đơn ứng tuyển</div>
        </article>

        <article
          className="p25a-stat p25a-stat-saved p25a-enter p25a-enter-2"
          role="listitem"
          style={{ '--p25a-anim-delay': '130ms' }}
        >
          <div className="p25a-stat-icon" aria-hidden="true">
            <Bookmark size={18} strokeWidth={1.8} />
          </div>
          <div className="p25a-stat-value">{savedCount ?? '—'}</div>
          <div className="p25a-stat-label">Việc đã lưu</div>
          <div className="p25a-stat-hint">Đồng bộ theo tài khoản</div>
        </article>

        <article
          className="p25a-stat p25a-stat-matches p25a-enter p25a-enter-2"
          role="listitem"
          style={{ '--p25a-anim-delay': '170ms' }}
        >
          <div className="p25a-stat-icon" aria-hidden="true">
            <Sparkles size={18} strokeWidth={1.8} />
          </div>
          <div className="p25a-stat-value">{recommendationStatus === 'success' ? strongMatches : '—'}</div>
          <div className="p25a-stat-label">Khớp cao &ge; 50%</div>
          <div className="p25a-stat-hint">Trong tối đa 5 gợi ý đầu</div>
        </article>

        <article
          className="p25a-stat p25a-stat-completion p25a-enter p25a-enter-2"
          role="listitem"
          style={{ '--p25a-anim-delay': '210ms' }}
        >
          <div className="p25a-stat-icon" aria-hidden="true">
            <TrendingUp size={18} strokeWidth={1.8} />
          </div>
          <div className="p25a-stat-value">{completion}%</div>
          <div className="p25a-stat-label">Hồ sơ hoàn thiện</div>
          <div className="p25a-stat-hint">
            {missing.length ? `Còn thiếu ${missing.length} mục` : 'Thông tin chính đầy đủ'}
          </div>
        </article>
      </div>

      {/* ══════════════ QUICK ACTIONS ══════════════ */}
      <nav className="p25a-actions-row p25a-enter p25a-enter-3" aria-label="Hành động nhanh">
        {actions.map((a, i) => (
          <Link
            key={a.to}
            viewTransition
            to={a.to}
            className="p25a-action-card"
            style={{ '--p25a-action-bg': a.bg, '--p25a-action-color': a.color }}
          >
            <div className="p25a-action-icon" aria-hidden="true">
              <a.icon size={16} strokeWidth={1.8} />
            </div>
            <div>
              <div className="p25a-action-label">{a.label}</div>
              <div className="p25a-action-desc">{a.desc}</div>
            </div>
          </Link>
        ))}
      </nav>

      {/* ══════════════ BENTO GRID ══════════════ */}
      <div className="p25a-bento">

        {/* ── Applications table ── */}
        <section className="p25a-card p25a-apps-card p25a-enter p25a-enter-4" aria-labelledby="p25a-apps-title">
          <div className="p25a-card-head">
            <div>
              <h2 id="p25a-apps-title" className="p25a-card-title">Ứng tuyển gần đây</h2>
              <p className="p25a-card-sub">Trạng thái các hồ sơ bạn đã nộp</p>
            </div>
            <Link viewTransition to="/candidate/applications" className="p25a-view-all">
              Xem tất cả <ArrowRight size={13} />
            </Link>
          </div>

          {recent.length > 0 ? (
            <div className="p25a-apps-scroll" tabIndex={0} role="region" aria-label="Danh sách ứng tuyển">
              <table className="p25a-apps-table">
                <thead>
                  <tr>
                    <th scope="col">Vị trí &amp; Công ty</th>
                    <th scope="col">Ngày nộp</th>
                    <th scope="col">Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((app) => (
                    <tr key={app.id}>
                      <td>
                        <div className="p25a-app-title">{app.jobTitle}</div>
                        <div className="p25a-app-company">{app.companyName}</div>
                      </td>
                      <td><span className="p25a-app-date">{formatDate(app.appliedAt)}</span></td>
                      <td><StatusBadge status={app.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p25a-empty" role="status">
              <div className="p25a-empty-icon" aria-hidden="true">
                <FolderKanban size={22} strokeWidth={1.5} />
              </div>
              <p className="p25a-empty-title">Chưa có đơn ứng tuyển</p>
              <p className="p25a-empty-desc">Tìm việc phù hợp và bắt đầu ứng tuyển ngay.</p>
              <Link viewTransition to="/jobs" className="p25a-empty-link">
                <Search size={13} /> Tìm việc ngay
              </Link>
            </div>
          )}
        </section>

        {/* ── Sidebar ── */}
        <div className="p25a-sidebar">

          {/* Profile completion card */}
          <section
            className="p25a-card p25a-profile-card p25a-enter p25a-enter-5"
            aria-labelledby="p25a-profile-title"
          >
            <div className="p25a-profile-head">
              <div className="p25a-profile-badge" aria-hidden="true">
                <FileText size={16} strokeWidth={1.6} />
              </div>
              <div>
                <div className="p25a-profile-badge-label">Hồ sơ nghề nghiệp</div>
                <h2 id="p25a-profile-title" className="p25a-profile-badge-title">Mức hoàn thiện</h2>
              </div>
            </div>

            <p className="p25a-profile-desc">
              {missing.length
                ? `Bổ sung ${missing.slice(0, 2).join(', ').toLowerCase()} để hoàn thiện hồ sơ.`
                : 'Hồ sơ của bạn đã đầy đủ. Hãy xem gợi ý AI.'}
            </p>

            <div className="p25a-progress-bar-wrap" role="meter" aria-valuenow={completion} aria-label="Mức hoàn thiện hồ sơ">
              <div className="p25a-progress-bar-row">
                <span>Hoàn thiện</span>
                <strong>{completion}/100</strong>
              </div>
              <div className="p25a-progress-track">
                <div
                  className="p25a-progress-fill"
                  style={{ '--p25a-width': `${completion}%` }}
                />
              </div>
            </div>

            {missing.length > 0 ? (
              <ul className="p25a-missing-list" aria-label="Thông tin còn thiếu">
                {missing.map((m) => (
                  <li key={m} className="p25a-missing-item">
                    <span className="p25a-missing-dot" aria-hidden="true" />
                    {m}
                  </li>
                ))}
              </ul>
            ) : (
              <div className="p25a-profile-all-good" role="status">
                <CheckCircle2 size={14} /> Thông tin chính đã đầy đủ
              </div>
            )}

            <Link viewTransition to="/candidate/profile" className="p25a-profile-link">
              Cập nhật hồ sơ <ArrowRight size={13} />
            </Link>
          </section>

          {/* AI Recommendations card */}
          {recommendationStatus !== 'success' && <div role="status" className="p25a-card">{recommendationStatus === 'loading' ? 'Đang tải gợi ý...' : 'Không thể tải gợi ý. Điểm phù hợp chưa có.'} {recommendationStatus === 'error' && <button className="btn-secondary" onClick={loadData}>Thử lại</button>}</div>}
          {recommendationStatus === 'success' && recommendations.length === 0 && <div className="p25a-card" role="status">Chưa có gợi ý việc làm.</div>}
          {recommendations.length > 0 && (
            <section
              className="p25a-card p25a-rec-card p25a-enter p25a-enter-6"
              aria-labelledby="p25a-rec-title"
            >
              <div className="p25a-card-head" style={{ marginBottom: 0 }}>
                <div>
                  <h2 id="p25a-rec-title" className="p25a-card-title">Gợi ý nổi bật</h2>
                  <p className="p25a-card-sub">Tính từ hồ sơ &amp; AI</p>
                </div>
                <Link viewTransition to="/candidate/recommendations" className="p25a-view-all">
                  Xem thêm <ArrowRight size={13} />
                </Link>
              </div>

              <ul className="p25a-rec-list" aria-label="Gợi ý việc làm nổi bật">
                {recommendations.slice(0, 4).map((job) => {
                  const logoInitials = getInitials(
                    job.company?.name || job.companyName || '?',
                  )
                  return (
                    <li key={job.id}>
                      <Link
                        viewTransition
                        to={`/jobs/${job.id}`}
                        className="p25a-rec-item"
                        aria-label={`${job.title} tại ${job.company?.name || job.companyName}`}
                      >
                        <div className="p25a-rec-logo" aria-hidden="true">
                          {job.company?.logoUrl ? (
                            <img src={job.company.logoUrl} alt="" />
                          ) : (
                            logoInitials
                          )}
                        </div>
                        <div className="p25a-rec-body">
                          <div className="p25a-rec-title">{job.title}</div>
                          <div className="p25a-rec-company">
                            {job.company?.name || job.companyName}
                          </div>
                          {job.matchScore != null && (
                            <div className="p25a-match-badge" aria-label={`Khớp ${job.matchScore}%`}>
                              <Sparkles size={9} />
                              {job.matchScore}% phù hợp
                            </div>
                          )}
                        </div>
                      </Link>
                    </li>
                  )
                })}
              </ul>

              <Link viewTransition to="/candidate/recommendations" className="p25a-profile-link" style={{ marginTop: 2 }}>
                Xem tất cả gợi ý <ArrowRight size={13} />
              </Link>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
