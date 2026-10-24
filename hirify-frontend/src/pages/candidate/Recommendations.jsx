import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Briefcase,
  MapPin,
  DollarSign,
  Clock,
  CheckCircle2,
  ChevronRight,
  Building,
  Filter,
  Search,
  Star,
  ArrowUpRight,
  RefreshCw,
  AlertCircle,
  Loader2,
  X
} from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import { getCandidateRecommendations } from '../../services/api';

export default function CandidateRecommendations() {
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);

  // Filter & Search states
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedJobType, setSelectedJobType] = useState('ALL');
  const [minMatchScore, setMinMatchScore] = useState(0);

  // Modal / Detail drawer state
  const [selectedJob, setSelectedJob] = useState(null);

  // Gọi API lấy danh sách việc làm gợi ý từ Backend
  const fetchRecommendations = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await getCandidateRecommendations(page, 10);
      if (response && response.success) {
        const pageData = response.data;
        const rawContent = pageData?.content || [];

        // Normalize dữ liệu từ backend DTO (JobRecommendationResponse)
        const mappedData = rawContent.map((item) => {
          const job = item.job || {};
          return {
            id: job.id,
            title: job.title || 'Vị trí chưa cập nhật',
            companyName: job.company?.name || 'Doanh nghiệp',
            companyLogo: job.company?.logoUrl || null,
            location: job.location || 'Chưa xác định',
            jobType: job.jobType || 'FULL_TIME',
            category: job.category || 'OTHER',
            minSalary: job.minSalary,
            maxSalary: job.maxSalary,
            description: job.description || '',
            requirements: job.requirements || '',
            benefits: job.benefits || '',
            level: job.level || 'Junior',
            deadline: job.deadline,
            skills: job.skills || [],
            // AI Matching details từ backend
            matchScore: item.matchScore ?? 0,
            reasons: item.reasons || item.matchReasons || [],
            skillMatchScore: item.skillMatchScore ?? 0,
            locationMatchScore: item.locationMatchScore ?? 0,
            experienceMatchScore: item.experienceMatchScore ?? 0,
            titleCategoryMatchScore: item.titleCategoryMatchScore ?? 0,
            rawJob: job
          };
        });

        setRecommendations(mappedData);
        setTotalPages(pageData?.totalPages || 1);
        setTotalElements(pageData?.totalElements || 0);
      } else {
        setError(response?.message || 'Không thể lấy dữ liệu gợi ý từ máy chủ.');
      }
    } catch (err) {
      console.error('Lỗi khi gọi API Recommendations:', err);
      setError('Đã xảy ra lỗi kết nối tới máy chủ. Vui lòng kiểm tra đăng nhập hoặc thử lại sau.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecommendations();
  }, [page]);

  // Bộ lọc dữ liệu phía Client (cho các tiêu chí lọc nhanh)
  const filteredJobs = recommendations.filter((item) => {
    const matchesSearch =
      item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.companyName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'ALL' || item.category === selectedCategory;
    const matchesJobType = selectedJobType === 'ALL' || item.jobType === selectedJobType;
    const matchesScore = item.matchScore >= minMatchScore;

    return matchesSearch && matchesCategory && matchesJobType && matchesScore;
  });

  // Định dạng mức lương
  const formatSalary = (min, max) => {
    if (!min && !max) return 'Thỏa thuận';
    if (min && !max) return `Từ ${(min / 1000000).toFixed(0)} triệu VNĐ`;
    if (!min && max) return `Đến ${(max / 1000000).toFixed(0)} triệu VNĐ`;
    return `${(min / 1000000).toFixed(0)} - ${(max / 1000000).toFixed(0)} triệu VNĐ`;
  };

  // Mức độ điểm phù hợp (Color badge)
  const getScoreColor = (score) => {
    if (score >= 80) return 'bg-emerald-100 text-emerald-800 border-emerald-300';
    if (score >= 60) return 'bg-amber-100 text-amber-800 border-amber-300';
    return 'bg-slate-100 text-slate-700 border-slate-300';
  };

  return (
    <div className="space-y-6">
      {/* Tiêu đề trang đồng bộ hệ thống */}
      <PageHeader
        eyebrow="Gợi ý việc làm AI"
        title="Công việc phù hợp với hồ sơ của bạn"
        description="Thuật toán AI phân tích kỹ năng, kinh nghiệm và vị trí mong muốn để gợi ý việc làm tốt nhất."
        action={
          <button
            onClick={fetchRecommendations}
            disabled={loading}
            className="btn-secondary py-2.5 px-4 flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Làm mới danh sách
          </button>
        }
      />

      {/* Thanh tìm kiếm & Bộ lọc */}
      <div className="card p-4 md:p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Ô tìm kiếm */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="text"
              placeholder="Tìm theo vị trí, công ty..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input pl-10 py-2.5 text-sm"
            />
          </div>

          {/* Lọc Ngành nghề */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="input py-2.5 text-sm bg-white"
          >
            <option value="ALL">Tất cả ngành nghề</option>
            <option value="INFORMATION_TECHNOLOGY">Công nghệ thông tin</option>
            <option value="BUSINESS">Kinh doanh / Bán hàng</option>
            <option value="MARKETING">Marketing / Truyền thông</option>
            <option value="FINANCE">Tài chính / Ngân hàng</option>
            <option value="DESIGN">Thiết kế / Đồ họa</option>
            <option value="HUMAN_RESOURCES">Nhân sự / Tuyển dụng</option>
            <option value="OTHER">Ngành nghề khác</option>
          </select>

          {/* Lọc Hình thức làm việc */}
          <select
            value={selectedJobType}
            onChange={(e) => setSelectedJobType(e.target.value)}
            className="input py-2.5 text-sm bg-white"
          >
            <option value="ALL">Tất cả hình thức</option>
            <option value="FULL_TIME">Toàn thời gian (Full-time)</option>
            <option value="PART_TIME">Bán thời gian (Part-time)</option>
            <option value="INTERNSHIP">Thực tập (Internship)</option>
            <option value="REMOTE">Làm việc từ xa (Remote)</option>
          </select>

          {/* Lọc điểm khớp tối thiểu */}
          <select
            value={minMatchScore}
            onChange={(e) => setMinMatchScore(Number(e.target.value))}
            className="input py-2.5 text-sm bg-white"
          >
            <option value={0}>Tất cả điểm phù hợp</option>
            <option value={80}>Độ phù hợp cao (≥ 80%)</option>
            <option value={60}>Độ phù hợp trung bình (≥ 60%)</option>
          </select>
        </div>
      </div>

      {/* Khu vực nội dung chính */}
      {loading ? (
        <div className="card p-12 text-center my-6">
          <Loader2 className="w-8 h-8 text-jade-700 animate-spin mx-auto mb-3" />
          <p className="text-muted text-sm font-medium">Đang kết nối AI và phân tích hồ sơ của bạn...</p>
        </div>
      ) : error ? (
        <div className="card border-rose-200 bg-rose-50 p-6 text-center my-6">
          <AlertCircle className="w-8 h-8 text-rose-500 mx-auto mb-2" />
          <h3 className="text-slate-900 font-semibold mb-1">Không thể tải danh sách gợi ý</h3>
          <p className="text-rose-700 text-sm mb-4">{error}</p>
          <button
            onClick={fetchRecommendations}
            className="btn-primary py-2 px-4 text-sm"
          >
            Thử lại
          </button>
        </div>
      ) : filteredJobs.length === 0 ? (
        <div className="card p-12 text-center my-6">
          <Briefcase className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-ink font-semibold mb-1">Chưa tìm thấy việc làm phù hợp</h3>
          <p className="text-muted text-sm mb-4">
            Thử điều chỉnh bộ lọc hoặc cập nhật thêm kỹ năng trong hồ sơ cá nhân để nhận gợi ý tốt hơn.
          </p>
        </div>
      ) : (
        <>
          {/* Lưới danh sách việc làm */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
            {filteredJobs.map((item) => (
              <div
                key={item.id}
                className="card card-hover p-5 flex flex-col justify-between group"
              >
                <div>
                  {/* Tiêu đề thẻ & Logo */}
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center font-bold text-slate-600 overflow-hidden shrink-0 border border-slate-200">
                        {item.companyLogo ? (
                          <img src={item.companyLogo} alt={item.companyName} className="w-full h-full object-cover" />
                        ) : (
                          <Building className="w-6 h-6 text-slate-400" />
                        )}
                      </div>
                      <div>
                        <h3 className="font-semibold text-ink group-hover:text-jade-700 transition-colors line-clamp-1">
                          {item.title}
                        </h3>
                        <p className="text-xs text-muted font-medium">{item.companyName}</p>
                      </div>
                    </div>

                    {/* Badge Điểm Phù Hợp AI */}
                    <div className={`px-2.5 py-1 rounded-full text-xs font-bold border shrink-0 flex items-center gap-1 ${getScoreColor(item.matchScore)}`}>
                      <Sparkles className="w-3 h-3" />
                      <span>Khớp {item.matchScore}%</span>
                    </div>
                  </div>

                  {/* Thông tin nhanh: Địa điểm, Lương */}
                  <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 mb-4 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{item.location}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <DollarSign className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate font-medium text-emerald-700">
                        {formatSalary(item.minSalary, item.maxSalary)}
                      </span>
                    </div>
                  </div>

                  {/* Các lý do gợi ý từ AI */}
                  {item.reasons && item.reasons.length > 0 && (
                    <div className="mb-4 space-y-1.5">
                      <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Lý do gợi ý:</p>
                      {item.reasons.slice(0, 2).map((reason, idx) => (
                        <div key={idx} className="flex items-start gap-1.5 text-xs text-slate-700">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span className="line-clamp-1">{reason}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Danh sách kỹ năng */}
                  {item.skills && item.skills.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {item.skills.slice(0, 4).map((skill) => (
                        <span key={skill.id || skill.name} className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded-md text-[11px] font-medium">
                          {skill.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Chân thẻ: Xem chi tiết */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between mt-auto">
                  <span className="text-[11px] text-muted">Cập nhật gần đây</span>
                  <button
                    onClick={() => setSelectedJob(item)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-jade-700 hover:text-jade-800 transition-colors"
                  >
                    Xem chi tiết phân tích
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Phân trang */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between card px-5 py-3 text-sm">
              <span className="text-muted text-xs">
                Trang {page + 1} / {totalPages} (Tổng {totalElements} gợi ý)
              </span>
              <div className="flex gap-2">
                <button
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="btn-secondary py-1.5 px-3 text-xs disabled:opacity-40"
                >
                  Trang trước
                </button>
                <button
                  disabled={page >= totalPages - 1}
                  onClick={() => setPage((p) => p + 1)}
                  className="btn-secondary py-1.5 px-3 text-xs disabled:opacity-40"
                >
                  Trang sau
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Modal Chi tiết AI Match Detail */}
      {selectedJob && (
        <div className="fixed inset-0 z-50 bg-black/45 p-4 backdrop-blur-sm flex items-center justify-center">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl relative border border-[#e1e5de]">
            <button
              onClick={() => setSelectedJob(null)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-ink rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-jade-700 text-xs font-bold uppercase tracking-wider mb-2">
              <Sparkles className="w-4 h-4" /> Báo cáo phân tích AI Matching
            </div>
            <h2 className="text-xl font-bold text-ink mb-1">{selectedJob.title}</h2>
            <p className="text-sm text-muted mb-4">{selectedJob.companyName} • {selectedJob.location}</p>

            {/* Chi tiết phân tích các tiêu chí */}
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 mb-6 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="text-sm font-medium text-slate-700">Tổng điểm phù hợp:</span>
                <span className="text-base font-bold text-emerald-700">{selectedJob.matchScore}%</span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-500">Khớp kỹ năng:</span>
                  <div className="w-full bg-slate-200 h-2 rounded-full mt-1 overflow-hidden">
                    <div className="bg-emerald-600 h-full" style={{ width: `${selectedJob.skillMatchScore || 0}%` }} />
                  </div>
                </div>
                <div>
                  <span className="text-slate-500">Khớp vị trí / Ngành:</span>
                  <div className="w-full bg-slate-200 h-2 rounded-full mt-1 overflow-hidden">
                    <div className="bg-emerald-600 h-full" style={{ width: `${selectedJob.titleCategoryMatchScore || 0}%` }} />
                  </div>
                </div>
                <div>
                  <span className="text-slate-500">Khớp địa điểm:</span>
                  <div className="w-full bg-slate-200 h-2 rounded-full mt-1 overflow-hidden">
                    <div className="bg-emerald-600 h-full" style={{ width: `${selectedJob.locationMatchScore || 0}%` }} />
                  </div>
                </div>
                <div>
                  <span className="text-slate-500">Khớp kinh nghiệm:</span>
                  <div className="w-full bg-slate-200 h-2 rounded-full mt-1 overflow-hidden">
                    <div className="bg-emerald-600 h-full" style={{ width: `${selectedJob.experienceMatchScore || 0}%` }} />
                  </div>
                </div>
              </div>
            </div>

            {/* Toàn bộ danh sách lý do */}
            <div className="mb-6">
              <h4 className="text-sm font-semibold text-ink mb-2">Đánh giá chi tiết từ AI:</h4>
              <ul className="space-y-2">
                {selectedJob.reasons.map((r, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-slate-700 bg-emerald-50/70 p-2.5 rounded-lg border border-emerald-100">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Mô tả công việc */}
            <div className="mb-6 space-y-3 text-xs text-slate-700">
              <h4 className="text-sm font-semibold text-ink">Mô tả công việc:</h4>
              <p className="whitespace-pre-line text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">
                {selectedJob.description || 'Chưa có thông tin mô tả chi tiết.'}
              </p>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                onClick={() => setSelectedJob(null)}
                className="btn-secondary py-2 px-4 text-xs"
              >
                Đóng
              </button>
              <a
                href={`/jobs/${selectedJob.id}`}
                className="btn-primary py-2 px-4 text-xs inline-flex items-center gap-1"
              >
                Ứng tuyển ngay
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}