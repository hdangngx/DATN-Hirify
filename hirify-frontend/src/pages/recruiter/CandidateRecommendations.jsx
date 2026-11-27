import DashboardDialog from '../../components/DashboardDialog'
import React, { useState, useEffect, useRef } from 'react';
import {
  Users,
  Sparkles,
  Search,
  Filter,
  Briefcase,
  MapPin,
  Mail,
  Phone,
  FileText,
  ExternalLink,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Building2,
  UserCheck,
  Star,
  AlertCircle,
  Download,
  X
} from 'lucide-react';
import api from '../../services/api';
import candidateService from '../../services/candidateService';
import { useCompany } from '../../context/CompanyContext';
import CompanyApprovalGuard from '../../components/CompanyApprovalGuard';

/**
 * CandidateRecommendations Component
 * Màn hình Gợi ý Ứng viên AI dành cho Nhà tuyển dụng (Recruiter)
 *
 * Tương thích REST API Endpoint Backend:
 * GET /api/v1/recruiter/companies/{companyId}/jobs/{jobId}/recommended-candidates
 *
 * Chuẩn hóa bộ 5 trọng số khớp theo Kế hoạch Mục 4.7:
 * - Kỹ năng: 50%
 * - Địa điểm: 20%
 * - Chuyên môn / Vị trí: 15%
 * - Mức lương: 10%
 * - Kinh nghiệm: 5%
 */
const CandidateRecommendations = ({ companyId: propCompanyId, jobId: propJobId }) => {
  const { company: activeCompany, isApproved, reload } = useCompany();

  // State quản lý công ty & bài đăng
  const [companies, setCompanies] = useState([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState(propCompanyId || '');
  const [jobs, setJobs] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState(propJobId || '');

  // State dữ liệu ứng viên & phân trang
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);

  // State tìm kiếm & bộ lọc local
  const [searchTerm, setSearchTerm] = useState('');
  const [minMatchScore, setMinMatchScore] = useState(0);
  const [expandedCandidateId, setExpandedCandidateId] = useState(null);

  // State Modal xem CV
  const [selectedCvUrl, setSelectedCvUrl] = useState(null);
  const [showCvModal, setShowCvModal] = useState(false);

  const companyRequest = useRef(0);
  const candidateRequest = useRef(0);
  // 1. Tải danh sách công ty của Recruiter khi component mount
  useEffect(() => {
    if (!isApproved) {
      setCompanies([]);
      setJobs([]);
      setCandidates([]);
      setLoading(false);
      return;
    }
    fetchMyCompanies();
  }, [isApproved]);

  // 2. Tải danh sách bài đăng khi công ty được chọn
  useEffect(() => {
    if (!isApproved) return;
    if (selectedCompanyId) {
      fetchCompanyJobs(selectedCompanyId);
    } else {
      setJobs([]);
      setSelectedJobId('');
    }
    return () => { companyRequest.current++; };
  }, [selectedCompanyId, isApproved]);

  // 3. Tải danh sách ứng viên gợi ý khi công ty hoặc bài đăng được chọn
  useEffect(() => {
    if (!isApproved) return;
    if (selectedCompanyId) {
      fetchRecommendedCandidates(selectedCompanyId, selectedJobId, page);
    } else {
      setCandidates([]);
      setTotalPages(1);
      setTotalElements(0);
    }
    return () => { candidateRequest.current++; };
  }, [selectedCompanyId, selectedJobId, page, isApproved]);

  // Lấy danh sách công ty của Recruiter
  const fetchMyCompanies = async () => {
    try {
      const res = await api.get('/recruiter/companies');
      const companyData = res.data?.data || res.data || [];
      setCompanies(companyData);
      if (companyData.length > 0 && !selectedCompanyId) {
        const firstCompanyId = companyData[0].companyId || companyData[0].id;
        setSelectedCompanyId(firstCompanyId);
      }
    } catch (err) {
      console.error('Lỗi khi tải danh sách công ty:', err);
      setError('Không thể tải danh sách công ty bạn đang quản lý.');
    }
  };

  // Lấy danh sách bài đăng tuyển dụng của công ty
  const fetchCompanyJobs = async (compCompanyId) => {
    const id = ++companyRequest.current;
    try {
      const res = await api.get(`/recruiter/companies/${compCompanyId}/jobs`);
      if (id !== companyRequest.current) return;
      const jobData = res.data?.data?.content || res.data?.data || res.data || [];
      setJobs(jobData);
    } catch (err) {
      if (id !== companyRequest.current) return;
      console.error('Lỗi khi tải danh sách tin tuyển dụng:', err);
      setError('Không thể tải danh sách bài đăng của công ty.');
    }
  };

  // Lấy danh sách ứng viên gợi ý từ API AI Matching Backend (Chuẩn hóa minh bạch lỗi - Mục 5.1)
  const fetchRecommendedCandidates = async (compCompanyId, jId, pageNum = 0) => {
    const id = ++candidateRequest.current;
    setLoading(true);
    setError(null);
    try {
      const url = (!jId || jId === 'all')
        ? `/recruiter/companies/${compCompanyId}/recommended-candidates`
        : `/recruiter/companies/${compCompanyId}/jobs/${jId}/recommended-candidates`;
      const res = await api.get(
        url,
        { params: { page: pageNum, size: 10 } }
      );
      if (id !== candidateRequest.current) return;
      const responseData = res.data?.data || res.data;
      if (responseData && responseData.content) {
        setCandidates(responseData.content);
        setTotalPages(responseData.totalPages || 1);
        setTotalElements(responseData.totalElements || responseData.content.length);
      } else if (Array.isArray(responseData)) {
        setCandidates(responseData);
        setTotalPages(1);
        setTotalElements(responseData.length);
      } else {
        setCandidates([]);
        setTotalPages(1);
        setTotalElements(0);
      }
    } catch (err) {
      if (id !== candidateRequest.current) return;
      console.error('Lỗi khi tải danh sách gợi ý ứng viên AI:', err);
      const msg = err.response?.data?.message || err.message || '';
      let friendlyError = 'Không thể lấy dữ liệu gợi ý từ AI. Vui lòng kiểm tra lại sau.';

      // Bắt và chuẩn hóa thông điệp lỗi Quota 429 và Service gián đoạn 503
      if (err.response?.status === 429 || msg.includes('429') || msg.includes('Quota') || msg.includes('RESOURCE_EXHAUSTED')) {
        friendlyError = 'Hệ thống AI đang tạm thời đạt giới hạn lượt gọi miễn phí (Quota 429). Vui lòng đợi 1 phút hoặc thử lại sau.';
      } else if (err.response?.status === 503 || msg.includes('503') || msg.includes('UNAVAILABLE')) {
        friendlyError = 'Dịch vụ AI của nhà cung cấp đang tạm thời gián đoạn (HTTP 503). Vui lòng thử lại sau ít phút.';
      } else if (msg) {
        friendlyError = msg;
      }
      setError(friendlyError);

      // Tuân thủ cam kết 5.1: Minh bạch dữ liệu, không chèn ứng viên giả định (mock data)
      setCandidates([]);
      setTotalPages(1);
      setTotalElements(0);
    } finally {
      if (id === candidateRequest.current) setLoading(false);
    }
  };

  // Lọc dữ liệu local theo từ khóa và điểm phù hợp tối thiểu
  const filteredCandidates = candidates.filter((item) => {
    const candidate = item.candidate || {};
    const name = candidate.fullName || '';
    const headline = candidate.headline || '';
    const email = candidate.email || '';
    const matchesSearch =
      name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      headline.toLowerCase().includes(searchTerm.toLowerCase()) ||
      email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesScore = (item.matchScore || 0) >= minMatchScore;
    return matchesSearch && matchesScore;
  });

  // Xem CV trực tiếp
  const handleViewCv = async (resumeUrl) => {
    if (!resumeUrl) {
      alert('Ứng viên này chưa tải lên CV dạng tệp PDF.');
      return;
    }

    try {
      const blobUrl = await candidateService.viewResumePdf(resumeUrl);
      setSelectedCvUrl(blobUrl);
      setShowCvModal(true);
    } catch (error) {
      const status = error.response?.status;
      const msg = error.response?.data?.message;
      if (status === 401 || status === 403 || msg?.includes('chưa ứng tuyển')) {
        alert(
          'Ứng viên này chưa nộp hồ sơ ứng tuyển vào công ty của bạn.\n\nTheo chính sách bảo mật thông tin, nhà tuyển dụng chỉ có thể xem hồ sơ năng lực tóm tắt và đánh giá AI, không thể mở tệp CV gốc khi ứng viên chưa ứng tuyển.'
        );
      } else {
        alert(msg || 'Không thể tải CV.');
      }
    }
  };

  // Toggle xem chi tiết lý do AI
  const toggleExpand = (id) => {
    setExpandedCandidateId(expandedCandidateId === id ? null : id);
  };

  // Màu sắc badge điểm khớp
  const getScoreColor = (score) => {
    if (score >= 85) return 'bg-emerald-500 text-white';
    if (score >= 70) return 'bg-teal-500 text-white';
    if (score >= 50) return 'bg-amber-500 text-white';
    return 'bg-slate-500 text-white';
  };

  return (
    <div className="workspace-page space-y-6">
      {/* Header Màn hình */}
      <div className="workspace-page-header flex flex-col md:flex-row md:items-end justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Gợi ý ứng viên
            </h1>
          </div>
          <p className="workspace-description text-sm text-slate-600 dark:text-slate-400 mt-1">
            Trí tuệ nhân tạo (AI) phân tích và xếp hạng Top ứng viên đã nộp hồ sơ theo 5 tiêu chí phù hợp.
          </p>
        </div>
        {isApproved && (
          <button
            onClick={() => fetchRecommendedCandidates(selectedCompanyId, selectedJobId, page)}
            disabled={loading || !selectedCompanyId}
            className="btn-secondary flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold transition-all shrink-0 self-start md:self-auto disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Cập nhật gợi ý</span>
          </button>
        )}
      </div>

      {!isApproved ? (
        <CompanyApprovalGuard
          company={activeCompany}
          reload={reload}
          featureName="Gợi ý ứng viên phù hợp bằng AI"
        />
      ) : (
        <>
          {/* Thanh lựa chọn Công ty & Tin tuyển dụng */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm workspace-filters">
        {/* Chọn công ty */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
            Công ty quản lý
          </label>
          <div className="relative">
            <Building2 className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <select
              value={selectedCompanyId}
              onChange={(e) => { companyRequest.current++; candidateRequest.current++; setSelectedJobId(''); setJobs([]); setCandidates([]); setPage(0); setError(null); setLoading(false); setSelectedCompanyId(e.target.value); }}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            >
              {companies.map((c) => (
                <option key={c.companyId || c.id} value={c.companyId || c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Chọn tin tuyển dụng */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
            Bài đăng tuyển dụng cần gợi ý
          </label>
          <div className="relative">
            <Briefcase className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <select
              value={selectedJobId}
              onChange={(e) => {
                setSelectedJobId(e.target.value);
                setPage(0);
              }}
              disabled={jobs.length === 0}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none disabled:opacity-50"
            >
              {jobs.length === 0 ? (
                <option value="">Chưa có tin tuyển dụng nào</option>
              ) : (
                <>
                  <option value="">Tất cả bài đăng tuyển dụng ({jobs.length} tin)</option>
                  {jobs.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.title} ({j.location || 'Hà Nội'})
                    </option>
                  ))}
                </>
              )}
            </select>
          </div>
        </div>
      </div>

      {/* Thanh Tìm kiếm & Lọc Điểm Phù Hợp */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Tìm theo tên ứng viên, kỹ năng..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
          <Filter className="w-4 h-4 text-slate-500" />
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">
            Điểm khớp tối thiểu:
          </span>
          <select
            value={minMatchScore}
            onChange={(e) => setMinMatchScore(Number(e.target.value))}
            className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none"
          >
            <option value={0}>Tất cả trên trang</option>
            <option value={80}>≥ 80% (Xuất sắc)</option>
            <option value={70}>≥ 70% (Tốt)</option>
            <option value={50}>≥ 50% (Trung bình)</option>
          </select>
        </div>
      </div>

      <p className="text-xs text-muted" role="status">Hiển thị Top 10 ứng viên có điểm phù hợp cao nhất từ phân tích AI. {!loading && !error && `${filteredCandidates.length}/${candidates.length} ứng viên.`}</p>
      {/* Thông báo lỗi nếu có */}
      {error && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-sm flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 text-amber-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Danh sách ứng viên gợi ý */}
      {loading ? (
        <div className="py-16 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
          <div className="inline-block animate-spin rounded-full h-10 w-10 border-4 border-emerald-500 border-t-transparent mb-3"></div>
          <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
            Hirify AI đang đối soát kỹ năng và số năm kinh nghiệm...
          </p>
        </div>
      ) : error ? null : filteredCandidates.length === 0 ? (
        <div className="py-16 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8">
          <UserCheck className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            {selectedJobId
              ? 'Chưa có ứng viên nào nộp hồ sơ vào tin tuyển dụng này'
              : 'Chưa có ứng viên nào nộp hồ sơ vào các bài đăng của công ty'}
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
            {selectedJobId
              ? 'Hệ thống AI sẽ tự động phân tích và xếp hạng Top ứng viên ngay khi có ứng viên ứng tuyển vào vị trí này.'
              : 'Hệ thống AI sẽ tự động xếp hạng Top ứng viên ngay khi có hồ sơ nộp vào bất kỳ tin tuyển dụng nào của công ty.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredCandidates.map((item, idx) => {
            const candidate = item.candidate || {};
            const candId = candidate.id || idx;
            const isExpanded = expandedCandidateId === candId;
            const matchScore = item.matchScore || 0;
            const matchReasons = item.matchReasons || [];
            const skills = candidate.skills || [];

            return (
              <div
                key={candId}
                className="workspace-match card bg-white dark:bg-slate-900 p-4 sm:p-6"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                  {/* Cột thông tin ứng viên */}
                  <div className="flex-1 space-y-3">
                    <div className="flex items-start justify-between sm:justify-start gap-4">
                      {/* Avatar đại diện */}
                      <div className="workspace-match-avatar w-12 h-12 rounded-xl bg-jade-100 text-jade-900 font-semibold text-xl flex items-center justify-center shrink-0">
                        {candidate.fullName ? candidate.fullName.charAt(0).toUpperCase() : 'U'}
                      </div>
                      <div>
                        <div className="flex items-center gap-3 flex-wrap">
                          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                            {candidate.fullName || 'Ứng viên chưa đặt tên'}
                          </h3>
                          <span className={`workspace-score-chip px-3 py-0.5 rounded-full text-xs font-bold ${getScoreColor(matchScore)}`}>
                            {matchScore}% Khớp AI
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
                          {candidate.headline || candidate.desiredPosition || 'Chưa cập nhật vị trí chuyên môn'}
                        </p>
                        {item.jobTitle && (
                          <div className="flex items-center gap-1.5 mt-1 text-xs text-slate-500 dark:text-slate-400">
                            <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                            <span>Ứng tuyển vị trí: <strong className="text-emerald-700 dark:text-emerald-400 font-semibold">{item.jobTitle}</strong></span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Metadata: Kinh nghiệm, Địa điểm, Email, SĐT */}
                    <div className="flex flex-wrap gap-y-2 gap-x-4 text-xs font-medium text-slate-600 dark:text-slate-400 pt-1">
                      <div className="flex items-center gap-1.5">
                        <Award className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        <span>Kinh nghiệm: <strong>{candidate.experienceYears !== undefined ? `${candidate.experienceYears} năm` : 'Chưa rõ'}</strong></span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-slate-400" />
                        <span>{candidate.location || 'Hà Nội'}</span>
                      </div>
                      {candidate.email && (
                        <div className="flex items-center gap-1.5">
                          <Mail className="w-4 h-4 text-slate-400" />
                          <span>{candidate.email}</span>
                        </div>
                      )}
                      {candidate.phoneNumber && (
                        <div className="flex items-center gap-1.5">
                          <Phone className="w-4 h-4 text-slate-400" />
                          <span>{candidate.phoneNumber}</span>
                        </div>
                      )}
                    </div>

                    {/* Tóm tắt năng lực */}
                    {candidate.summary && (
                      <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                        <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-h-32 overflow-y-auto pr-1 thin-scrollbar whitespace-pre-line">
                          "{candidate.summary}"
                        </div>
                      </div>
                    )}

                    {/* Danh sách kỹ năng */}
                    {skills.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {skills.map((s, sIdx) => (
                          <span
                            key={s.id || sIdx}
                            className="px-2.5 py-1 rounded-lg text-xs font-medium bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60"
                          >
                            {typeof s === 'object' ? s.name : s}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Cột Thống kê Điểm AI 5 Tiêu Chí (Mục 4.7) & Nút hành động */}
                  <div className="w-full lg:w-72 shrink-0 space-y-3 bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-100 dark:border-slate-800/80">
                    <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                      Chi tiết điểm phù hợp
                    </h4>

                    <div className="space-y-2 text-xs">
                      {/* 1. Kỹ năng (50%) */}
                      <div>
                        <div className="flex justify-between font-medium mb-1 text-slate-600 dark:text-slate-400">
                          <span>Kỹ năng (50%)</span>
                          <span className="font-bold text-slate-900 dark:text-white">{Math.round(item.skillMatchScore || 0)}%</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                          <div className="h-full bg-jade-600 rounded-full" style={{ width: `${item.skillMatchScore || 0}%` }}></div>
                        </div>
                      </div>

                      {/* 2. Địa điểm (20%) */}
                      <div>
                        <div className="flex justify-between font-medium mb-1 text-slate-600 dark:text-slate-400">
                          <span>Địa điểm (20%)</span>
                          <span className="font-bold text-slate-900 dark:text-white">{Math.round(item.locationMatchScore || 0)}%</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                          <div className="h-full bg-cyan-500 rounded-full" style={{ width: `${item.locationMatchScore || 0}%` }}></div>
                        </div>
                      </div>

                      {/* 3. Chuyên môn / Vị trí (15%) */}
                      <div>
                        <div className="flex justify-between font-medium mb-1 text-slate-600 dark:text-slate-400">
                          <span>Chuyên môn (15%)</span>
                          <span className="font-bold text-slate-900 dark:text-white">{Math.round(item.titleCategoryMatchScore || 0)}%</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                          <div className="h-full bg-jade-600 rounded-full" style={{ width: `${item.titleCategoryMatchScore || 0}%` }}></div>
                        </div>
                      </div>

                      {/* 4. Mức lương (10%) */}
                      <div>
                        <div className="flex justify-between font-medium mb-1 text-slate-600 dark:text-slate-400">
                          <span>Mức lương (10%)</span>
                          <span className="font-bold text-slate-900 dark:text-white">{item.salaryMatchScore == null ? 'Chưa có dữ liệu' : `${Math.round(item.salaryMatchScore)}%`}</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                          <div className="h-full bg-jade-600 rounded-full" style={{ width: `${item.salaryMatchScore ?? 0}%` }}></div>
                        </div>
                      </div>

                      {/* 5. Kinh nghiệm (5%) */}
                      <div>
                        <div className="flex justify-between font-medium mb-1 text-slate-600 dark:text-slate-400">
                          <span>Kinh nghiệm (5%)</span>
                          <span className="font-bold text-slate-900 dark:text-white">{Math.round(item.experienceMatchScore || 0)}%</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                          <div className="h-full bg-jade-600 rounded-full" style={{ width: `${item.experienceMatchScore || 0}%` }}></div>
                        </div>
                      </div>
                    </div>

                    {/* Nút thao tác */}
                    <div className="pt-2 flex items-center gap-2">
                      <button
                        onClick={() => handleViewCv(candidate.resumeUrl)}
                        className="btn-primary flex-1 py-2 px-3 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-all flex items-center justify-center gap-1.5 shadow-sm shadow-emerald-600/20"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Xem CV</span>
                      </button>
                      <button
                        aria-expanded={isExpanded}
                        onClick={() => toggleExpand(candId)}
                        className="btn-secondary p-2 text-xs font-semibold rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 transition-all"
                        title="Chi tiết lý do AI"
                      >
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Phần mở rộng: Chi tiết lý do từ AI */}
                {isExpanded && matchReasons.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 bg-emerald-50/60 dark:bg-emerald-950/30 p-4 rounded-xl border border-emerald-100 dark:border-emerald-900/50">
                    <h5 className="text-xs font-bold text-emerald-900 dark:text-emerald-300 mb-2 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Lý do Hirify AI đánh giá phù hợp:
                    </h5>
                    <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                      {matchReasons.map((reason, rIdx) => (
                        <li key={rIdx} className="flex items-start gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0"></span>
                          <span>{reason}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal xem CV PDF */}
      {showCvModal && (
        <DashboardDialog labelledBy="recruiter-cv-title" onClose={() => setShowCvModal(false)}>
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl h-[85vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 id="recruiter-cv-title" className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FileText className="w-5 h-5 text-emerald-600" />
                <span>Xem CV Ứng viên</span>
              </h3>
              <button
                onClick={() => setShowCvModal(false)}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 font-bold"
              >
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 bg-slate-100 dark:bg-slate-950 p-2">
              <iframe
                src={selectedCvUrl}
                title="CV Candidate"
                className="w-full h-full rounded-xl border border-slate-200 dark:border-slate-800"
              />
            </div>
          </div>
        </DashboardDialog>
      )}
        </>
      )}
    </div>
  );
};

export default CandidateRecommendations;