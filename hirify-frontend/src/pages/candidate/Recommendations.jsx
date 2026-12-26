import DashboardDialog from '../../components/DashboardDialog'
import React, { useState, useEffect, useId, useRef } from 'react';
import {
  Sparkles,
  Briefcase,
  MapPin,
  DollarSign,
  CheckCircle2,
  ChevronRight,
  Building,
  Search,
  RefreshCw,
  AlertCircle,
  Loader2,
  X
} from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import { candidateService } from '../../services/candidateService';
import { getSalaryMatchDisplay } from '../../utils/salaryFormat';

export default function CandidateRecommendations() {
  const filterIdPrefix = useId();
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const latestRequest = useRef(0);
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

  const fetchRecommendations = async () => {
    const id = ++latestRequest.current;
    setLoading(true);
    setError(null);
    try {
      const response = await candidateService.getRecommendedJobs(page, 10);
      if (id !== latestRequest.current) return;
      const pageData = response?.content ? response : response?.data;
      const rawContent = pageData?.content || (Array.isArray(pageData) ? pageData : []);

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
          matchScore: item.matchScore ?? null,
          reasons: item.reasons || item.matchReasons || [],
          skillMatchScore: item.skillMatchScore ?? 0,
          locationMatchScore: item.locationMatchScore ?? 0,
          experienceMatchScore: item.experienceMatchScore ?? 0,
          titleCategoryMatchScore: item.titleCategoryMatchScore ?? 0,
          salaryMatchScore: item.salaryMatchScore ?? null,
          salaryEvaluated: item.salaryEvaluated ?? (item.salaryMatchScore != null),
          salaryReason: item.salaryReason || null,
          rawJob: job
        };
      });

      setRecommendations(mappedData);
      setTotalPages(pageData?.totalPages || 1);
      setTotalElements(pageData?.totalElements || mappedData.length);
    } catch (err) {
      if (id !== latestRequest.current) return;
      console.error('Lỗi khi gọi API Recommendations:', err);
      setError('Đã xảy ra lỗi kết nối tới máy chủ. Vui lòng kiểm tra lại sau.');
    } finally {
      if (id === latestRequest.current) setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecommendations();
    return () => { latestRequest.current++; };
  }, [page]);

  const filteredJobs = recommendations.filter((item) => {
    const matchesSearch =
      item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.companyName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'ALL' || item.category === selectedCategory;
    const matchesJobType = selectedJobType === 'ALL' || item.jobType === selectedJobType;
    const matchesScore = minMatchScore === 0 || (item.matchScore != null && item.matchScore >= minMatchScore);
    return matchesSearch && matchesCategory && matchesJobType && matchesScore;
  });

  const formatSalary = (min, max) => {
    if (!min && !max) return 'Thỏa thuận';
    if (min && !max) return `Từ ${(min / 1000000).toFixed(0)} triệu VNĐ`;
    if (!min && max) return `Đến ${(max / 1000000).toFixed(0)} triệu VNĐ`;
    return `${(min / 1000000).toFixed(0)} - ${(max / 1000000).toFixed(0)} triệu VNĐ`;
  };

  const getScoreColor = (score) => {
    if (score >= 80) return 'bg-emerald-100 text-emerald-800 border-emerald-300';
    if (score >= 60) return 'bg-amber-100 text-amber-800 border-amber-300';
    return 'bg-slate-100 text-slate-700 border-slate-300';
  };

  return (
    <div className="workspace-page space-y-6">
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

      <p className="text-xs text-muted" role="status">Hiển thị Top 10 việc làm phù hợp nhất từ phân tích AI. {!loading && !error && `${filteredJobs.length}/${recommendations.length} việc làm.`}</p>
      {/* Thanh tìm kiếm & Bộ lọc */}
      <div className="card p-4 md:p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <label htmlFor={`${filterIdPrefix}-search`} className="sr-only">
              Tìm kiếm việc làm gợi ý theo vị trí hoặc công ty
            </label>
            <Search aria-hidden="true" className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              id={`${filterIdPrefix}-search`}
              type="search"
              placeholder="Tìm theo vị trí, công ty..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input pl-10 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor={`${filterIdPrefix}-category`} className="sr-only">
              Lọc theo ngành nghề
            </label>
            <select
              id={`${filterIdPrefix}-category`}
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="input w-full py-2.5 text-sm bg-white"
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
          </div>

          <div>
            <label htmlFor={`${filterIdPrefix}-job-type`} className="sr-only">
              Lọc theo hình thức làm việc
            </label>
            <select
              id={`${filterIdPrefix}-job-type`}
              value={selectedJobType}
              onChange={(e) => setSelectedJobType(e.target.value)}
              className="input w-full py-2.5 text-sm bg-white"
            >
              <option value="ALL">Tất cả hình thức</option>
              <option value="FULL_TIME">Toàn thời gian (Full-time)</option>
              <option value="PART_TIME">Bán thời gian (Part-time)</option>
              <option value="INTERNSHIP">Thực tập (Internship)</option>
              <option value="REMOTE">Làm việc từ xa (Remote)</option>
            </select>
          </div>

          <div>
            <label htmlFor={`${filterIdPrefix}-min-score`} className="sr-only">
              Lọc theo mức độ phù hợp
            </label>
            <select
              id={`${filterIdPrefix}-min-score`}
              value={minMatchScore}
              onChange={(e) => setMinMatchScore(Number(e.target.value))}
              className="input w-full py-2.5 text-sm bg-white"
            >
              <option value={0}>Tất cả điểm phù hợp</option>
              <option value={80}>Độ phù hợp cao (≥ 80%)</option>
              <option value={60}>Độ phù hợp trung bình (≥ 60%)</option>
            </select>
          </div>
        </div>
      </div>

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
          <button onClick={fetchRecommendations} className="btn-primary py-2 px-4 text-sm">
            Thử lại
          </button>
        </div>
      ) : filteredJobs.length === 0 ? (
        <div className="card p-12 text-center my-6">
          <Briefcase className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-ink font-semibold mb-1">Không có kết quả phù hợp trên trang này</h3>
          <p className="text-muted text-sm mb-4">
            Thử điều chỉnh bộ lọc hoặc cập nhật thêm kỹ năng trong hồ sơ cá nhân để nhận gợi ý tốt hơn.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
            {filteredJobs.map((item) => (
              <div key={item.id} className="workspace-match card card-hover p-5 flex flex-col justify-between group">
                <div>
                  <div className="workspace-match-head flex items-start justify-between gap-3 mb-3">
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
                    <div className={`workspace-match-score px-2.5 py-1 rounded-full text-xs font-bold border shrink-0 flex items-center gap-1 ${getScoreColor(item.matchScore)}`}>
                      <Sparkles className="w-3 h-3" />
                      <span>{item.matchScore == null ? 'Chưa đánh giá' : `Khớp ${item.matchScore}%`}</span>
                    </div>
                  </div>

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

                  {item.skills && item.skills.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {item.skills.slice(0, 4).map((skill) => (
                        <span key={skill.id || skill.name} className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded-md text-[11px] font-medium">
                          {skill.name || skill}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 mt-auto">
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

        </>
      )}

      {/* Modal Chi tiết AI Match Detail (Hiển thị đầy đủ 5 tiêu chí theo Kế hoạch Mục 4.7) */}
      {selectedJob && (
        <DashboardDialog labelledBy="candidate-match-title" onClose={() => setSelectedJob(null)}>
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl relative border border-[#e1e5de]">
            <button
              aria-label="Đóng"
              onClick={() => setSelectedJob(null)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-ink rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-jade-700 text-xs font-bold uppercase tracking-wider mb-2">
              <Sparkles className="w-4 h-4" /> Báo cáo phân tích AI Matching
            </div>

            <h2 id="candidate-match-title" className="pr-8 text-xl font-bold text-ink mb-1">{selectedJob.title}</h2>
            <p className="text-sm text-muted mb-4">{selectedJob.companyName} • {selectedJob.location}</p>

            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 mb-6 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="text-sm font-medium text-slate-700">Tổng điểm phù hợp:</span>
                <span className="text-base font-bold text-emerald-700">{selectedJob.matchScore == null ? 'Chưa đánh giá' : `${selectedJob.matchScore}%`}</span>
              </div>

              {/* Grid 5 tiêu chí trọng số: Kỹ năng (50%), Địa điểm (20%), Vị trí (15%), Lương (10%), KN (5%) */}
              {(() => {
                const salaryDisplay = getSalaryMatchDisplay(selectedJob);
                return (
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <div className="flex justify-between gap-2 text-slate-500">
                        <span>Khớp kỹ năng (50%)</span>
                        <span className="font-semibold text-slate-700">{Math.round(selectedJob.skillMatchScore || 0)}%</span>
                      </div>
                      <div className="w-full bg-slate-200 h-2 rounded-full mt-1 overflow-hidden">
                        <div className="bg-emerald-600 h-full" style={{ width: `${selectedJob.skillMatchScore || 0}%` }} />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between gap-2 text-slate-500">
                        <span>Khớp địa điểm (20%)</span>
                        <span className="font-semibold text-slate-700">{Math.round(selectedJob.locationMatchScore || 0)}%</span>
                      </div>
                      <div className="w-full bg-slate-200 h-2 rounded-full mt-1 overflow-hidden">
                        <div className="bg-emerald-600 h-full" style={{ width: `${selectedJob.locationMatchScore || 0}%` }} />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between gap-2 text-slate-500">
                        <span>Khớp vị trí / Ngành nghề (15%)</span>
                        <span className="font-semibold text-slate-700">{Math.round(selectedJob.titleCategoryMatchScore || 0)}%</span>
                      </div>
                      <div className="w-full bg-slate-200 h-2 rounded-full mt-1 overflow-hidden">
                        <div className="bg-emerald-600 h-full" style={{ width: `${selectedJob.titleCategoryMatchScore || 0}%` }} />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between gap-2 text-slate-500">
                        <span>Khớp mức lương (10%)</span>
                        <span className={`font-semibold ${salaryDisplay.evaluated ? 'text-slate-700' : 'text-amber-700'}`}>
                          {salaryDisplay.label}
                        </span>
                      </div>
                      {salaryDisplay.evaluated ? (
                        <div className="w-full bg-slate-200 h-2 rounded-full mt-1 overflow-hidden">
                          <div className="bg-amber-500 h-full" style={{ width: `${salaryDisplay.barWidth}%` }} />
                        </div>
                      ) : (
                        <div
                          className="w-full h-2 rounded-full mt-1 border border-dashed border-slate-300 bg-slate-100"
                          title="Chưa được đánh giá"
                        />
                      )}
                      {!salaryDisplay.evaluated && (
                        <p className="text-[11px] text-amber-700 mt-1">
                          Chưa được đánh giá; tổng điểm tạm thời chuẩn hóa trên 90% trọng số còn lại.
                        </p>
                      )}
                    </div>

                    <div className="col-span-2">
                      <div className="flex justify-between gap-2 text-slate-500">
                        <span>Khớp kinh nghiệm (5%)</span>
                        <span className="font-semibold text-slate-700">{Math.round(selectedJob.experienceMatchScore || 0)}%</span>
                      </div>
                      <div className="w-full bg-slate-200 h-2 rounded-full mt-1 overflow-hidden">
                        <div className="bg-emerald-600 h-full" style={{ width: `${selectedJob.experienceMatchScore || 0}%` }} />
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>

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
              </a>
            </div>
          </div>
        </DashboardDialog>
      )}
    </div>
  );
}