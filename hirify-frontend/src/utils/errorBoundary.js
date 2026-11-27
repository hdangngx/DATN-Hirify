export function shouldResetBoundary(prevResetKey, nextResetKey) {
  return prevResetKey !== nextResetKey
}

export function deriveErrorBoundaryState(error) {
  return {
    hasError: true,
    message: error?.message || 'Đã xảy ra lỗi không mong muốn khi hiển thị trang.',
  }
}
