import { Building2, Globe, MapPin, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useParams } from 'react'
import JobCard from '../../components/JobCard'
import publicCompanyService from '../../services/publicCompanyService'

export default function CompanyDetail() {
  const { id } = useParams()
  const [company, setCompany] = useState(null)
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadCompanyData()
  }, [id])

  async function loadCompanyData() {      try {
      setLoading(true)
      const [companyData, jobPage] = await Promise.all([
        publicCompanyService.getCompanyById(id),
        publicCompanyService.getCompanyJobs(id, 0, 20),
      ])
      setCompany(companyData)
      setJobs(jobPage?.content || [])
    } catch (err) {
      setCompany(null)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <div className="container-page py-16 text-center text-slate-500">Đang tải thông tin doanh nghiệp...</div>
  }

  if (!company) {
    return <div className="container-page py-16 text-center text-slate-500">Không tìm thấy doanh nghiệp này.</div>
  }

  return (
    <div className="container-page py-10 space-y-8">
      <div className="card p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          {company.logoUrl ? (
            <img src={company.logoUrl} alt={company.name} className="h-20 w-20 rounded-2xl border object-cover" />
          ) : (
            <div className="grid h-20 w-20 place-items-center rounded-2xl bg-jade-100 text-2xl font-bold text-jade-800">
              {company.name?.charAt(0)}
            </div>
          )}
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-ink">{company.name}</h1>
            <div className="mt-2 flex flex-wrap gap-4 text-sm text-slate-600">
              <span className="flex items-center gap-1"><MapPin size={16} /> {company.address || 'Chưa cập nhật'}</span>
              <span className="flex items-center gap-1"><Users size={16} /> {company.companySize || 'Quy mô chưa cập nhật'}</span>
              {company.website && (
                <a href={company.website} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-jade-700 underline">
                  <Globe size={16} /> Website công ty
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <section className="space-y-6">
          <div className="card p-6 space-y-3">
            <h2 className="text-xl font-bold text-ink">Giới thiệu công ty</h2>
            <p className="text-slate-600 leading-relaxed whitespace-pre-line">
              {company.description || 'Chưa có bài viết giới thiệu.'}
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="text-xl font-bold text-ink">Tin tuyển dụng đang mở ({jobs.length})</h2>
            {jobs.length === 0 ? (
              <div className="card p-8 text-center text-slate-500">Công ty hiện chưa mở tin tuyển dụng nào.</div>
            ) : (
              jobs.map((job) => <JobCard key={job.id} job={job} />)
            )}
          </div>
        </section>

        <aside className="card p-6 space-y-4 h-fit">
          <h3 className="text-lg font-bold text-ink">Thông tin nhanh</h3>
          <ul className="space-y-3 text-sm text-slate-600">
            <li><strong>Tên công ty:</strong> {company.name}</li>
            <li><strong>Quy mô:</strong> {company.companySize || 'N/A'}</li>
            <li><strong>Vị trí đang tuyển:</strong> {company.openJobs || jobs.length}</li>
          </ul>
        </aside>
      </div>
    </div>
  )
}