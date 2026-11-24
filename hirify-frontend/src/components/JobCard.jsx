import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext';
import savedJobsApi from '../services/savedJobsApi';
import {
  Building2,
  MapPin,
  Briefcase,
  DollarSign,
  Clock,
  Bookmark,
  BookmarkCheck,
  Sparkles,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  ArrowUpRight,
  Award,
  Zap,
} from 'lucide-react';

/**
 * JobCard Component
 * Hiển thị thẻ thông tin công việc dùng chung cho các màn hình:
 * - Màn hình công khai: Danh sách việc làm, Trang chủ, Chi tiết công ty
 * - Màn hình Candidate: Việc làm đã lưu, Gợi ý việc làm AI
 *
 * Dữ liệu việc làm được lấy từ backend REST API.
 */
const JobCard = ({
  job,
  isSaved: initialIsSaved = false,
  onSaveToggle,
  onApply,
  showMatchDetails = true,
  compact = false,
  presentation = 'default',
}) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isSaved, setIsSaved] = useState(initialIsSaved);
  const [saving, setSaving] = useState(false);
  const [showMatchReasons, setShowMatchReasons] = useState(false);

  useEffect(() => {
    let active = true;
    if (!job?.id || user?.role !== 'candidate') {
      setIsSaved(false);
      return;
    }
    const reload = () => {
      savedJobsApi.getIds().then(ids => {
        if (active) setIsSaved(ids.includes(Number(job.id)));
      }).catch(() => {
        if (active) setIsSaved(false);
      });
    };
    reload();
    window.addEventListener('hirify:saved-jobs-changed', reload);
    return () => {
      active = false;
      window.removeEventListener('hirify:saved-jobs-changed', reload);
    };
  }, [job?.id, user?.role]);

  if (!job) return null;

  // Chuẩn hóa hiển thị nhãn hình thức làm việc sang tiếng Việt chuẩn
  const getJobTypeLabel = (type) => {
    if (type == null || String(type).trim() === '') {
      return 'Chưa cập nhật';
    }

    const normalized = String(type)
      .trim()
      .toUpperCase()
      .replace(/[\s-]+/g, '_');

    switch (normalized) {
      case 'FULL_TIME':
      case 'TOAN_THOI_GIAN':
        return 'Toàn thời gian';
      case 'PART_TIME':
      case 'BAN_THOI_GIAN':
        return 'Bán thời gian';
      case 'INTERNSHIP':
      case 'INTERN':
      case 'THUC_TAP':
        return 'Thực tập';
      case 'REMOTE':
      case 'LAM_TU_XA':
      case 'TU_XA':
        return 'Làm từ xa';
      default:
        return String(type).trim();
    }
  };

  // Chuẩn hóa dữ liệu trả về từ backend
  const id = job.id;
  const title = job.title || 'Vị trí chưa cập nhật';
  const companyName = job.company?.name || job.companyName || (typeof job.company === 'string' ? job.company : null) || 'Chưa cập nhật công ty';
  const companyLogo = job.company?.logoUrl || job.companyLogo || job.logo || null;
  const location = job.location || 'Chưa cập nhật';
  const jobType = getJobTypeLabel(job.jobType || job.type);
  const level = job.level || job.experience || 'Chưa cập nhật';

  // Định dạng mức lương
  const formatSalary = () => {
    if (job.minSalary !== undefined && job.maxSalary !== undefined) {
      if (!job.minSalary && !job.maxSalary) return 'Thỏa thuận';
      const minMil = (job.minSalary / 1000000).toLocaleString('vi-VN');
      const maxMil = (job.maxSalary / 1000000).toLocaleString('vi-VN');
      return `${minMil} - ${maxMil} triệu VNĐ`;
    }
    if (job.salary) return job.salary;
    return 'Thỏa thuận';
  };

  // Chuẩn hóa danh sách kỹ năng
  const skillsList = Array.isArray(job.skills)
    ? job.skills.map((s) => (typeof s === 'object' ? s.name : s))
    : [];

  // Thông tin AI Matching
  const matchScore = job.matchScore !== undefined ? job.matchScore : null;
  const matchReasons = job.matchReasons || job.reasons || [];
  const skillMatchScore = job.skillMatchScore;
  const locationMatchScore = job.locationMatchScore;
  const experienceMatchScore = job.experienceMatchScore;
  const titleCategoryMatchScore = job.titleCategoryMatchScore;

  // Xử lý lưu bài đăng
  const handleSaveClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (user?.role !== 'candidate') {
      if (user) window.alert('Chỉ tài khoản ứng viên mới có thể lưu việc làm.');
      else navigate('/login');
      return;
    }
    if (saving) return;
    setSaving(true);
    const newSavedState = !isSaved;
    try {
      if (newSavedState) await savedJobsApi.save(id);
      else await savedJobsApi.unsave(id);
      setIsSaved(newSavedState);
      if (onSaveToggle) onSaveToggle(job, newSavedState);
    } catch (error) {
      window.alert(error?.response?.data?.message || 'Không thể thay đổi việc làm đã lưu.');
    } finally {
      setSaving(false);
    }
  };

  // Xác định màu sắc điểm phù hợp AI
  const getMatchScoreBadgeColor = (score) => {
    if (score >= 85) {
      return 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-700';
    }
    if (score >= 70) {
      return 'bg-teal-100 text-teal-800 border-teal-300 dark:bg-teal-900/40 dark:text-teal-300 dark:border-teal-700';
    }
    if (score >= 50) {
      return 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-700';
    }
    return 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300';
  };

  // The public presentation is opt-in; Candidate cards retain their existing UI and matching controls.
  if (presentation === 'editorial') return (
    <article className="hx-job-card">
      <div className="hx-job-brand"><span className="hx-company-monogram">{companyLogo ? <img src={companyLogo} alt="" loading="lazy" /> : <Building2 size={23} aria-hidden="true" />}</span><span>{companyName}</span>
        <button type="button" onClick={handleSaveClick} disabled={saving} aria-pressed={isSaved} aria-label={isSaved ? `Bỏ lưu ${title}` : `Lưu ${title}`} className="hx-save">{isSaved ? <BookmarkCheck size={20} /> : <Bookmark size={20} />}</button>
      </div>
      <h3><Link viewTransition to={`/jobs/${id}`}>{title}</Link></h3>
      <div className="hx-job-salary"><span>{formatSalary()}</span><small>Mức lương</small></div>
      <ul className="hx-job-facts"><li><MapPin size={15} aria-hidden="true" />{location}</li><li><Briefcase size={15} aria-hidden="true" />{jobType}</li><li><Award size={15} aria-hidden="true" />{level}</li></ul>
      {skillsList.length > 0 && <div className="hx-job-skills">{skillsList.slice(0, 4).map((skill, i) => <span key={i}>{skill}</span>)}{skillsList.length > 4 && <span>+{skillsList.length - 4}</span>}</div>}
      <div className="hx-job-footer"><span><Clock size={14} aria-hidden="true" />{job.createdAt ? new Date(job.createdAt).toLocaleDateString('vi-VN') : 'Đang tuyển'}</span><Link viewTransition to={`/jobs/${id}`}>Xem việc làm <ArrowUpRight size={17} aria-hidden="true" /></Link></div>
    </article>
  );

  return (
    <div
      className={`market-job-card group relative bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-emerald-500/50 dark:hover:border-emerald-500/50 hover:shadow-xl hover:shadow-emerald-950/5 transition-all duration-300 overflow-hidden ${
        compact ? 'p-4' : 'p-6'
      }`}
    >
      {/* Header thoi gian / Badge AI Phù hợp */}
      <div className="market-job-head flex items-start justify-between gap-4 mb-4">
        <div className="market-job-identity flex items-center gap-3">
          {/* Logo công ty */}
          <div className="market-job-logo w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-emerald-600 dark:text-emerald-400 font-bold text-lg overflow-hidden shrink-0 group-hover:scale-105 transition-transform">
            {companyLogo ? (
              <img src={companyLogo} alt={companyName} className="w-full h-full object-cover" />
            ) : (
              <Building2 className="w-6 h-6" />
            )}
          </div>
          <div className="market-job-name">
            <h3 className="font-semibold text-slate-900 dark:text-white text-lg group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors line-clamp-1">
              <Link to={`/jobs/${id}`}>{title}</Link>
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 font-medium line-clamp-1">
              {companyName}
            </p>
          </div>
        </div>

        {/* Action Button: Save Job */}
        <button
          type="button"
          aria-label="Lưu việc làm"
          aria-pressed={isSaved}
          onClick={handleSaveClick}
          disabled={saving}
          title={isSaved ? 'Bỏ lưu việc làm' : 'Lưu việc làm'}
          className={`market-job-save p-2.5 rounded-xl border transition-all shrink-0 ${
            isSaved
              ? 'bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-400 dark:border-emerald-800'
              : 'bg-slate-50 text-slate-400 border-slate-200 hover:text-emerald-600 hover:border-emerald-300 dark:bg-slate-800 dark:text-slate-500 dark:border-slate-700 dark:hover:text-emerald-400'
          }`}
        >
          {isSaved ? (
            <BookmarkCheck className="w-5 h-5 fill-emerald-600 dark:fill-emerald-400" />
          ) : (
            <Bookmark className="w-5 h-5" />
          )}
        </button>
      </div>

      {/* Thông tin chính: Lương, Địa điểm, Hình thức, Cấp bậc */}
      <div className="market-job-meta grid grid-cols-2 sm:grid-cols-4 gap-2 py-3 px-3.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl mb-4 text-xs font-medium text-slate-700 dark:text-slate-300">
        <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-semibold">
          <DollarSign className="w-4 h-4 shrink-0" />
          <span className="truncate">{formatSalary()}</span>
        </div>
        <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
          <MapPin className="w-4 h-4 shrink-0 text-slate-400" />
          <span className="truncate">{location}</span>
        </div>
        <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
          <Briefcase className="w-4 h-4 shrink-0 text-slate-400" />
          <span className="truncate">{jobType}</span>
        </div>
        <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
          <Award className="w-4 h-4 shrink-0 text-slate-400" />
          <span className="truncate">{level}</span>
        </div>
      </div>

      {/* Tag kỹ năng */}
      {skillsList.length > 0 && (
        <div className="market-job-tags flex flex-wrap gap-1.5 mb-4">
          {skillsList.slice(0, 5).map((skill, idx) => (
            <span
              key={idx}
              className="px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/50"
            >
              {skill}
            </span>
          ))}
          {skillsList.length > 5 && (
            <span className="px-2 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
              +{skillsList.length - 5}
            </span>
          )}
        </div>
      )}

      {/* AI Matching Score & Reasons Section (Nếu có điểm khớp từ AI) */}
      {matchScore !== null && showMatchDetails && (
        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${getMatchScoreBadgeColor(
                  matchScore
                )}`}
              >
                <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                <span>Khớp AI: {matchScore}%</span>
              </span>
              {/* Điểm chi tiết nhỏ */}
              {skillMatchScore !== undefined && (
                <span className="hidden md:inline-flex text-[11px] text-slate-500 dark:text-slate-400">
                  (Kỹ năng: {Math.round(skillMatchScore)}% | Vị trí:{' '}
                  {Math.round(titleCategoryMatchScore || 0)}%)
                </span>
              )}
            </div>
            {matchReasons.length > 0 && (
              <button
                onClick={() => setShowMatchReasons(!showMatchReasons)}
                className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
              >
                <span>{showMatchReasons ? 'Ẩn lý do' : 'Xem lý do AI'}</span>
                {showMatchReasons ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            )}
          </div>

          {/* Danh sách lý do khớp từ AI */}
          {showMatchReasons && matchReasons.length > 0 && (
            <div className="mt-3 p-3 bg-emerald-50/50 dark:bg-emerald-950/20 rounded-xl border border-emerald-100 dark:border-emerald-900/40 text-xs space-y-1.5 animate-fadeIn">
              <p className="font-semibold text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-emerald-600" />
                Phân tích mức độ phù hợp từ Hirify AI:
              </p>
              <ul className="space-y-1 pl-1">
                {matchReasons.map((reason, idx) => (
                  <li key={idx} className="flex items-start gap-1.5 text-slate-700 dark:text-slate-300">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Footer Hành động */}
      <div className="market-job-foot mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
        <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
          <Clock className="w-3.5 h-3.5" />
          <span>{job.createdAt ? new Date(job.createdAt).toLocaleDateString('vi-VN') : 'Đang tuyển'}</span>
        </span>
        <div className="flex items-center gap-2">
          {onApply && (
            <button
              onClick={() => onApply(job)}
              className="px-4 py-2 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-all shadow-md shadow-emerald-600/20"
            >
              Ứng tuyển nhanh
            </button>
          )}
          <Link
            to={`/jobs/${id}`}
            className="market-job-detail px-4 py-2 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 transition-all flex items-center gap-1"
          >
            <span>Chi tiết</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default JobCard;