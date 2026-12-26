import {
  AlertCircle,
  ArrowRight,
  Bot,
  Bookmark,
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
import './candidate-dashboard.css'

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
    <div className="candidate-dashboard" aria-label="Đang tải tổng quan..." aria-busy="true">
      {/* Welcome skeleton */}
      <div className="candidate-dash-skeleton" style={{ height: 180, marginBottom: 28 }} />

      {/* Stats skeleton */}
      <div className="candidate-dash-stats-grid" style={{ marginBottom: 28 }}>
        {[...Array(4)].map((_, i) => (
          <div key={i} className="candidate-dash-card" style={{ padding: 20, minHeight: 110 }}>
            <div className="candidate-dash-skeleton" style={{ width: 36, height: 36, borderRadius: 10, marginBottom: 14 }} />
            <div className="candidate-dash-skeleton-line" style={{ width: '50%', marginBottom: 10 }} />
            <div className="candidate-dash-skeleton-line" style={{ width: '30%', height: 28 }} />
          </div>
        ))}
      </div>

      {/* Quick actions skeleton */}
      <div className="candidate-dash-actions-row" style={{ marginBottom: 28 }}>
        {[...Array(4)].map((_, i) => (
          <div key={i} className="candidate-dash-card" style={{ padding: 16, minHeight: 80 }}>
            <div className="candidate-dash-skeleton" style={{ width: 32, height: 32, borderRadius: 8, marginBottom: 10 }} />
            <div className="candidate-dash-skeleton-line" style={{ width: '60%' }} />
          </div>
        ))}
      </div>

      {/* Bento skeleton */}
      <div className="candidate-dash-bento">
        <div className="candidate-dash-skeleton" style={{ minHeight: 320, borderRadius: 16 }} />
        <div className="candidate-dash-skeleton" style={{ minHeight: 280, borderRadius: 16 }} />
      </div>
    </div>
  )
}

/* ─── Progress ring ─── */
function ProgressRing({ pct }) {
  return (
    <div className="candidate-dash-welcome-aside">
      <div className="candidate-dash-ring-wrap">
        <svg className="candidate-dash-ring-svg" width="88" height="88" viewBox="0 0 88 88" aria-hidden="true">
          <circle className="candidate-dash-ring-bg" cx="44" cy="44" r="40" />
          <circle
            className="candidate-dash-ring-fill"
            cx="44"
            cy="44"
            r="40"
            style={{ '--candidate-dash-pct': pct }}
          />
        </svg>
        <div className="candidate-dash-ring-label">
          <span>{pct}%</span>
          <small>Hồ sơ</small>
        </div>
      </div>
      <div className="candidate-dash-welcome-aside-label">Mức hoàn thiện</div>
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
    <div className="candidate-dashboard workspace-page workspace-overview">

      {/* ── Error banner ── */}
      {error && (
        <div className="candidate-dash-error candidate-dash-enter candidate-dash-enter-1" role="alert">
          <div className="candidate-dash-error-icon"><AlertCircle size={16} /></div>
          <span>{error}</span>
          <button className="candidate-dash-error-retry" onClick={loadData}>Thử lại</button>
        </div>
      )}

      {/* ══════════════ WELCOME HERO ══════════════ */}
      <section className="candidate-dash-welcome candidate-dash-enter candidate-dash-enter-1" aria-label="Chào mừng">
        <div className="candidate-dash-welcome-mesh" aria-hidden="true" />
        <div className="candidate-dash-welcome-circle" aria-hidden="true" />
        <div className="candidate-dash-welcome-body">
          <div className="candidate-dash-welcome-eyebrow">
            <span className="candidate-dash-welcome-dot" aria-hidden="true" />
            Không gian nghề nghiệp của bạn
          </div>
          <h1 className="candidate-dash-welcome-title">
            Chào mừng trở lại,{' '}
            <span>{firstName}</span>
          </h1>
          <p className="candidate-dash-welcome-sub">
            {applicationTotal > 0
              ? `Bạn đang theo dõi ${applicationTotal} đơn ứng tuyển. Hãy tiếp tục hành trình sự nghiệp của bạn.`
              : 'Hãy bắt đầu hành trình tìm việc của bạn. Hàng trăm cơ hội đang chờ đón.'}
          </p>
          <div className="candidate-dash-welcome-actions">
            <Link viewTransition to="/jobs" className="candidate-dash-btn-primary">
              <Search size={15} />
              Tìm việc ngay
            </Link>
            <Link viewTransition to="/candidate/applications" className="candidate-dash-btn-ghost">
              <FolderKanban size={14} />
              Đơn ứng tuyển
            </Link>
          </div>
        </div>
        <ProgressRing pct={completion} />
      </section>

      {/* ══════════════ STAT CARDS ══════════════ */}
      <div className="candidate-dash-stats-grid" role="list" aria-label="Thống kê tổng quan">

        <article
          className="candidate-dash-stat candidate-dash-stat-applications candidate-dash-enter candidate-dash-enter-2"
          role="listitem"
          style={{ '--candidate-dash-anim-delay': '90ms' }}
        >
          <div className="candidate-dash-stat-icon" aria-hidden="true">
            <FolderKanban size={18} strokeWidth={1.8} />
          </div>
          <div className="candidate-dash-stat-value">{applicationTotal ?? '—'}</div>
          <div className="candidate-dash-stat-label">Đã ứng tuyển</div>
          <div className="candidate-dash-stat-hint">Tổng số đơn ứng tuyển</div>
        </article>

        <article
          className="candidate-dash-stat candidate-dash-stat-saved candidate-dash-enter candidate-dash-enter-2"
          role="listitem"
          style={{ '--candidate-dash-anim-delay': '130ms' }}
        >
          <div className="candidate-dash-stat-icon" aria-hidden="true">
            <Bookmark size={18} strokeWidth={1.8} />
          </div>
          <div className="candidate-dash-stat-value">{savedCount ?? '—'}</div>
          <div className="candidate-dash-stat-label">Việc đã lưu</div>
          <div className="candidate-dash-stat-hint">Đồng bộ theo tài khoản</div>
        </article>

        <article
          className="candidate-dash-stat candidate-dash-stat-matches candidate-dash-enter candidate-dash-enter-2"
          role="listitem"
          style={{ '--candidate-dash-anim-delay': '170ms' }}
        >
          <div className="candidate-dash-stat-icon" aria-hidden="true">
            <Sparkles size={18} strokeWidth={1.8} />
          </div>
          <div className="candidate-dash-stat-value">{recommendationStatus === 'success' ? strongMatches : '—'}</div>
          <div className="candidate-dash-stat-label">Khớp cao &ge; 50%</div>
          <div className="candidate-dash-stat-hint">Trong tối đa 5 gợi ý đầu</div>
        </article>

        <article
          className="candidate-dash-stat candidate-dash-stat-completion candidate-dash-enter candidate-dash-enter-2"
          role="listitem"
          style={{ '--candidate-dash-anim-delay': '210ms' }}
        >
          <div className="candidate-dash-stat-icon" aria-hidden="true">
            <TrendingUp size={18} strokeWidth={1.8} />
          </div>
          <div className="candidate-dash-stat-value">{completion}%</div>
          <div className="candidate-dash-stat-label">Hồ sơ hoàn thiện</div>
          <div className="candidate-dash-stat-hint">
            {missing.length ? `Còn thiếu ${missing.length} mục` : 'Thông tin chính đầy đủ'}
          </div>
        </article>
      </div>

      {/* ══════════════ QUICK ACTIONS ══════════════ */}
      <nav className="candidate-dash-actions-row candidate-dash-enter candidate-dash-enter-3" aria-label="Hành động nhanh">
        {actions.map((a, i) => (
          <Link
            key={a.to}
            viewTransition
            to={a.to}
            className="candidate-dash-action-card"
            style={{ '--candidate-dash-action-bg': a.bg, '--candidate-dash-action-color': a.color }}
          >
            <div className="candidate-dash-action-icon" aria-hidden="true">
              <a.icon size={16} strokeWidth={1.8} />
            </div>
            <div>
              <div className="candidate-dash-action-label">{a.label}</div>
              <div className="candidate-dash-action-desc">{a.desc}</div>
            </div>
          </Link>
        ))}
      </nav>

      {/* ══════════════ BENTO GRID ══════════════ */}
      <div className="candidate-dash-bento">

        {/* ── Applications table ── */}
        <section className="candidate-dash-card candidate-dash-apps-card candidate-dash-enter candidate-dash-enter-4" aria-labelledby="candidate-dash-apps-title">
          <div className="candidate-dash-card-head">
            <div>
              <h2 id="candidate-dash-apps-title" className="candidate-dash-card-title">Ứng tuyển gần đây</h2>
              <p className="candidate-dash-card-sub">Trạng thái các hồ sơ bạn đã nộp</p>
            </div>
            <Link viewTransition to="/candidate/applications" className="candidate-dash-view-all">
              Xem tất cả <ArrowRight size={13} />
            </Link>
          </div>

          {recent.length > 0 ? (
            <div className="candidate-dash-apps-scroll" tabIndex={0} role="region" aria-label="Danh sách ứng tuyển">
              <table className="candidate-dash-apps-table">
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
                        <div className="candidate-dash-app-title">{app.jobTitle}</div>
                        <div className="candidate-dash-app-company">{app.companyName}</div>
                      </td>
                      <td><span className="candidate-dash-app-date">{formatDate(app.appliedAt)}</span></td>
                      <td><StatusBadge status={app.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="candidate-dash-empty" role="status">
              <div className="candidate-dash-empty-icon" aria-hidden="true">
                <FolderKanban size={22} strokeWidth={1.5} />
              </div>
              <p className="candidate-dash-empty-title">Chưa có đơn ứng tuyển</p>
              <p className="candidate-dash-empty-desc">Tìm việc phù hợp và bắt đầu ứng tuyển ngay.</p>
              <Link viewTransition to="/jobs" className="candidate-dash-empty-link">
                <Search size={13} /> Tìm việc ngay
              </Link>
            </div>
          )}
        </section>

        {/* ── Sidebar ── */}
        <div className="candidate-dash-sidebar">

          {/* Profile completion card */}
          <section
            className="candidate-dash-card candidate-dash-profile-card candidate-dash-enter candidate-dash-enter-5"
            aria-labelledby="candidate-dash-profile-title"
          >
            <div className="candidate-dash-profile-head">
              <div className="candidate-dash-profile-badge" aria-hidden="true">
                <FileText size={16} strokeWidth={1.6} />
              </div>
              <div>
                <div className="candidate-dash-profile-badge-label">Hồ sơ nghề nghiệp</div>
                <h2 id="candidate-dash-profile-title" className="candidate-dash-profile-badge-title">Mức hoàn thiện</h2>
              </div>
            </div>

            <p className="candidate-dash-profile-desc">
              {missing.length
                ? `Bổ sung ${missing.slice(0, 2).join(', ').toLowerCase()} để hoàn thiện hồ sơ.`
                : 'Hồ sơ của bạn đã đầy đủ. Hãy xem gợi ý AI.'}
            </p>

            <div className="candidate-dash-progress-bar-wrap" role="meter" aria-valuenow={completion} aria-label="Mức hoàn thiện hồ sơ">
              <div className="candidate-dash-progress-bar-row">
                <span>Hoàn thiện</span>
                <strong>{completion}/100</strong>
              </div>
              <div className="candidate-dash-progress-track">
                <div
                  className="candidate-dash-progress-fill"
                  style={{ '--candidate-dash-width': `${completion}%` }}
                />
              </div>
            </div>

            {missing.length > 0 ? (
              <ul className="candidate-dash-missing-list" aria-label="Thông tin còn thiếu">
                {missing.map((m) => (
                  <li key={m} className="candidate-dash-missing-item">
                    <span className="candidate-dash-missing-dot" aria-hidden="true" />
                    {m}
                  </li>
                ))}
              </ul>
            ) : (
              <div className="candidate-dash-profile-all-good" role="status">
                <CheckCircle2 size={14} /> Thông tin chính đã đầy đủ
              </div>
            )}

            <Link viewTransition to="/candidate/profile" className="candidate-dash-profile-link">
              Cập nhật hồ sơ <ArrowRight size={13} />
            </Link>
          </section>

          {/* AI Recommendations card */}
          {recommendationStatus !== 'success' && <div role="status" className="candidate-dash-card">{recommendationStatus === 'loading' ? 'Đang tải gợi ý...' : 'Không thể tải gợi ý. Điểm phù hợp chưa có.'} {recommendationStatus === 'error' && <button className="btn-secondary" onClick={loadData}>Thử lại</button>}</div>}
          {recommendationStatus === 'success' && recommendations.length === 0 && <div className="candidate-dash-card" role="status">Chưa có gợi ý việc làm.</div>}
          {recommendations.length > 0 && (
            <section
              className="candidate-dash-card candidate-dash-rec-card candidate-dash-enter candidate-dash-enter-6"
              aria-labelledby="candidate-dash-rec-title"
            >
              <div className="candidate-dash-card-head" style={{ marginBottom: 0 }}>
                <div>
                  <h2 id="candidate-dash-rec-title" className="candidate-dash-card-title">Gợi ý nổi bật</h2>
                  <p className="candidate-dash-card-sub">Tính từ hồ sơ &amp; AI</p>
                </div>
                <Link viewTransition to="/candidate/recommendations" className="candidate-dash-view-all">
                  Xem thêm <ArrowRight size={13} />
                </Link>
              </div>

              <ul className="candidate-dash-rec-list" aria-label="Gợi ý việc làm nổi bật">
                {recommendations.slice(0, 4).map((job) => {
                  const logoInitials = getInitials(
                    job.company?.name || job.companyName || '?',
                  )
                  return (
                    <li key={job.id}>
                      <Link
                        viewTransition
                        to={`/jobs/${job.id}`}
                        className="candidate-dash-rec-item"
                        aria-label={`${job.title} tại ${job.company?.name || job.companyName}`}
                      >
                        <div className="candidate-dash-rec-logo" aria-hidden="true">
                          {job.company?.logoUrl ? (
                            <img src={job.company.logoUrl} alt="" />
                          ) : (
                            logoInitials
                          )}
                        </div>
                        <div className="candidate-dash-rec-body">
                          <div className="candidate-dash-rec-title">{job.title}</div>
                          <div className="candidate-dash-rec-company">
                            {job.company?.name || job.companyName}
                          </div>
                          {job.matchScore != null && (
                            <div className="candidate-dash-match-badge" aria-label={`Khớp ${job.matchScore}%`}>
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

              <Link viewTransition to="/candidate/recommendations" className="candidate-dash-profile-link" style={{ marginTop: 2 }}>
                Xem tất cả gợi ý <ArrowRight size={13} />
              </Link>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
