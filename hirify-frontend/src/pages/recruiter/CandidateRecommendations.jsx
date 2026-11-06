import React, { useState, useEffect } from 'react';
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

/**
 * CandidateRecommendations Component
 * Màn hình Gợi ý Ứng viên AI dành cho Nhà tuyển dụng (Recruiter)
 * 
 * Tương thích REST API Endpoint Backend:
 * GET /api/v1/recruiter/companies/{companyId}/jobs/{jobId}/recommended-candidates
 * 
 * Đã chuẩn hóa bộ 5 trọng số khớp theo Kế hoạch Mục 4.7:
 * - Kỹ năng: 50%
 * - Địa điểm: 20%
 * - Chuyên môn / Vị trí: 15%
 * - Mức lương: 10%
 * - Kinh nghiệm: 5%
 */
const CandidateRecommendations = ({ companyId: propCompanyId, jobId: propJobId }) => {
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

  // 1. Tải danh sách công ty của Recruiter khi component mount
  useEffect(() => {
    fetchMyCompanies();
  }, []);

  // 2. Tải danh sách bài đăng khi công ty được chọn
  useEffect(() => {
    if (selectedCompanyId) {
      fetchCompanyJobs(selectedCompanyId);
    } else {
      setJobs([]);
      setSelectedJobId('');
    }
  }, [selectedCompanyId]);

  // 3. Tải danh sách ứng viên gợi ý khi bài đăng được chọn
  useEffect(() => {
    if (selectedCompanyId && selectedJobId) {
      fetchRecommendedCandidates(selectedCompanyId, selectedJobId, page);
    } else {
      setCandidates([]);
    }
  }, [selectedCompanyId, selectedJobId, page]);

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
      console.warn("Chưa kết nối API danh sách công ty, dùng dữ liệu giả lập:", err);
      const mockCompany = { companyId: 1, name: 'Công ty Công nghệ Hirify' };
      setCompanies([mockCompany]);
      setSelectedCompanyId(1);
    }
  };

  // Lấy danh sách bài đăng tuyển dụng của công ty
  const fetchCompanyJobs = async (compCompanyId) => {
    try {
      const res = await api.get(`/recruiter/companies/${compCompanyId}/jobs`);
      const jobData = res.data?.data?.content || res.data?.data || res.data || [];
      setJobs(jobData);
      if (jobData.length > 0 && !selectedJobId) {
        setSelectedJobId(jobData[0].id);
      }
    } catch (err) {
      console.warn("Chưa kết nối API bài đăng công ty, dùng dữ liệu mẫu:", err);
      const mockJob = { id: 101, title: 'Java Backend Developer (Spring Boot)' };
      setJobs([mockJob]);
      setSelectedJobId(101);
    }
  };

  // Lấy danh sách ứng viên gợi ý từ API AI Matching Backend
  const fetchRecommendedCandidates = async (compCompanyId, jId, pageNum = 0) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(
        `/recruiter/companies/${compCompanyId}/jobs/${jId}/recommended-candidates`,
        { params: { page: pageNum, size: 10 } }
      );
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
      }
    } catch (err) {
      console.error("Lỗi khi tải danh sách gợi ý ứng viên AI:", err);
      setError("Không thể lấy dữ liệu gợi ý từ AI. Đang hiển thị dữ liệu minh họa.");
      setCandidates(getMockRecommendedCandidates());
      setTotalPages(1);
      setTotalElements(2);
    } finally {
      setLoading(false);
    }
  };

  // Mock data dự phòng (cập nhật đầy đủ salaryMatchScore)
  const getMockRecommendedCandidates = () => [
    {
      candidate: {
        id: 1,
        fullName: 'Trần Văn Ứng',
        email: 'candidate@gmail.com',
        phoneNumber: '0903333333',
        location: 'Hà Nội',
        headline: 'Java Backend Developer (Spring Boot & PostgreSQL)',
        desiredPosition: 'Software Engineer / Java Developer',
        summary: 'Lập trình viên Java Backend 2 năm kinh nghiệm, thành thạo Spring Boot, RESTful API và PostgreSQL.',
        experienceYears: 2,
        resumeUrl: '/api/v1/resumes/files/demo-cv.pdf',
        skills: [
          { id: 1, name: 'Java' },
          { id: 2, name: 'Spring Boot' },
          { id: 3, name: 'PostgreSQL' },
          { id: 6, name: 'Docker' }
        ]
      },
      matchScore: 92,
      matchReasons: [
        'Trùng khớp 4/4 kỹ năng bắt buộc (Java, Spring Boot, PostgreSQL, Docker)',
        'Mức lương đáp ứng kỳ vọng và chính sách đãi ngộ của công ty',
        'Địa điểm cư trú phù hợp tại Hà Nội',
        'Vị trí mong muốn khớp hoàn toàn với tiêu đề công việc'
      ],
      skillMatchScore: 95.0,
      locationMatchScore: 100.0,
      titleCategoryMatchScore: 85.0,
      salaryMatchScore: 100.0,
      experienceMatchScore: 90.0
    },
    {
      candidate: {
        id: 2,
        fullName: 'Nguyễn Thị Minh',
        email: 'minh.nguyen@example.com',
        phoneNumber: '0912345678',
        location: 'Hà Nội',
        headline: 'Fullstack Developer (ReactJS & Java)',
        desiredPosition: 'Backend Developer',
        summary: '3 năm kinh nghiệm phát triển hệ thống web, chuyên sâu Java Spring và ReactJS.',
        experienceYears: 3,
        resumeUrl: null,
        skills: [
          { id: 1, name: 'Java' },
          { id: 2, name: 'Spring Boot' },
          { id: 4, name: 'ReactJS' }
        ]
      },
      matchScore: 78,
      matchReasons: [
        'Trùng khớp 2/4 kỹ năng chính (Java, Spring Boot)',
        'Mức lương và chế độ đãi ngộ phù hợp',
        'Địa điểm cư trú phù hợp tại Hà Nội'
      ],
      skillMatchScore: 70.0,
      locationMatchScore: 100.0,
      titleCategoryMatchScore: 75.0,
      salaryMatchScore: 90.0,
      experienceMatchScore: 85.0
    }
  ];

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
  const handleViewCv = (resumeUrl) => {
    if (!resumeUrl) {
      alert("Ứng viên này chưa tải lên CV dạng tệp PDF.");
      return;
    }
    setSelectedCvUrl(resumeUrl);
    setShowCvModal(true);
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
    <div className="space-y-6">
      {/* Header Màn hình */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <Sparkles className="w-6 h-6 animate-pulse" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Gợi ý Ứng viên AI (AI Candidate Matching)
            </h1>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Hệ thống Hirify AI tự động đối soát kỹ năng, vị trí, địa điểm, mức lương và kinh nghiệm để gợi ý ứng viên phù hợp nhất.
          </p>
        </div>
        <button
          onClick={() => fetchRecommendedCandidates(selectedCompanyId, selectedJobId, page)}
          disabled={loading || !selectedJobId}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold transition-all shrink-0 self-start md:self-auto disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Cập nhật gợi ý</span>
        </button>
      </div>

      {/* Thanh lựa chọn Công ty & Tin tuyển dụng */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        {/* Chọn công ty */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
            Công ty quản lý
          </label>
          <div className="relative">
            <Building2 className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <select
              value={selectedCompanyId}
              onChange={(e) => setSelectedCompanyId(e.target.value)}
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
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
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
                jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title} ({j.location || 'Hà Nội'})
                  </option>
                ))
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
            <option value={0}>Tất cả ({totalElements})</option>
            <option value={80}>≥ 80% (Xuất sắc)</option>
            <option value={70}>≥ 70% (Tốt)</option>
            <option value={50}>≥ 50% (Trung bình)</option>
          </select>
        </div>
      </div>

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
      ) : filteredCandidates.length === 0 ? (
        <div className="py-16 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8">
          <UserCheck className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Chưa tìm thấy ứng viên phù hợp
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
            Thử giảm mức điểm khớp tối thiểu hoặc chọn bài đăng tuyển dụng khác để xem gợi ý.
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
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-emerald-500/50 transition-all p-6 shadow-sm hover:shadow-md"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                  {/* Cột thông tin ứng viên */}
                  <div className="flex-1 space-y-3">
                    <div className="flex items-start justify-between sm:justify-start gap-4">
                      {/* Avatar đại diện */}
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white font-bold text-xl flex items-center justify-center shrink-0 shadow-md shadow-emerald-500/20">
                        {candidate.fullName ? candidate.fullName.charAt(0).toUpperCase() : 'U'}
                      </div>
                      <div>
                        <div className="flex items-center gap-3 flex-wrap">
                          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                            {candidate.fullName || 'Ứng viên chưa đặt tên'}
                          </h3>
                          <span className={`px-3 py-0.5 rounded-full text-xs font-bold ${getScoreColor(matchScore)}`}>
                            {matchScore}% Khớp AI
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
                          {candidate.headline || candidate.desiredPosition || 'Chưa cập nhật vị trí chuyên môn'}
                        </p>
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
                      <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
                        "{candidate.summary}"
                      </p>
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
                      Phân rã điểm khớp AI (Mục 4.7):
                    </h4>
                    <div className="space-y-2 text-xs">
                      {/* 1. Kỹ năng (50%) */}
                      <div>
                        <div className="flex justify-between font-medium mb-1 text-slate-600 dark:text-slate-400">
                          <span>Kỹ năng (50%)</span>
                          <span className="font-bold text-slate-900 dark:text-white">{Math.round(item.skillMatchScore || 0)}%</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                          <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${item.skillMatchScore || 0}%` }}></div>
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
                          <div className="h-full bg-teal-500 rounded-full" style={{ width: `${item.titleCategoryMatchScore || 0}%` }}></div>
                        </div>
                      </div>

                      {/* 4. Mức lương (10%) - Bổ sung đồng bộ */}
                      <div>
                        <div className="flex justify-between font-medium mb-1 text-slate-600 dark:text-slate-400">
                          <span>Mức lương (10%)</span>
                          <span className="font-bold text-slate-900 dark:text-white">{Math.round(item.salaryMatchScore || 100)}%</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                          <div className="h-full bg-amber-500 rounded-full" style={{ width: `${item.salaryMatchScore || 100}%` }}></div>
                        </div>
                      </div>

                      {/* 5. Kinh nghiệm (5%) */}
                      <div>
                        <div className="flex justify-between font-medium mb-1 text-slate-600 dark:text-slate-400">
                          <span>Kinh nghiệm (5%)</span>
                          <span className="font-bold text-slate-900 dark:text-white">{Math.round(item.experienceMatchScore || 0)}%</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                          <div className="h-full bg-purple-500 rounded-full" style={{ width: `${item.experienceMatchScore || 0}%` }}></div>
                        </div>
                      </div>
                    </div>

                    {/* Nút thao tác */}
                    <div className="pt-2 flex items-center gap-2">
                      <button
                        onClick={() => handleViewCv(candidate.resumeUrl)}
                        className="flex-1 py-2 px-3 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-all flex items-center justify-center gap-1.5 shadow-sm shadow-emerald-600/20"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Xem CV</span>
                      </button>
                      <button
                        onClick={() => toggleExpand(candId)}
                        className="p-2 text-xs font-semibold rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 transition-all"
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

      {/* Phân trang */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Trang {page + 1} / {totalPages} (Tổng cộng {totalElements} ứng viên)
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage(Math.max(0, page - 1))}
              disabled={page === 0}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 disabled:opacity-50"
            >
              Trang trước
            </button>
            <button
              onClick={() => setPage(Math.min(totalPages - 1, page + 1))}
              disabled={page >= totalPages - 1}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 disabled:opacity-50"
            >
              Trang sau
            </button>
          </div>
        </div>
      )}

      {/* Modal xem CV PDF */}
      {showCvModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl h-[85vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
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
        </div>
      )}
    </div>
  );
};

export default CandidateRecommendations;