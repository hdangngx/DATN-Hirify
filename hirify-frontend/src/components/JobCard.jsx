import React from 'react'
import { MapPin, DollarSign, Clock, Building2 } from 'lucide-react'

const JobCard = ({ job }) => {
  if (!job) return null

  // Xử lý linh hoạt dữ liệu Tên Công ty từ Backend
  const companyName =
    job.companyName ||
    (typeof job.company === 'object' ? job.company?.name : job.company) ||
    'Doanh nghiệp chưa cập nhật'

  // Xử lý Logo Công ty
  const companyLogo =
    (typeof job.company === 'object' ? job.company?.logoUrl : null) ||
    job.logoUrl ||
    null

  // Xử lý Địa điểm
  const location =
    job.location ||
    (typeof job.company === 'object' ? job.company?.location : null) ||
    'Toàn quốc'

  // Xử lý Mức lương
  const formatSalary = () => {
    if (job.salary) return job.salary
    if (job.minSalary && job.maxSalary) {
      return `${job.minSalary.toLocaleString()} - ${job.maxSalary.toLocaleString()} VNĐ`
    }
    return 'Thỏa thuận'
  }

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 hover:shadow-lg transition-all duration-200 flex flex-col justify-between">
      <div>
        <div className="flex items-start gap-4">
          {/* Logo hoặc Chữ cái đại diện */}
          <div className="w-14 h-14 rounded-lg border border-gray-100 bg-gray-50 flex items-center justify-center flex-shrink-0 overflow-hidden p-1">
            {companyLogo ? (
              <img
                src={companyLogo}
                alt={companyName}
                className="w-full h-full object-contain"
              />
            ) : (
              <Building2 className="w-7 h-7 text-gray-400" />
            )}
          </div>

          {/* Tiêu đề & Công ty */}
          <div className="flex-1 min-w-0">
            <a
              href={`/jobs/${job.id}`}
              className="text-lg font-semibold text-gray-900 hover:text-blue-600 line-clamp-1 transition-colors"
            >
              {job.title || job.jobTitle || 'Chưa có tiêu đề'}
            </a>
            <p className="text-sm text-gray-600 font-medium mt-0.5 truncate">
              {companyName}
            </p>
          </div>
        </div>

        {/* Thông tin Chi tiết (Meta) */}
        <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-gray-500">
          <div className="flex items-center gap-1.5 truncate">
            <MapPin className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
            <span className="truncate">{location}</span>
          </div>
          <div className="flex items-center gap-1.5 truncate">
            <DollarSign className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
            <span className="font-semibold text-emerald-600 truncate">
              {formatSalary()}
            </span>
          </div>
          <div className="flex items-center gap-1.5 truncate">
            <Clock className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
            <span>{job.type || job.jobType || 'Toàn thời gian'}</span>
          </div>
        </div>
      </div>

      {/* Tag kỹ năng & Nút ứng tuyển */}
      <div className="mt-5 pt-3 border-t border-gray-100 flex items-center justify-between">
        <div className="flex flex-wrap gap-1">
          {Array.isArray(job.skills) && job.skills.length > 0 ? (
            job.skills.slice(0, 3).map((skill, index) => (
              <span
                key={index}
                className="px-2 py-0.5 bg-blue-50 text-blue-600 rounded text-[11px] font-medium"
              >
                {skill}
              </span>
            ))
          ) : (
            <span className="px-2 py-0.5 bg-gray-100 text-gray-500 rounded text-[11px]">
              {job.category || 'Công nghệ thông tin'}
            </span>
          )}
        </div>

        <a
          href={`/jobs/${job.id}`}
          className="px-3 py-1.5 bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white rounded-lg text-xs font-medium transition-colors"
        >
          Chi tiết
        </a>
      </div>
    </div>
  )
}

export default JobCard