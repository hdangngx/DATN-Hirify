import { Filter, MapPin, Search, SlidersHorizontal, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import JobCard from '../../components/JobCard'
import { categories, jobs } from '../../data/mockData'

export default function Jobs() {
  const [params, setParams] = useSearchParams()
  const [keyword, setKeyword] = useState(params.get('q') || '')
  const [location, setLocation] = useState(params.get('location') || '')
  const [category, setCategory] = useState(params.get('category') || '')

  const filtered = useMemo(() => jobs.filter((job) => {
    const q = keyword.trim().toLowerCase()
    const matchQ = !q || `${job.title} ${job.company} ${job.tags.join(' ')}`.toLowerCase().includes(q)
    const matchLocation = !location || job.location.toLowerCase().includes(location.toLowerCase())
    const matchCategory = !category || job.category === category
    return matchQ && matchLocation && matchCategory
  }), [keyword, location, category])

  const search = (e) => {
    e.preventDefault()
    const next = {}
    if (keyword) next.q = keyword
    if (location) next.location = location
    if (category) next.category = category
    setParams(next)
  }

  const reset = () => { setKeyword(''); setLocation(''); setCategory(''); setParams({}) }

  return (
    <div className="min-h-screen bg-[#f6f7f4] pb-20">
      <section className="border-b border-[#dde2d9] bg-[#eef1eb]">
        <div className="container-page py-12 sm:py-16">
          <div className="max-w-4xl">
            <p className="text-base font-semibold text-jade-700">Cơ hội nghề nghiệp</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-[48px]">Tìm việc làm phù hợp với bạn</h1>
            <p className="mt-3 text-lg leading-7 text-muted">Tìm kiếm theo vị trí, kỹ năng, công ty hoặc địa điểm làm việc.</p>
          </div>

          <form onSubmit={search} className="mt-9 grid gap-3 rounded-xl border border-[#dce2d8] bg-white p-3.5 shadow-sm md:grid-cols-[minmax(0,1.7fr)_minmax(260px,.6fr)_160px]">
            <label className="flex min-h-16 items-center gap-3 rounded-lg bg-[#f8f9f7] px-4"><Search size={20} className="text-jade-700" /><input className="w-full bg-transparent text-base outline-none placeholder:text-[#939b91]" value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="Vị trí, kỹ năng, công ty" /></label>
            <label className="flex min-h-16 items-center gap-3 rounded-lg bg-[#f8f9f7] px-4"><MapPin size={20} className="text-jade-700" /><input className="w-full bg-transparent text-base outline-none placeholder:text-[#939b91]" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Địa điểm" /></label>
            <button className="btn-primary min-h-16 px-6">Tìm kiếm</button>
          </form>
        </div>
      </section>

      <div className="container-page grid items-start gap-9 py-10 lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[340px_minmax(0,1fr)]">
        <aside className="card h-fit p-6 lg:sticky lg:top-24">
          <div className="flex items-center justify-between"><div className="flex items-center gap-2 text-base font-semibold text-ink"><SlidersHorizontal size={19} /> Bộ lọc</div><button onClick={reset} className="text-base font-medium text-jade-700">Xóa tất cả</button></div>
          <div className="mt-5 border-t border-[#e9ece6] pt-5"><label className="label">Ngành nghề</label><select className="input" value={category} onChange={(e) => setCategory(e.target.value)}><option value="">Tất cả ngành nghề</option>{categories.map((cat) => <option key={cat.id} value={cat.name}>{cat.name}</option>)}</select></div>
          <FilterGroup title="Hình thức làm việc" values={['Toàn thời gian', 'Bán thời gian', 'Thực tập', 'Làm từ xa']} checkbox />
          <FilterGroup title="Mức lương" values={['Dưới 15 triệu', '15 - 25 triệu', '25 - 40 triệu', 'Trên 40 triệu']} />
        </aside>

        <section>
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div><h2 className="text-2xl font-semibold tracking-[-0.02em] text-ink">{filtered.length} việc làm phù hợp</h2><p className="mt-1 text-base text-muted">Kết quả theo từ khóa và bộ lọc hiện tại.</p></div>
            <select className="input w-full sm:w-44"><option>Mới nhất</option><option>Lương cao nhất</option></select>
          </div>

          {filtered.length ? (
            <div className="grid gap-4 min-[1750px]:grid-cols-2">{filtered.map((job) => <JobCard key={job.id} job={job} />)}</div>
          ) : (
            <div className="card py-20 text-center"><Filter className="mx-auto text-jade-500" size={30} /><h3 className="mt-4 text-lg font-semibold text-ink">Chưa có kết quả phù hợp</h3><p className="mt-2 text-base text-muted">Thử một từ khóa rộng hơn hoặc bỏ bớt bộ lọc.</p><button onClick={reset} className="btn-secondary mt-6"><X size={15} /> Xóa bộ lọc</button></div>
          )}
        </section>
      </div>
    </div>
  )
}

function FilterGroup({ title, values, checkbox = false }) {
  return (
    <div className="mt-5 border-t border-[#e9ece6] pt-5">
      <label className="label">{title}</label>
      <div className="space-y-4 text-base text-[#60695d]">{values.map((x) => <label key={x} className="flex items-center gap-2.5"><input type={checkbox ? 'checkbox' : 'radio'} name={checkbox ? undefined : 'salary'} className="h-5 w-5 accent-[#76846b]" /> {x}</label>)}</div>
    </div>
  )
}
