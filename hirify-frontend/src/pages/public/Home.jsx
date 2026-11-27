import {
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  MapPin,
  Code2,
  Megaphone,
  WalletCards,
  PenTool,
  UsersRound,
  Layers3,
  Pause,
  Play,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import JobCard from '../../components/JobCard'
import JobSearchForm from '../../components/JobSearchForm'
import publicJobService from '../../services/publicJobService'
import publicService from '../../services/publicService'
import { jobCategories } from './jobLabels'
import { AnimatedStat, useHomeReveal } from './HomeMotion'
import './home-redesign.css'
import './home-motion.css'

const categoryIcons = {
  INFORMATION_TECHNOLOGY: Code2,
  BUSINESS: BriefcaseBusiness,
  MARKETING: Megaphone,
  FINANCE: WalletCards,
  DESIGN: PenTool,
  HUMAN_RESOURCES: UsersRound,
  OTHER: Layers3,
}

const emptyStats = {
  openJobs: 0,
  companies: 0,
  candidates: 0,
  categoryCounts: {},
}

export default function Home() {
  const navigate = useNavigate()
  const [keyword, setKeyword] = useState('')
  const [location, setLocation] = useState('')
  const [jobs, setJobs] = useState([])
  const [companies, setCompanies] = useState([])
  const [stats, setStats] = useState(emptyStats)
  const [loading, setLoading] = useState(true)
  const [unavailable, setUnavailable] = useState({ jobs: false, companies: false })
  const [motionAllowed, setMotionAllowed] = useState(false)
  const [effectEnabled, setEffectEnabled] = useState(true)
  const [EmeraldBackground, setEmeraldBackground] = useState(null)
  const homeRef = useHomeReveal(jobs, companies, loading)

  useEffect(() => {
    loadHomeData()
  }, [])

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const spaciousViewport = window.matchMedia('(min-width: 1200px)')
    const syncPreference = () => setMotionAllowed(!preference.matches && spaciousViewport.matches)
    syncPreference()
    preference.addEventListener('change', syncPreference)
    spaciousViewport.addEventListener('change', syncPreference)
    return () => {
      preference.removeEventListener('change', syncPreference)
      spaciousViewport.removeEventListener('change', syncPreference)
    }
  }, [])

  useEffect(() => {
    if (!motionAllowed || !effectEnabled) return undefined
    let active = true
    import('../../components/graphics/EmeraldHorizonBackground')
      .then(({ default: Background }) => {
        if (active) setEmeraldBackground(() => Background)
      })
      .catch(() => {
        // The CSS background is retained if the optional effect chunk fails.
      })
    return () => { active = false }
  }, [motionAllowed, effectEnabled])

  async function loadHomeData() {
    try {
      setLoading(true)
      setUnavailable({ jobs: false, companies: false })
      // Tải song song: Việc làm mới nhất, Danh sách đối tác và Thống kê từ Backend CSDL
      const [jobsResult, companiesResult, statsResult] = await Promise.allSettled([
        publicJobService.getJobs({
          page: 0,
          size: 4,
          sortBy: 'createdAt',
          sortDir: 'desc',
        }),
        publicService.getCompanies(),
        publicService.getHomeStats(),
      ])

      setUnavailable({
        jobs: jobsResult.status === 'rejected',
        companies: companiesResult.status === 'rejected',
      })

      if (jobsResult.status === 'fulfilled') {
        const jobsPayload = jobsResult.value
        setJobs(
          Array.isArray(jobsPayload?.content)
            ? jobsPayload.content
            : Array.isArray(jobsPayload)
            ? jobsPayload
            : []
        )
      } else {
        setJobs([])
      }

      if (companiesResult.status === 'fulfilled') {
        const compPayload = companiesResult.value
        const compList = Array.isArray(compPayload)
          ? compPayload
          : Array.isArray(compPayload?.content)
          ? compPayload.content
          : []
        setCompanies(
          compList
            .sort((a, b) => (b.openJobs ?? 0) - (a.openJobs ?? 0))
            .slice(0, 4)
        )
      } else {
        setCompanies([])
      }

      if (statsResult.status === 'fulfilled') {
        setStats(statsResult.value || emptyStats)
      } else {
        setStats(emptyStats)
      }
    } finally {
      setLoading(false)
    }
  }

  function submit(event) {
    event.preventDefault()
    const query = new URLSearchParams()
    if (keyword.trim()) {
      query.set('keyword', keyword.trim())
    }
    if (location.trim()) {
      query.set('location', location.trim())
    }
    const queryString = query.toString()
    navigate(queryString ? `/jobs?${queryString}` : '/jobs', {
      viewTransition: true,
    })
  }

  return (
    <div className="job-market market-home" ref={homeRef}>
      <section className="market-hero" data-home-effect={motionAllowed && effectEnabled ? 'on' : 'off'}>
        <div className="market-hero-visual" aria-hidden="true">
          {motionAllowed && effectEnabled && EmeraldBackground && <EmeraldBackground />}
        </div>
        <div className="container-page market-hero-grid">
          <div className="market-hero-copy">
            <p className="market-kicker" data-home-enter="kicker">Tuyển dụng tại Việt Nam</p>
            <h1 data-home-enter="headline">Tìm việc làm <em>phù hợp với bạn</em></h1>
            <p className="market-hero-lead" data-home-enter="description">
              Khám phá việc làm trên khắp Việt Nam, quản lý CV và nhận gợi ý dựa trên kỹ năng của bạn.
            </p>
            <div data-home-enter="search">
              <JobSearchForm
                keyword={keyword}
                location={location}
                onKeywordChange={setKeyword}
                onLocationChange={setLocation}
                onSubmit={submit}
                label="Tìm việc"
              />
            </div>
            <dl className="market-hero-stats" data-home-enter="stats">
              <div><dt>Việc làm đang mở</dt><dd><AnimatedStat value={stats.openJobs} /></dd></div>
              <div><dt>Doanh nghiệp</dt><dd><AnimatedStat value={stats.companies} /></dd></div>
              <div><dt>Hồ sơ ứng viên</dt><dd><AnimatedStat value={stats.candidates} /></dd></div>
            </dl>
          </div>

          <div className="market-board-frame" aria-label="Các vị trí vừa đăng" data-home-enter="board">
            <div className="market-board app-frame">
              <div className="market-board-head">
                <span className="market-board-mark"><BriefcaseBusiness size={23} aria-hidden="true" /></span>
                <h2>Việc làm vừa đăng</h2>
              </div>
              <div className="market-board-list" aria-busy={loading}>
                {jobs.slice(0, 3).map((job, index) => {
                  const company = job.company
                  return (
                    <Link viewTransition key={job.id} to={`/jobs/${job.id}`} className="market-board-row" data-home-row style={{ '--home-delay': (index * 90) + 'ms' }}>
                      {company?.logoUrl ? (
                        <img src={company.logoUrl} alt="" className="market-board-logo" />
                      ) : (
                        <span className="market-board-logo" aria-hidden="true">{company?.name?.charAt(0).toUpperCase() || 'C'}</span>
                      )}
                      <span className="min-w-0">
                        <strong>{job.title}</strong>
                        <span className="market-board-company">{company?.name || 'Chưa cập nhật'}</span>
                        <span className="market-board-location"><MapPin size={13} aria-hidden="true" />{job.location || 'Chưa cập nhật'}</span>
                      </span>
                      <ArrowRight size={18} className="market-board-arrow" aria-hidden="true" />
                    </Link>
                  )
                })}
                {loading && <p className="market-board-empty">Đang tải việc làm…</p>}
                {!loading && jobs.length === 0 && (
                  <p className="market-board-empty">
                    {unavailable.jobs ? 'Chưa thể tải việc làm.' : 'Hiện chưa có việc làm đang tuyển.'}
                  </p>
                )}
              </div>
              <Link viewTransition to="/jobs" className="market-board-all">
                Xem tất cả việc làm <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
        {motionAllowed && (
          <button
            type="button"
            className="market-hero-effect-toggle"
            onClick={() => setEffectEnabled((enabled) => !enabled)}
            aria-label={effectEnabled ? 'Tắt hiệu ứng nền chuyển động' : 'Bật hiệu ứng nền chuyển động'}
            title={effectEnabled ? 'Tắt hiệu ứng nền chuyển động' : 'Bật hiệu ứng nền chuyển động'}
          >
            {effectEnabled ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
            <span>{effectEnabled ? 'Tạm dừng hiệu ứng' : 'Bật hiệu ứng'}</span>
          </button>
        )}
      </section>

      {/* Ngành nghề nổi bật */}
      <section className="market-section bg-white">
        <div className="container-page">
          <div className="max-w-2xl" data-home-reveal>
            <h2 className="section-title mt-2">Khám phá theo ngành nghề</h2>
            <p className="section-subtitle">
              Chọn lĩnh vực bạn quan tâm để xem các vị trí phù hợp đang được tuyển dụng.
            </p>
          </div>
          <div className="market-category-grid">
            {jobCategories.map((category, index) => {
              const Icon = categoryIcons[category.value]
              return (
                <Link
                  viewTransition
                  key={category.value}
                  to={`/jobs?category=${category.value}`}
                  className="market-category"
                  data-home-reveal
                  style={{ '--home-delay': (index % 4 * 65) + 'ms' }}
                >
                  <span className="market-category-icon"><Icon size={20} aria-hidden="true" /></span>
                  <div className="min-w-0">
                    <h3>{category.label}</h3>
                    <p>
                      {stats.categoryCounts?.[category.value] ?? 0} vị trí đang tuyển
                    </p>
                  </div>
                  <ArrowRight size={17} aria-hidden="true" />
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      {/* Việc làm mới */}
      <section className="market-section market-band">
        <div className="container-page">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div data-home-reveal>
              <h2 className="section-title mt-2">Việc làm mới nhất</h2>
              <p className="section-subtitle">Các vị trí mới đang được tuyển dụng trên Hirify.</p>
            </div>
            <Link viewTransition to="/jobs" className="market-inline-link">
              Xem tất cả →
            </Link>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-2">
            {jobs.map((job, index) => (
              <div key={job.id} className="market-home-job-shell" data-home-reveal style={{ '--home-delay': (index % 2 * 100) + 'ms' }}>
                <JobCard job={job} />
              </div>
            ))}
            {!loading && jobs.length === 0 && (
              <div className="card p-8 text-muted lg:col-span-2">
                {unavailable.jobs ? 'Chưa thể tải các vị trí mới.' : 'Hiện chưa có việc làm mới.'}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Doanh nghiệp nổi bật */}
      <section className="market-section bg-white">
        <div className="container-page grid grid-cols-1 gap-12 lg:grid-cols-[minmax(320px,.62fr)_minmax(0,1.38fr)] lg:items-start xl:gap-16">
          <div data-home-reveal>
            <h2 className="section-title mt-2">Doanh nghiệp nổi bật</h2>
            <p className="section-subtitle">Khám phá doanh nghiệp, môi trường làm việc và các vị trí đang mở.</p>
            <Link viewTransition to="/companies" className="btn-secondary mt-6">
              Xem danh sách công ty
              <ArrowRight size={15} />
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {companies.map((company, index) => (
              <Link
                viewTransition
                key={company.id}
                to={`/companies/${company.id}`}
                className="card card-hover market-company p-6"
                data-home-reveal
                style={{ '--home-delay': (index % 2 * 100) + 'ms' }}
              >
                <div className="flex items-start gap-4">
                  {company.logoUrl ? (
                    <img
                      src={company.logoUrl}
                      alt={company.name}
                      className="h-12 w-12 shrink-0 rounded-lg border border-[#dde2d9] object-cover"
                    />
                  ) : (
                    <div className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-jade-100 text-base font-semibold text-jade-800">
                      {company.name?.charAt(0).toUpperCase() || 'C'}
                    </div>
                  )}
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-semibold text-ink">{company.name}</h3>
                    <p className="mt-1 truncate text-base text-muted">
                      {company.companySize || 'Chưa cập nhật quy mô'}
                    </p>
                  </div>
                </div>
                <div className="mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-[#edf0eb] pt-4 text-base text-muted">
                  <span className="truncate">{company.address || 'Chưa cập nhật địa điểm'}</span>
                  <span className="shrink-0 font-semibold text-jade-700">
                    {company.openJobs ?? 0} vị trí mở
                  </span>
                </div>
              </Link>
            ))}
            {!loading && companies.length === 0 && (
              <div className="card p-8 text-muted sm:col-span-2">
                {unavailable.companies ? 'Chưa thể tải danh sách doanh nghiệp.' : 'Hiện chưa có doanh nghiệp.'}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* AI Assistant Banner */}
      <section className="market-section market-ai-band">
        <div className="container-page">
          <div className="market-ai-panel grid grid-cols-1 gap-8 lg:grid-cols-[1.15fr_.85fr] lg:items-center" data-home-reveal>
            <div>
              <p className="market-ai-intro">Gợi ý việc làm thông minh</p>
              <h2 className="market-ai-title">
                AI hỗ trợ ở những bước thực sự cần thiết.
              </h2>
              <p className="market-ai-copy">
                Hirify phân tích hồ sơ để đề xuất vị trí phù hợp, giải thích mức độ tương thích và hỗ trợ bạn chuẩn
                bị tốt hơn trước khi ứng tuyển.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link viewTransition to="/candidate/recommendations" className="btn-primary">
                  Xem việc làm gợi ý
                </Link>
                <Link viewTransition to="/candidate/ai" className="btn-secondary">
                  Mở trợ lý nghề nghiệp
                </Link>
              </div>
            </div>
            <div className="market-ai-reasons" data-home-reveal style={{ '--home-delay': '160ms' }}>
              <h3 className="market-ai-reasons-title">Một hồ sơ tốt cần gì?</h3>
              <div className="mt-4 space-y-3">
                <Reason text="Thông tin nghề nghiệp rõ ràng và nhất quán" />
                <Reason text="Kỹ năng khớp với yêu cầu vị trí" />
                <Reason text="Dự án thể hiện kết quả cụ thể" />
                <Reason text="CV dễ đọc và đúng trọng tâm" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Recruiter CTA banner */}
      <section className="market-recruiter-band py-12 text-white">
        <div className="container-page flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div data-home-reveal>
            <p className="text-base font-medium text-jade-300">Dành cho nhà tuyển dụng</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.025em]">
              Đăng tin và quản lý ứng viên trên cùng một nền tảng.
            </h2>
          </div>
          <Link
            viewTransition
            to="/login?role=recruiter"
            className="market-button market-button-primary"
          >
            Bắt đầu tuyển dụng
            <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    </div>
  )
}

function Reason({ text }) {
  return (
    <div className="flex items-start gap-3 text-base text-[#596257]">
      <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-jade-700" />
      <span>{text}</span>
    </div>
  )
}
