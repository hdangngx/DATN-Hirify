import { useEffect, useState, useRef } from 'react'
import {
  FileText,
  Upload,
  Sparkles,
  Trash2,
  ExternalLink,
  CheckCircle2,
  Star,
  AlertCircle,
  Loader2,
  FileCheck,
  Zap,
  Eye,
  Plus,
  X,
} from 'lucide-react'
import PageHeader from '../../components/PageHeader'
import { DashboardFormDialog } from '../../components/DashboardDialog'
import EmptyState from '../../components/EmptyState'
import candidateService from '../../services/candidateService'
import { openResumePdf } from '../../services/resumeFileService'
import {
  CV_POLLING_INTERVAL_MS,
  buildApplyCvReviewPayload,
  createReviewFormFromParsedData,
  detectParsingTransitions,
  hasParsingResumes,
} from '../../utils/cvParsingHelpers'

export default function CandidateCV() {
  const [resumes, setResumes] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [parsingId, setParsingId] = useState(null)
  const [applyingProfile, setApplyingProfile] = useState(false)
  const [loadingParsedId, setLoadingParsedId] = useState(null)
  const [viewingId, setViewingId] = useState(null)
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [showParsedModal, setShowParsedModal] = useState(false)
  const [activeResume, setActiveResume] = useState(null)
  const [parsedData, setParsedData] = useState(null)
  const [reviewForm, setReviewForm] = useState(() => createReviewFormFromParsedData(null))
  const [skillInput, setSkillInput] = useState('')
  const [skillCatalog, setSkillCatalog] = useState([])

  // Form state (Upload)
  const [title, setTitle] = useState('')
  const [file, setFile] = useState(null)
  const [isDefault, setIsDefault] = useState(false)
  const [toast, setToast] = useState({ show: false, message: '', type: 'info' })
  const parseTrigger = useRef(null)
  const fileInputRef = useRef(null)
  const resumesRef = useRef([])
  resumesRef.current = resumes
  const toastTimerRef = useRef(null)

  // Khóa đồng bộ chống spam click tác vụ AI (Mục 5.2)
  const isActionRunningRef = useRef(false)

  // Biến cờ: Bất kỳ tác vụ AI/Upload/Apply nào đang chạy
  const isAnyAiBusy = parsingId !== null || applyingProfile || uploading

  useEffect(() => {
    fetchResumes()
    candidateService.getAllSkills()
      .then((list) => setSkillCatalog(Array.isArray(list) ? list : []))
      .catch(() => {})
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    }
  }, [])

  // Tự động polling trạng thái CV mỗi 2.5s khi còn CV ở trạng thái PARSING
  const needsPolling = hasParsingResumes(resumes)
  useEffect(() => {
    if (!needsPolling) return undefined

    let cancelled = false
    let inFlight = false

    const pollStatuses = async () => {
      if (cancelled || inFlight) return
      inFlight = true
      try {
        const nextResumes = await candidateService.getMyResumes()
        if (cancelled || !Array.isArray(nextResumes)) return

        const { completed, failed } = detectParsingTransitions(resumesRef.current, nextResumes)
        setResumes(nextResumes)

        if (completed.length > 0) {
          showNotification(
            completed.length === 1
              ? `CV "${completed[0].title}" đã phân tích AI xong. Nhấn "Xem kết quả phân tích" để kiểm tra trước khi cập nhật hồ sơ.`
              : `Đã hoàn tất phân tích AI cho ${completed.length} CV. Hãy xem kết quả trước khi cập nhật hồ sơ.`,
            'success'
          )
        } else if (failed.length > 0) {
          showNotification(
            `Không thể phân tích CV "${failed[0].title}". Vui lòng thử phân tích lại.`,
            'error'
          )
        }
      } catch {
        // Bỏ qua lỗi mạng tạm thời trong chu kỳ polling nền
      } finally {
        inFlight = false
      }
    }

    const timer = setInterval(pollStatuses, CV_POLLING_INTERVAL_MS)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [needsPolling])

  const showNotification = (message, type = 'info') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    setToast({ show: true, message, type })
    toastTimerRef.current = setTimeout(() => {
      setToast({ show: false, message: '', type: 'info' })
    }, type === 'error' ? 6000 : 5000)
  }

  const fetchResumes = async ({ silent = false } = {}) => {
    try {
      if (!silent) setLoading(true)
      const data = await candidateService.getMyResumes()
      setResumes(Array.isArray(data) ? data : [])
    } catch (error) {
      if (!silent) {
        showNotification(
          error?.response?.data?.message || 'Không thể tải danh sách CV của bạn.',
          'error'
        )
      }
    } finally {
      if (!silent) setLoading(false)
    }
  }

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0]
    if (selectedFile) {
      if (selectedFile.type !== 'application/pdf') {
        showNotification('Chỉ hỗ trợ tệp định dạng PDF.', 'error')
        return
      }
      if (selectedFile.size > 5 * 1024 * 1024) {
        showNotification('Kích thước tệp không được vượt quá 5MB.', 'error')
        return
      }
      setFile(selectedFile)
      if (!title) {
        const nameWithoutExt = selectedFile.name.replace(/\.[^/.]+$/, '')
        setTitle(nameWithoutExt)
      }
    }
  }

  const handleUpload = async (e) => {
    e.preventDefault()
    if (!file) {
      showNotification('Vui lòng chọn tệp CV PDF.', 'error')
      return
    }
    if (!title.trim()) {
      showNotification('Vui lòng nhập tiêu đề cho CV.', 'error')
      return
    }

    if (isActionRunningRef.current || uploading) return
    isActionRunningRef.current = true

    try {
      setUploading(true)
      const formData = new FormData()
      formData.append('file', file)
      formData.append('title', title.trim())
      formData.append('isDefault', isDefault)

      const created = await candidateService.uploadResume(formData)
      showNotification(
        created?.parsingStatus === 'PARSING'
          ? 'Tải CV lên thành công! AI đang phân tích ngầm — trạng thái sẽ tự cập nhật.'
          : 'Tải CV lên thành công!',
        'success'
      )
      setShowUploadModal(false)
      resetForm()
      await fetchResumes({ silent: true })
    } catch (error) {
      showNotification(
        error?.response?.data?.message || 'Không thể tải CV lên.',
        'error'
      )
    } finally {
      isActionRunningRef.current = false
      setUploading(false)
    }
  }

  const handleViewPdf = async (resume) => {
    if (!resume.fileUrl) {
      showNotification('CV chưa có đường dẫn tệp.', 'error')
      return
    }
    try {
      setViewingId(resume.id)
      await openResumePdf(resume.fileUrl)
    } catch (err) {
      showNotification(err?.message || 'Không thể mở CV của bạn.', 'error')
    } finally {
      setViewingId(null)
    }
  }

  const handleSetDefault = async (resumeId) => {
    if (isActionRunningRef.current) return
    try {
      const target = resumes.find((r) => r.id === resumeId)
      if (!target) return
      await candidateService.updateResume(resumeId, {
        title: target.title,
        fileUrl: target.fileUrl,
        isDefault: true,
      })
      showNotification('Đã đặt CV làm mặc định.', 'success')
      fetchResumes({ silent: true })
    } catch (error) {
      showNotification(
        error?.response?.data?.message || 'Không thể cập nhật CV mặc định.',
        'error'
      )
    }
  }

  const openReviewModal = (resume, data) => {
    setActiveResume(resume)
    setParsedData(data || null)
    setReviewForm(createReviewFormFromParsedData(data))
    setSkillInput('')
    setShowParsedModal(true)
  }

  // Mở kết quả đã lưu — KHÔNG gọi lại Gemini
  const handleViewParsedResult = async (resume) => {
    if (resume.parsedData) {
      openReviewModal(resume, resume.parsedData)
      return
    }
    try {
      setLoadingParsedId(resume.id)
      const saved = await candidateService.getSavedParsedResume(resume.id)
      if (saved) {
        setResumes((prev) =>
          prev.map((item) => (item.id === resume.id ? { ...item, parsedData: saved } : item))
        )
      }
      openReviewModal(resume, saved || null)
    } catch (error) {
      showNotification(
        error?.response?.data?.message || 'Không thể tải kết quả phân tích đã lưu.',
        'error'
      )
    } finally {
      setLoadingParsedId(null)
    }
  }

  // Phân tích (hoặc phân tích lại) bằng AI và lưu kết quả theo CV — KHÔNG tự ghi đè hồ sơ
  const handleParseCv = async (resume) => {
    if (isActionRunningRef.current || isAnyAiBusy) return
    isActionRunningRef.current = true

    try {
      setParsingId(resume.id)
      const result = await candidateService.parseResume(resume.id)
      setResumes((prev) =>
        prev.map((item) =>
          item.id === resume.id
            ? { ...item, parsingStatus: 'SUCCESS', parsedData: result }
            : item
        )
      )
      openReviewModal({ ...resume, parsingStatus: 'SUCCESS', parsedData: result }, result)
      showNotification('Phân tích CV bằng AI xong. Vui lòng kiểm tra trước khi cập nhật hồ sơ.', 'success')
    } catch (error) {
      await fetchResumes({ silent: true })
      showNotification(
        error?.response?.data?.message || 'Không thể phân tích dữ liệu CV.',
        'error'
      )
    } finally {
      isActionRunningRef.current = false
      setParsingId(null)
    }
  }

  const handleAddSkill = () => {
    const clean = skillInput.trim()
    if (!clean) return
    setReviewForm((prev) => {
      if (prev.skills.some((s) => s.toLowerCase() === clean.toLowerCase())) {
        return prev
      }
      return { ...prev, skills: [...prev.skills, clean] }
    })
    setSkillInput('')
  }

  const handleRemoveSkill = (skillToRemove) => {
    setReviewForm((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skillToRemove),
    }))
  }

  // Xác nhận áp dụng dữ liệu đã kiểm tra/chỉnh sửa vào hồ sơ — KHÔNG gọi lại Gemini
  const handleConfirmApplyProfile = async () => {
    if (!activeResume || isActionRunningRef.current || applyingProfile) return
    isActionRunningRef.current = true

    try {
      setApplyingProfile(true)
      const payload = buildApplyCvReviewPayload(reviewForm)
      const updatedProfile = await candidateService.autoFillProfileFromCv(activeResume.id, payload)

      if (updatedProfile?.fullName) {
        const storedUser = localStorage.getItem('hirify_user')
        if (storedUser) {
          try {
            const userObj = JSON.parse(storedUser)
            userObj.name = updatedProfile.fullName
            userObj.fullName = updatedProfile.fullName
            localStorage.setItem('hirify_user', JSON.stringify(userObj))
          } catch (e) {
            console.error('Lỗi cập nhật local user:', e)
          }
        }
      }

      setResumes((prev) =>
        prev.map((item) =>
          item.id === activeResume.id
            ? {
                ...item,
                parsedData: {
                  ...(item.parsedData || {}),
                  ...payload,
                  extractedSkills: payload.skills,
                },
              }
            : item
        )
      )
      setShowParsedModal(false)
      showNotification('Đã cập nhật hồ sơ cá nhân theo thông tin bạn xác nhận!', 'success')
    } catch (error) {
      showNotification(
        error?.response?.data?.message || 'Không thể cập nhật hồ sơ cá nhân từ CV.',
        'error'
      )
    } finally {
      isActionRunningRef.current = false
      setApplyingProfile(false)
    }
  }

  const handleDelete = async (resumeId) => {
    if (isActionRunningRef.current || isAnyAiBusy) return
    if (!window.confirm('Bạn có chắc chắn muốn xóa CV này không?')) return
    try {
      await candidateService.deleteResume(resumeId)
      showNotification('Đã xóa CV thành công.', 'success')
      fetchResumes({ silent: true })
    } catch (error) {
      showNotification(
        error?.response?.data?.message || 'Không thể xóa CV.',
        'error'
      )
    }
  }

  const resetForm = () => {
    setTitle('')
    setFile(null)
    setIsDefault(false)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const renderStatusBadge = (status) => {
    if (status === 'SUCCESS') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800 whitespace-nowrap shrink-0">
          <FileCheck size={12} /> Đã phân tích AI
        </span>
      )
    }
    if (status === 'PARSING') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-800 whitespace-nowrap shrink-0">
          <Loader2 size={12} className="animate-spin" /> Đang phân tích...
        </span>
      )
    }
    if (status === 'FAILED') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-800 whitespace-nowrap shrink-0">
          <AlertCircle size={12} /> Phân tích thất bại
        </span>
      )
    }
    if (status === 'SUSPICIOUS') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800 whitespace-nowrap shrink-0">
          <AlertCircle size={12} /> Cần kiểm tra
        </span>
      )
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-600 whitespace-nowrap shrink-0">
        Chưa phân tích
      </span>
    )
  }

  const defaultResume = resumes.find((r) => r.isDefault)
  const parsedCount = resumes.filter((r) => r.parsingStatus === 'SUCCESS').length

  return (
    <div className="workspace-page space-y-6">
      <PageHeader
        eyebrow="Không gian Ứng viên"
        title="Quản lý CV & Hồ sơ AI"
        description="Tải lên CV, xem kết quả phân tích AI, kiểm tra/chỉnh sửa trước khi xác nhận cập nhật hồ sơ."
        action={
          <button
            type="button"
            disabled={isAnyAiBusy}
            onClick={() => {
              resetForm()
              setShowUploadModal(true)
            }}
            className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Upload size={18} /> Tải CV mới lên
          </button>
        }
      />

      {toast.show && (
        <div
          role={toast.type === 'error' ? 'alert' : 'status'}
          className={`flex items-center gap-3 rounded-xl border p-4 text-base font-medium shadow-sm transition-all ${
            toast.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : toast.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-blue-200 bg-blue-50 text-blue-800'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle size={20} className="shrink-0" />
          ) : (
            <CheckCircle2 size={20} className="shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Thẻ thống kê */}
      <div className="workspace-cv-summary grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-muted">Tổng số CV</p>
              <p className="mt-1 text-2xl font-bold text-ink">{resumes.length}</p>
            </div>
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-jade-100 text-jade-700">
              <FileText size={20} />
            </div>
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-muted">CV mặc định</p>
              <p className="mt-1 text-base font-semibold text-ink [overflow-wrap:anywhere]">
                {defaultResume ? defaultResume.title : 'Chưa chọn'}
              </p>
            </div>
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-amber-100 text-amber-700">
              <Star size={20} />
            </div>
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-muted">Đã phân tích</p>
              <p className="mt-1 text-2xl font-bold text-ink">{parsedCount}</p>
            </div>
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-jade-100 text-jade-700">
              <Zap size={20} />
            </div>
          </div>
        </div>
      </div>

      {/* Danh sách CV */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-jade-600" />
            <p className="mt-3 text-base font-medium">Đang tải danh sách CV...</p>
          </div>
        ) : resumes.length === 0 ? (
          <EmptyState
            title="Bạn chưa tải CV nào"
            description="Tải bản CV PDF lên để bắt đầu ứng tuyển công việc và trải nghiệm AI trích xuất thông tin trước khi cập nhật hồ sơ."
          />
        ) : (
          <div className="divide-y border-t border-[#edf0eb]">
            {resumes.map((resume) => {
              const isParsing = resume.parsingStatus === 'PARSING' || parsingId === resume.id
              const isSuccess = resume.parsingStatus === 'SUCCESS'
              return (
                <div
                  key={resume.id}
                  className="workspace-cv-row p-5 hover:bg-[#fafbf9] transition-colors space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-jade-200 bg-jade-50 text-jade-700">
                        <FileText size={24} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-lg font-bold text-ink break-words">
                            {resume.title}
                          </h3>
                          {resume.isDefault && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800 whitespace-nowrap shrink-0">
                              <Star size={12} fill="currentColor" /> Mặc định
                            </span>
                          )}
                          {renderStatusBadge(resume.parsingStatus)}
                        </div>
                        <p className="mt-1 text-sm text-muted break-all sm:break-normal">
                          {resume.originalFileName || 'CV_document.pdf'}
                          {resume.fileSize &&
                            ` · ${(resume.fileSize / (1024 * 1024)).toFixed(2)} MB`}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isAnyAiBusy}
                      onClick={() => handleDelete(resume.id)}
                      className="p-2 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
                      title="Xóa CV"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>

                  {/* Hàng nút hành động */}
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={viewingId === resume.id}
                      onClick={() => handleViewPdf(resume)}
                      className="btn-secondary py-2 px-3 text-sm inline-flex items-center gap-1.5 disabled:opacity-50"
                      title="Xem / Tải về qua trình duyệt"
                    >
                      {viewingId === resume.id ? (
                        <Loader2 size={15} className="animate-spin" />
                      ) : (
                        <ExternalLink size={15} />
                      )}
                      {viewingId === resume.id ? 'Đang mở...' : 'Xem CV'}
                    </button>

                    {!resume.isDefault && (
                      <button
                        type="button"
                        disabled={isAnyAiBusy}
                        onClick={() => handleSetDefault(resume.id)}
                        className="btn-secondary py-2 px-3 text-sm text-amber-700 hover:bg-amber-50 inline-flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                        title="Đặt CV này làm mặc định khi ứng tuyển"
                      >
                        <Star size={15} /> Đặt mặc định
                      </button>
                    )}

                    {isSuccess && (
                      <button
                        type="button"
                        disabled={loadingParsedId === resume.id}
                        onClick={(event) => {
                          parseTrigger.current = event.currentTarget
                          handleViewParsedResult(resume)
                        }}
                        className="btn-primary py-2 px-3 text-sm inline-flex items-center gap-1.5 disabled:opacity-50"
                      >
                        {loadingParsedId === resume.id ? (
                          <Loader2 size={15} className="animate-spin" />
                        ) : (
                          <Eye size={15} />
                        )}
                        <span>Xem kết quả phân tích</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isAnyAiBusy || isParsing || resume.parsingStatus === 'SUSPICIOUS'}
                      onClick={(event) => {
                        parseTrigger.current = event.currentTarget
                        handleParseCv(resume)
                      }}
                      title={
                        resume.parsingStatus === 'SUSPICIOUS'
                          ? 'CV bị gắn cờ nghi vấn an toàn, không thể phân tích AI'
                          : 'Phân tích nội dung CV bằng AI'
                      }
                      className="btn-secondary py-2 px-3 text-sm text-purple-700 hover:bg-purple-50 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1.5"
                    >
                      {isParsing ? (
                        <>
                          <Loader2 size={15} className="animate-spin" />
                          <span>Đang phân tích...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles size={15} />
                          <span>{isSuccess ? 'Phân tích lại AI' : 'Phân tích AI'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Modal Tải CV */}
      <DashboardFormDialog
        open={showUploadModal}
        onClose={() => !uploading && setShowUploadModal(false)}
        title="Tải CV mới lên hệ thống"
        footer={
          <>
            <button
              type="button"
              disabled={uploading}
              onClick={() => setShowUploadModal(false)}
              className="btn-secondary py-2 px-4 disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={uploading}
              onClick={handleUpload}
              className="btn-primary py-2 px-4 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
            >
              {uploading && <Loader2 size={16} className="animate-spin" />}
              {uploading ? 'Đang tải lên...' : 'Tải lên CV'}
            </button>
          </>
        }
      >
        <form onSubmit={handleUpload} className="space-y-4">
          <div>
            <label htmlFor="dashboard-cv-title" className="label">
              Tiêu đề CV <span className="text-rose-600">*</span>
            </label>
            <input
              id="dashboard-cv-title"
              type="text"
              data-initial-focus
              placeholder="Ví dụ: CV Java Backend Developer - 2026"
              value={title}
              disabled={uploading}
              onChange={(e) => setTitle(e.target.value)}
              className="input disabled:bg-slate-50"
              required
            />
          </div>

          <div>
            <label className="label">
              Tệp CV (Định dạng PDF, tối đa 5MB) <span className="text-rose-600">*</span>
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf"
              disabled={uploading}
              onChange={handleFileChange}
              className="input file:mr-4 file:rounded-lg file:border-0 file:bg-jade-100 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-jade-800 hover:file:bg-jade-200 disabled:opacity-60"
              required
            />
          </div>

          <div className="flex items-center gap-3 pt-2">
            <input
              type="checkbox"
              id="isDefaultCheckbox"
              checked={isDefault}
              disabled={uploading}
              onChange={(e) => setIsDefault(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-jade-700 focus:ring-jade-500"
            />
            <label
              htmlFor="isDefaultCheckbox"
              className="text-sm font-semibold text-slate-700 cursor-pointer"
            >
              Đặt làm CV mặc định khi ứng tuyển
            </label>
          </div>
        </form>
      </DashboardFormDialog>

      {/* Modal xem & chỉnh sửa kết quả AI bóc tách trước khi xác nhận cập nhật hồ sơ */}
      <DashboardFormDialog
        open={showParsedModal}
        returnFocus={parseTrigger}
        onClose={() => !applyingProfile && setShowParsedModal(false)}
        title="Kết quả Phân tích Dữ liệu CV (Gemini AI)"
        footer={
          <>
            <button
              type="button"
              disabled={applyingProfile}
              onClick={() => setShowParsedModal(false)}
              className="btn-secondary py-2 px-4 disabled:opacity-50"
            >
              Đóng
            </button>
            {parsedData && activeResume ? (
              <button
                type="button"
                disabled={applyingProfile}
                onClick={handleConfirmApplyProfile}
                className="btn-primary py-2 px-5 inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                {applyingProfile && <Loader2 size={16} className="animate-spin" />}
                {applyingProfile ? 'Đang cập nhật...' : 'Xác nhận cập nhật hồ sơ'}
              </button>
            ) : activeResume ? (
              <button
                type="button"
                disabled={isAnyAiBusy}
                onClick={() => {
                  setShowParsedModal(false)
                  handleParseCv(activeResume)
                }}
                className="btn-primary py-2 px-5 inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Sparkles size={15} /> Phân tích lại để xem & chỉnh sửa
              </button>
            ) : null}
          </>
        }
      >
        {parsedData ? (
          <div className="space-y-4 text-sm text-slate-700 max-h-[62vh] overflow-y-auto pr-1">
            <div className="rounded-lg border border-jade-200 bg-jade-50 px-3.5 py-2.5 text-xs text-jade-900">
              Hồ sơ chỉ được cập nhật sau khi bạn xác nhận. Mức lương mong muốn và các thông tin
              không trích xuất từ CV sẽ được giữ nguyên.
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="cv-review-fullName" className="label">
                  Họ và tên
                </label>
                <input
                  id="cv-review-fullName"
                  type="text"
                  data-initial-focus
                  value={reviewForm.fullName}
                  onChange={(e) => setReviewForm((prev) => ({ ...prev, fullName: e.target.value }))}
                  className="input"
                  placeholder="Chưa nhận diện"
                />
              </div>
              <div>
                <label htmlFor="cv-review-position" className="label">
                  Vị trí mong muốn
                </label>
                <input
                  id="cv-review-position"
                  type="text"
                  value={reviewForm.desiredPosition}
                  onChange={(e) =>
                    setReviewForm((prev) => ({ ...prev, desiredPosition: e.target.value }))
                  }
                  className="input"
                  placeholder="Chưa nhận diện"
                />
              </div>
              <div>
                <label htmlFor="cv-review-experience" className="label">
                  Số năm kinh nghiệm
                </label>
                <input
                  id="cv-review-experience"
                  type="number"
                  min={0}
                  max={50}
                  value={reviewForm.experienceYears}
                  onChange={(e) =>
                    setReviewForm((prev) => ({ ...prev, experienceYears: e.target.value }))
                  }
                  className="input"
                  placeholder="0"
                />
              </div>
              <div>
                <label htmlFor="cv-review-location" className="label">
                  Địa điểm
                </label>
                <input
                  id="cv-review-location"
                  type="text"
                  value={reviewForm.location}
                  onChange={(e) => setReviewForm((prev) => ({ ...prev, location: e.target.value }))}
                  className="input"
                  placeholder="Chưa nhận diện"
                />
              </div>
            </div>

            <div>
              <label htmlFor="cv-review-summary" className="label">
                Giới thiệu bản thân
              </label>
              <textarea
                id="cv-review-summary"
                rows={4}
                value={reviewForm.summary}
                onChange={(e) => setReviewForm((prev) => ({ ...prev, summary: e.target.value }))}
                className="input"
                placeholder="Tóm tắt ngắn gọn về kinh nghiệm và mục tiêu nghề nghiệp..."
              />
            </div>

            <div>
              <label htmlFor="cv-review-skill-input" className="label">
                Kỹ năng tìm thấy
              </label>
              <div className="flex gap-2 mb-2">
                <input
                  id="cv-review-skill-input"
                  type="text"
                  list="cv-review-skill-catalog"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      handleAddSkill()
                    }
                  }}
                  placeholder="Thêm kỹ năng (VD: Spring Boot)..."
                  className="input flex-1"
                />
                <datalist id="cv-review-skill-catalog">
                  {skillCatalog.map((skill) => (
                    <option key={skill.id} value={skill.name} />
                  ))}
                </datalist>
                <button
                  type="button"
                  onClick={handleAddSkill}
                  className="btn-secondary px-3 inline-flex items-center gap-1"
                >
                  <Plus size={15} /> Thêm
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {reviewForm.skills.length > 0 ? (
                  reviewForm.skills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1 bg-jade-100 text-jade-800 font-semibold px-2.5 py-1 rounded-md text-xs"
                    >
                      <span>{skill}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveSkill(skill)}
                        aria-label={`Bỏ kỹ năng ${skill}`}
                        className="hover:text-rose-700"
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))
                ) : (
                  <p className="text-slate-400">Chưa có kỹ năng nào được chọn.</p>
                )}
              </div>
            </div>
          </div>
        ) : (
          <p className="text-sm text-slate-600">
            CV này được phân tích trước khi hệ thống lưu chi tiết kết quả. Vui lòng nhấn{' '}
            <strong>“Phân tích lại để xem &amp; chỉnh sửa”</strong> để tạo bản xem trước mới.
          </p>
        )}
      </DashboardFormDialog>
    </div>
  )
}
