import { Link } from 'react-router'
import { ShieldCheck, FileText, Info, ArrowRight, Sparkles, Lock, Users } from 'lucide-react'

function InfoShell({ icon: Icon, eyebrow, title, subtitle, updatedAt, children }) {
  return (
    <section className="py-12 md:py-16">
      <div className="container-page max-w-4xl">
        <div className="rounded-3xl border border-[#e1e5de] bg-white p-6 shadow-sm md:p-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#dce4d8] bg-[#f5f8f2] px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#2d3b2f]">
            <Icon size={14} aria-hidden="true" />
            <span>{eyebrow}</span>
          </div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#1e241d] md:text-4xl">{title}</h1>
          <p className="mt-3 text-base leading-7 text-[#555f52]">{subtitle}</p>
          {updatedAt && (
            <p className="mt-2 text-xs text-[#788275]">Cập nhật lần cuối: {updatedAt}</p>
          )}

          <div className="mt-8 space-y-6 border-t border-[#ecefe9] pt-8 text-base leading-7 text-[#343c32]">
            {children}
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e5e9e1] bg-[#f8faf6] p-5">
            <div>
              <p className="text-sm font-semibold text-[#1e241d]">Sẵn sàng khám phá cơ hội mới trên Hirify?</p>
              <p className="text-sm text-[#5f685c]">Tìm việc làm phù hợp hoặc kết nối với hàng ngàn ứng viên tiềm năng.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link viewTransition to="/jobs" className="market-button market-button-primary">
                Tìm việc ngay <ArrowRight size={15} aria-hidden="true" />
              </Link>
              <Link viewTransition to="/companies" className="market-button market-button-secondary">
                Xem công ty
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export function AboutPage() {
  return (
    <InfoShell
      icon={Info}
      eyebrow="Về Hirify"
      title="Nền tảng tuyển dụng thông minh kết nối nhân tài & doanh nghiệp"
      subtitle="Hirify được xây dựng với mục tiêu minh bạch hóa quy trình tuyển dụng, giúp ứng viên tìm đúng công việc và nhà tuyển dụng tìm đúng nhân sự bằng sức mạnh AI."
    >
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-[#e5e9e1] bg-[#fafbf9] p-5">
          <Sparkles className="text-[#4a6b4e]" size={22} aria-hidden="true" />
          <h2 className="mt-3 text-lg font-semibold text-[#1e241d]">Gợi ý AI 2 chiều</h2>
          <p className="mt-1.5 text-sm leading-6 text-[#555f52]">
            Chấm điểm mức độ phù hợp theo 5 tiêu chí (kỹ năng, địa điểm, vị trí, mức lương, kinh nghiệm) với lý do minh bạch.
          </p>
        </div>
        <div className="rounded-2xl border border-[#e5e9e1] bg-[#fafbf9] p-5">
          <Users className="text-[#4a6b4e]" size={22} aria-hidden="true" />
          <h2 className="mt-3 text-lg font-semibold text-[#1e241d]">Trợ lý nghề nghiệp</h2>
          <p className="mt-1.5 text-sm leading-6 text-[#555f52]">
            Chatbot AI hỗ trợ ứng viên tối ưu CV, luyện phỏng vấn và giúp nhà tuyển dụng soạn JD chuẩn xác nhanh chóng.
          </p>
        </div>
        <div className="rounded-2xl border border-[#e5e9e1] bg-[#fafbf9] p-5">
          <Lock className="text-[#4a6b4e]" size={22} aria-hidden="true" />
          <h2 className="mt-3 text-lg font-semibold text-[#1e241d]">Kiểm duyệt an toàn</h2>
          <p className="mt-1.5 text-sm leading-6 text-[#555f52]">
            Hệ thống rà soát tự động kết hợp kiểm duyệt thủ công giúp loại bỏ tin tuyển dụng giả mạo và bảo vệ tệp CV.
          </p>
        </div>
      </div>

      <div>
        <h2 className="text-xl font-semibold text-[#1e241d]">Sứ mệnh của chúng tôi</h2>
        <p className="mt-2">
          Thị trường tuyển dụng trực tuyến thường gặp tình trạng thông tin nhiễu loạn, ứng viên nộp hồ sơ không có phản hồi và nhà tuyển dụng mất quá nhiều thời gian sàng lọc. Hirify giải quyết bài toán này bằng cách chuẩn hóa dữ liệu hồ sơ, tự động bóc tách CV và cung cấp công cụ đối soát năng lực trực quan.
        </p>
      </div>
    </InfoShell>
  )
}

export function TermsPage() {
  return (
    <InfoShell
      icon={FileText}
      eyebrow="Điều khoản sử dụng"
      title="Quy định & Điều khoản sử dụng nền tảng Hirify"
      subtitle="Khi đăng ký tài khoản hoặc sử dụng dịch vụ tại Hirify, bạn đồng ý tuân thủ các nguyên tắc dưới đây nhằm đảm bảo môi trường tuyển dụng chuyên nghiệp và an toàn."
      updatedAt="01/12/2026"
    >
      <div>
        <h2 className="text-lg font-semibold text-[#1e241d]">1. Tài khoản & Trách nhiệm người dùng</h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[#424b40]">
          <li>Người dùng chịu trách nhiệm bảo mật thông tin đăng nhập, mật khẩu và mã xác thực OTP cá nhân.</li>
          <li>Thông tin hồ sơ cá nhân (CV) và thông tin doanh nghiệp cung cấp phải trung thực, chính xác và không mạo danh tổ chức khác.</li>
        </ul>
      </div>

      <div>
        <h2 className="text-lg font-semibold text-[#1e241d]">2. Quy định đối với Tin tuyển dụng</h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[#424b40]">
          <li>Nghiêm cấm đăng tải tin tuyển dụng lừa đảo, yêu cầu ứng viên nộp tiền đặt cọc, nạp tiền làm nhiệm vụ hoặc dẫn dụ qua các kênh thiếu minh bạch.</li>
          <li>Mọi bài đăng vi phạm tiêu chuẩn an toàn sẽ bị từ chối tự động hoặc gỡ bỏ khỏi hệ thống mà không cần báo trước.</li>
        </ul>
      </div>

      <div>
        <h2 className="text-lg font-semibold text-[#1e241d]">3. Sử dụng Trợ lý AI & Công cụ Gợi ý</h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[#424b40]">
          <li>Kết quả gợi ý việc làm và tư vấn từ Chatbot AI mang tính chất tham khảo hỗ trợ ra quyết định, không thay thế hoàn toàn đánh giá chuyên môn của con người.</li>
          <li>Không sử dụng các kỹ thuật tấn công, thao túng câu lệnh (Prompt Injection) hoặc spam hệ thống AI.</li>
        </ul>
      </div>
    </InfoShell>
  )
}

export function PrivacyPage() {
  return (
    <InfoShell
      icon={ShieldCheck}
      eyebrow="Chính sách bảo mật"
      title="Cam kết bảo vệ dữ liệu & Quyền riêng tư tại Hirify"
      subtitle="Hirify tôn trọng quyền riêng tư của ứng viên và doanh nghiệp. Mọi dữ liệu cá nhân, tệp CV và lịch sử trao đổi đều được bảo vệ theo tiêu chuẩn bảo mật nghiêm ngặt."
      updatedAt="01/12/2026"
    >
      <div>
        <h2 className="text-lg font-semibold text-[#1e241d]">1. Dữ liệu chúng tôi thu thập</h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[#424b40]">
          <li>Thông tin tài khoản cơ bản (họ tên, email, số điện thoại) và thông tin nghề nghiệp (kỹ năng, kinh nghiệm, tệp CV PDF/DOCX).</li>
          <li>Thông tin doanh nghiệp và bài đăng tuyển dụng đối với tài khoản Nhà tuyển dụng.</li>
        </ul>
      </div>

      <div>
        <h2 className="text-lg font-semibold text-[#1e241d]">2. Mục đích sử dụng & Biện pháp bảo vệ</h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[#424b40]">
          <li>Mật khẩu được mã hóa một chiều bằng thuật toán BCrypt; phiên đăng nhập xác thực bằng JWT và mã OTP lưu tạm thời trên Redis có thời hạn tự hủy.</li>
          <li>Tệp CV tải lên được kiểm tra chữ ký nhị phân (Magic Bytes) và quét mã độc trước khi lưu trữ và phân tích.</li>
          <li>Dữ liệu phiên trò chuyện Chatbot AI được phân quyền sở hữu chặt chẽ (Anti-IDOR), chỉ chủ sở hữu tài khoản mới có quyền truy cập hoặc xóa.</li>
        </ul>
      </div>

      <div>
        <h2 className="text-lg font-semibold text-[#1e241d]">3. Quyền của người dùng</h2>
        <p className="mt-2 text-[#424b40]">
          Bạn có toàn quyền cập nhật hồ sơ, xóa CV đã tải lên, xóa lịch sử phiên trò chuyện AI bất kỳ lúc nào trực tiếp trong trang quản lý cá nhân.
        </p>
      </div>
    </InfoShell>
  )
}
