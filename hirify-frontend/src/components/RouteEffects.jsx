import { useEffect, useLayoutEffect } from 'react'
import { useLocation } from 'react-router'

const routeTitles = [
  ['/candidate/recommendations', 'Gợi ý việc làm'],
  ['/candidate/applications', 'Đã ứng tuyển'],
  ['/candidate/saved', 'Việc đã lưu'],
  ['/candidate/profile', 'Hồ sơ cá nhân'],
  ['/candidate/cv', 'CV của tôi'],
  ['/candidate/ai', 'Trợ lý nghề nghiệp'],
  ['/candidate', 'Không gian ứng viên'],
  ['/recruiter/applications', 'Hồ sơ ứng viên'],
  ['/recruiter/statistics', 'Thống kê tuyển dụng'],
  ['/recruiter/recommendations', 'Gợi ý ứng viên AI'],
  ['/recruiter/company', 'Hồ sơ công ty'],
  ['/recruiter/jobs', 'Tin tuyển dụng'],
  ['/recruiter', 'Không gian nhà tuyển dụng'],
  ['/admin/companies', 'Quản lý công ty'],
  ['/admin/categories', 'Quản lý ngành nghề'],
  ['/admin/skills', 'Quản lý kỹ năng'],
  ['/admin/chat-logs', 'Lịch sử trò chuyện'],
  ['/admin/users', 'Quản lý người dùng'],
  ['/admin/jobs', 'Quản lý tin tuyển dụng'],
  ['/admin', 'Không gian quản trị'],
  ['/companies', 'Công ty'],
  ['/jobs', 'Việc làm'],
  ['/', 'Trang chủ'],
]

export default function RouteEffects() {
  const { pathname } = useLocation()

  useLayoutEffect(() => {
    try {
      window.scrollTo(0, 0)
    } catch (e) {
      // Safe fallback
    }
  }, [pathname])

  useEffect(() => {
    // Sửa triệt để lỗi reading 'startTime' khi trình duyệt quan sát performance entries bị undefined
    if (typeof window !== 'undefined' && window.performance && typeof window.performance.getEntriesByType === 'function') {
      try {
        const originalGetEntriesByType = window.performance.getEntriesByType.bind(window.performance)
        window.performance.getEntriesByType = function (type) {
          const list = originalGetEntriesByType(type)
          if (!Array.isArray(list)) return []
          return list.filter((item) => item && typeof item.startTime !== 'undefined')
        }
      } catch (e) {
        // Bỏ qua lỗi performance timing của trình duyệt
      }
    }

    const match = routeTitles.find(([path]) => (path === '/' ? pathname === '/' : pathname.startsWith(path)))
    document.title = `${match?.[1] || 'Tuyển dụng'} · Hirify`
  }, [pathname])

  return <div key={pathname} className="route-progress" aria-hidden="true" />
}