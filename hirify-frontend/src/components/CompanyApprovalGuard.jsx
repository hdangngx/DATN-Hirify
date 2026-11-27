import { Building2, Clock, XCircle, ArrowRight, RefreshCw, ShieldAlert } from 'lucide-react'
import { Link } from 'react-router'
import { useState } from 'react'

export default function CompanyApprovalGuard({ company, reload, featureName = 'tính năng này' }) {
  const [refreshing, setRefreshing] = useState(false)

  const handleRefresh = async () => {
    if (!reload || refreshing) return
    setRefreshing(true)
    try {
      await reload()
    } finally {
      setTimeout(() => setRefreshing(false), 500)
    }
  }

  // Trường hợp 1: Chưa tạo hoặc chưa chọn công ty
  if (!company || !company.companyId) {
    return (
      <div className="card rounded-2xl border border-slate-200 bg-white p-8 sm:p-12 text-center shadow-xs">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 mb-5">
          <Building2 size={32} />
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 mb-3">
          Chưa thiết lập doanh nghiệp
        </span>
        <h3 className="text-xl font-bold text-slate-900 mb-2">
          Bạn chưa có thông tin công ty
        </h3>
        <div className="mx-auto max-w-lg mb-6 space-y-2">
          <p className="text-sm font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3">
            ⚠️ Bạn không thể đăng bài, xem biểu đồ, xem hồ sơ ứng viên hay xem thống kê khi chưa thiết lập doanh nghiệp.
          </p>
          <p className="text-sm text-slate-600 leading-relaxed">
            Để sử dụng {featureName}, bạn cần tạo mới hồ sơ công ty hoặc gửi yêu cầu tham gia một doanh nghiệp đã có trên hệ thống Hirify.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/recruiter/company"
            className="inline-flex items-center gap-2 rounded-xl bg-[#42503d] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#344030] shadow-sm transition-colors"
          >
            <Building2 size={16} /> Thiết lập công ty ngay <ArrowRight size={16} />
          </Link>
          {reload && (
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
              Kiểm tra lại
            </button>
          )}
        </div>
      </div>
    )
  }

  const status = company?.companyStatus || (company?.role ? 'PENDING' : company?.status) || 'PENDING'

  // Trường hợp 2: Công ty bị từ chối
  if (status === 'REJECTED') {
    return (
      <div className="card rounded-2xl border border-rose-200 bg-white p-8 sm:p-12 text-center shadow-xs">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 mb-5">
          <XCircle size={32} />
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-800 mb-3">
          Trạng thái: Bị từ chối phê duyệt
        </span>
        <h3 className="text-xl font-bold text-slate-900 mb-2">
          Hồ sơ công ty chưa được phê duyệt
        </h3>
        <div className="mx-auto max-w-lg mb-6 space-y-2">
          <p className="text-sm font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3">
            ⚠️ Bạn không thể đăng bài, xem biểu đồ, xem hồ sơ ứng viên hay xem thống kê vì hồ sơ công ty đã bị từ chối.
          </p>
          <p className="text-sm text-slate-600 leading-relaxed">
            Hồ sơ công ty <strong className="text-slate-800">{company.name}</strong> đã bị Quản trị viên từ chối phê duyệt.
            Vui lòng kiểm tra lại thông tin và cập nhật hoặc xóa công ty tại mục &ldquo;Công ty của tôi&rdquo;.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/recruiter/company"
            className="inline-flex items-center gap-2 rounded-xl bg-rose-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-800 shadow-sm transition-colors"
          >
            Cập nhật lại thông tin công ty <ArrowRight size={16} />
          </Link>
          {reload && (
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
              Kiểm tra lại
            </button>
          )}
        </div>
      </div>
    )
  }

  // Trường hợp 3: Công ty đang chờ Admin phê duyệt (PENDING)
  return (
    <div className="card rounded-2xl border border-amber-200 bg-amber-50/40 p-8 sm:p-12 text-center shadow-xs">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 mb-5 ring-8 ring-amber-50">
        <Clock size={32} className="animate-pulse" />
      </div>
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3.5 py-1 text-xs font-semibold text-amber-900 mb-3">
        <span className="h-2 w-2 rounded-full bg-amber-600 animate-ping" />
        Chờ Quản trị viên (Admin) phê duyệt
      </span>
      <h3 className="text-xl font-bold text-slate-900 mb-2">
        Công ty của bạn đang trong danh sách chờ duyệt
      </h3>
      <div className="mx-auto max-w-xl mb-6 space-y-2">
        <p className="text-sm font-semibold text-amber-900 bg-amber-100/70 border border-amber-300 rounded-xl p-3">
          ⚠️ Bạn không thể đăng bài, xem biểu đồ, xem hồ sơ ứng viên hay xem thống kê cho đến khi công ty được Admin phê duyệt.
        </p>
        <p className="text-sm text-slate-600 leading-relaxed">
          Hồ sơ công ty <strong className="text-slate-800">{company.name}</strong> đã được ghi nhận vào hệ thống Hirify.
          Nhằm đảm bảo an toàn thông tin việc làm và phòng chống gian lận tuyển dụng,
          toàn bộ tính năng <strong>{featureName}</strong> sẽ được tự động kích hoạt ngay sau khi Quản trị viên (Admin) hoàn tất phê duyệt doanh nghiệp.
        </p>
      </div>

      <div className="mx-auto max-w-md rounded-xl bg-white/80 p-4 border border-amber-200/80 mb-6 text-left text-xs text-slate-600 space-y-1.5">
        <div className="font-semibold text-slate-800 flex items-center gap-1.5">
          <ShieldAlert size={14} className="text-amber-600" /> Quy trình kiểm duyệt của Hirify:
        </div>
        <p>1. Admin kiểm tra tính hợp lệ của doanh nghiệp (Tên, địa chỉ, website, quy mô).</p>
        <p>2. Khi Admin bấm <strong>"Phê duyệt"</strong>, bạn có thể lập tức đăng tin, quản lý ứng viên và xem thống kê.</p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/recruiter/company"
          className="btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold shadow-sm transition-colors !text-white"
          style={{ color: '#ffffff', backgroundColor: '#2f5235' }}
        >
          <Building2 size={16} style={{ color: '#ffffff' }} />
          <span style={{ color: '#ffffff' }}>Xem hồ sơ công ty</span>
        </Link>
        {reload && (
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
            {refreshing ? 'Đang kiểm tra...' : 'Kiểm tra trạng thái duyệt'}
          </button>
        )}
      </div>
    </div>
  )
}
