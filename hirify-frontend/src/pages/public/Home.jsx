import {
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  MapPin,
  Sparkles,
  Code2,
  Megaphone,
  WalletCards,
  PenTool,
  UsersRound,
  Layers3,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import JobCard from '../../components/JobCard'
import CareerNetwork from '../../components/CareerNetwork'
import JobSearchForm from '../../components/JobSearchForm'
import publicJobService from '../../services/publicJobService'
import publicService from '../../services/publicService'
import { jobCategories } from './jobLabels'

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
  openJobs: null,
  companies: null,
  candidates: null,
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

  useEffect(() => {
    loadHomeData()
  }, [])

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
        publicService.getCompanies({ page: 0, size: 12 }),
        publicService.getHomeStats(),
      ])

      setUnavailable({ jobs: jobsResult.status === 'rejected', companies: companiesResult.status === 'rejected' })

      if (jobsResult.status === 'fulfilled') {
        const jobsPayload = jobsResult.value
        setJobs(
          Array.isArray(jobsPayload?.content)
            ? jobsPayload.content
            : Array.isArray(jobsPayload)
            ? jobsPayload
            : []
        )
      }

      else { setJobs([]) }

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
      }

      else { setCompanies([]) }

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
    <div className="job-market market-home hx-home">
      <section className="hx-hero" aria-labelledby="market-home-title">
        <div className="container-page hx-hero-main">
          <div className="hx-hero-copy">
            <p className="hx-eyebrow">Hirify / Việc làm & sự nghiệp</p>
            <h1 id="market-home-title"><span>Tìm việc làm.</span><span>Mở lối <em>riêng.</em></span></h1>
            <p className="hx-hero-lead">Từ kỹ năng bạn có đến công việc bạn muốn.<br />Khám phá cơ hội phù hợp trên khắp Việt Nam.</p>
          </div>
          <div className="hx-hero-discovery">
            <CareerNetwork />
            <div className="hx-live-jobs" aria-busy={loading}>
              <div className="hx-live-head"><BriefcaseBusiness size={18} aria-hidden="true" /><h2>Cơ hội vừa mở</h2><Link to="/jobs" aria-label="Xem tất cả việc làm"><ArrowRight size={19} /></Link></div>
              {jobs.slice(0, 2).map(job => (
                <Link viewTransition to={`/jobs/${job.id}`} key={job.id} className="hx-live-job">
                  <span className="hx-company-monogram" aria-hidden="true">{job.company?.logoUrl ? <img src={job.company.logoUrl} alt="" /> : job.company?.name?.charAt(0) || 'H'}</span>
                  <span><strong>{job.title}</strong><small>{job.company?.name || 'Chưa cập nhật'} · {job.location || 'Chưa cập nhật'}</small></span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              ))}
              {loading && <div className="hx-board-skeleton" role="status">Đang tải cơ hội mới…</div>}
              {!loading && !jobs.length && <p className="hx-board-skeleton">{unavailable.jobs ? 'Chưa thể tải việc làm.' : 'Hiện chưa có việc làm đang tuyển.'}</p>}
            </div>
          </div>
          <div className="hx-hero-search">
            <JobSearchForm keyword={keyword} location={location} onKeywordChange={setKeyword} onLocationChange={setLocation} onSubmit={submit} label="Tìm việc" />
            <div className="hx-quick-search"><span>Bắt đầu với</span>{['INFORMATION_TECHNOLOGY', 'DESIGN', 'MARKETING'].map(value => <Link viewTransition key={value} to={`/jobs?category=${value}`}>{jobCategories.find(c => c.value === value).label}<ArrowRight size={13} aria-hidden="true" /></Link>)}<Link viewTransition to="/jobs?type=REMOTE">Làm từ xa<ArrowRight size={13} aria-hidden="true" /></Link></div>
          </div>
        </div>
        <div className="hx-stat-band"><dl className="container-page hx-stats">
          <div><dd>{formatNumber(stats.openJobs)}</dd><dt>Việc làm đang mở</dt></div>
          <div><dd>{formatNumber(stats.companies)}</dd><dt>Doanh nghiệp</dt></div>
          <div><dd>{formatNumber(stats.candidates)}</dd><dt>Hồ sơ ứng viên</dt></div>
          <div className="hx-stat-note"><MapPin size={20} aria-hidden="true" /><span>Kết nối cơ hội<br /><strong>khắp Việt Nam</strong></span></div>
        </dl></div>
      </section>

      <section className="hx-section hx-categories">
        <div className="container-page">
          <div className="hx-section-heading" data-reveal><div><p className="hx-eyebrow">Chọn hướng đi của bạn</p><h2>Cơ hội trong<br /><em>từng lĩnh vực.</em></h2></div><p>Tìm công việc từ chuyên môn của bạn.<br />Một lựa chọn, nhiều hướng phát triển.</p></div>
          <div className="hx-category-grid" data-reveal>
            {jobCategories.map((category, index) => {
              const Icon = categoryIcons[category.value]
              return <Link viewTransition key={category.value} to={`/jobs?category=${category.value}`} className={`hx-category hx-category-${index}`}>
                <Icon size={index === 0 ? 32 : 24} strokeWidth={1.5} aria-hidden="true" />
                <div><h3>{category.label}</h3><p>{stats.categoryCounts?.[category.value] == null ? 'Xem việc làm' : `${formatNumber(stats.categoryCounts[category.value])} vị trí đang tuyển`}</p></div>
                <ArrowRight className="hx-category-arrow" size={20} aria-hidden="true" />
                {index === 0 && <div className="hx-code-motif" aria-hidden="true"><span>&lt;</span><span>/</span><span>&gt;</span></div>}
              </Link>
            })}
          </div>
        </div>
      </section>

      <section className="hx-section hx-featured">
        <div className="container-page">
          <div className="hx-section-heading" data-reveal><div><p className="hx-eyebrow">Công việc tiếp theo</p><h2>Những vị trí <em>vừa đăng.</em></h2></div><Link viewTransition to="/jobs" className="market-inline-link">Xem tất cả việc làm <ArrowRight size={18} aria-hidden="true" /></Link></div>
          <div className="hx-featured-grid" aria-busy={loading} data-reveal>
            {jobs.map(job => <JobCard presentation="editorial" key={job.id} job={job} />)}
            {(loading || !jobs.length) && <div className="hx-data-state" role="status"><BriefcaseBusiness size={28} aria-hidden="true" /><p>{loading ? 'Đang tải việc làm…' : unavailable.jobs ? 'Chưa thể tải các vị trí mới.' : 'Hiện chưa có việc làm mới.'}</p>{unavailable.jobs && <button className="market-button market-button-secondary" onClick={loadHomeData}>Thử lại</button>}</div>}
          </div>
        </div>
      </section>

      <section className="hx-section hx-companies">
        <div className="container-page hx-company-layout">
          <div className="hx-company-intro" data-reveal><p className="hx-eyebrow">Gặp nơi bạn sẽ gắn bó</p><h2>Khám phá<br /><em>doanh nghiệp.</em></h2><p>Tìm hiểu doanh nghiệp, môi trường làm việc và những vị trí đang chờ bạn.</p><Link viewTransition to="/companies" className="market-inline-link">Khám phá công ty <ArrowRight size={18} aria-hidden="true" /></Link><Building2 className="hx-company-outline" size={112} strokeWidth={.8} aria-hidden="true" /></div>
          <div className="hx-company-directory" aria-busy={loading} data-reveal>
            {companies.map(company => <Link viewTransition to={`/companies/${company.id}`} key={company.id} className="hx-company">
              <span className="hx-company-monogram">{company.logoUrl ? <img src={company.logoUrl} alt="" loading="lazy" /> : company.name?.charAt(0) || 'C'}</span>
              <div><h3>{company.name}</h3><p>{company.companySize || 'Chưa cập nhật quy mô'}</p><span className="hx-company-open">{formatNumber(company.openJobs)} vị trí mở</span></div><ArrowRight size={18} aria-hidden="true" />
            </Link>)}
            {(loading || !companies.length) && <p className="hx-data-state" role="status">{loading ? 'Đang tải doanh nghiệp…' : unavailable.companies ? 'Chưa thể tải danh sách doanh nghiệp.' : 'Hiện chưa có doanh nghiệp.'}</p>}
          </div>
        </div>
      </section>

      <section className="hx-section hx-matching">
        <div className="container-page hx-matching-layout">
          <div data-reveal><p className="hx-eyebrow"><Sparkles size={18} aria-hidden="true" /> Hirify AI Matching</p><h2>Gợi ý việc làm<br /><em>từ hồ sơ của bạn.</em></h2><p>Đề xuất việc làm từ kỹ năng và kinh nghiệm của bạn, kèm lý do phù hợp để bạn chủ động lựa chọn.</p><div className="hx-matching-actions"><Link viewTransition to="/candidate/recommendations" className="market-button market-button-primary">Xem việc làm gợi ý <ArrowRight size={18} aria-hidden="true" /></Link><Link viewTransition to="/candidate/ai" className="hx-text-link">Mở trợ lý nghề nghiệp</Link></div></div>
          <div className="hx-match-map" data-reveal aria-label="Hirify phân tích hồ sơ, đối chiếu yêu cầu và giải thích gợi ý">
            <div className="hx-match-input"><span>Hồ sơ của bạn</span><div><span>Kỹ năng</span><span>Kinh nghiệm</span><span>Định hướng</span></div></div>
            <div className="hx-match-connector" aria-hidden="true"><i /><i /><i /></div>
            <div className="hx-match-engine"><Sparkles size={24} aria-hidden="true" /><strong>Hirify AI</strong><span>Đối chiếu yêu cầu công việc</span></div>
            <div className="hx-match-result"><CheckCircle2 size={22} aria-hidden="true" /><div><strong>Gợi ý có lời giải thích</strong><span>Hiểu điểm phù hợp trước khi ứng tuyển</span></div></div>
          </div>
        </div>
      </section>
      <section className="hx-recruiter"><div className="container-page" data-reveal><div><p className="hx-eyebrow">Dành cho nhà tuyển dụng</p><h2>Tìm ứng viên<br />cho đội ngũ của bạn.</h2></div><Link viewTransition to="/login?role=recruiter" className="market-button market-button-primary">Đăng tin tuyển dụng <ArrowRight size={18} aria-hidden="true" /></Link></div></section>
    </div>
  )
}

function formatNumber(value) {
  return value == null ? '—' : Number(value).toLocaleString('vi-VN')
}
