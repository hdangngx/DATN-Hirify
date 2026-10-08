import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router'

export default function NotFound() {
  return <div className="grid min-h-[72vh] place-items-center bg-canvas px-5"><div className="max-w-xl text-center"><p className="display-font text-8xl italic text-jade-400">404</p><h1 className="display-font mt-2 text-3xl font-semibold tracking-[-0.04em] text-ink">Trang này không tồn tại.</h1><p className="mx-auto mt-4 max-w-md text-base leading-7 text-muted">Có thể đường dẫn đã thay đổi hoặc nội dung đã được di chuyển. Quay lại trang chủ để tiếp tục.</p><Link viewTransition to="/" className="btn-primary mt-7"><ArrowLeft size={16} /> Về trang chủ</Link></div></div>
}
