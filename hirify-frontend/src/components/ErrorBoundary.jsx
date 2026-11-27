import { AlertTriangle, Home, RotateCw } from 'lucide-react'
import { Component } from 'react'
import { deriveErrorBoundaryState, shouldResetBoundary } from '../utils/errorBoundary'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, message: '' }
  }

  static getDerivedStateFromError(error) {
    return deriveErrorBoundaryState(error)
  }

  componentDidCatch(error, errorInfo) {
    console.error('[ErrorBoundary]', error, errorInfo?.componentStack || '')
  }

  componentDidUpdate(prevProps) {
    if (this.state.hasError && shouldResetBoundary(prevProps.resetKey, this.props.resetKey)) {
      this.setState({ hasError: false, message: '' })
    }
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    const { scope = 'page', homePath = '/' } = this.props
    const isGlobal = scope === 'global'

    return (
      <div
        role="alert"
        className={
          isGlobal
            ? 'flex min-h-screen items-center justify-center bg-[#f6f7f4] p-6'
            : 'workspace-page py-10'
        }
      >
        <div className="mx-auto max-w-lg rounded-2xl border border-[#e1e6dd] bg-white p-6 text-center shadow-xs sm:p-8">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-[#f3d9a4] bg-[#fef9ec] text-[#92400e]">
            <AlertTriangle size={22} aria-hidden="true" />
          </div>
          <h1 className="text-lg font-semibold text-[#20241f]">
            Không thể hiển thị nội dung này
          </h1>
          <p className="mt-2 text-sm leading-6 text-[#667064]">
            Giao diện gặp lỗi tạm thời trong quá trình xử lý. Bạn có thể thử tải lại phần này hoặc quay về trang chính.
          </p>
          {this.state.message && (
            <p className="mt-3 rounded-lg border border-[#eaefe7] bg-[#f8f9f6] px-3 py-2 font-mono text-xs text-[#4b5847] break-words">
              {this.state.message}
            </p>
          )}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="btn-secondary !px-4 !py-2 !text-sm"
            >
              <RotateCw size={15} aria-hidden="true" /> Thử lại
            </button>
            <a
              href={homePath}
              className="btn-primary !px-4 !py-2 !text-sm"
            >
              <Home size={15} aria-hidden="true" /> Về trang chính
            </a>
          </div>
        </div>
      </div>
    )
  }
}
