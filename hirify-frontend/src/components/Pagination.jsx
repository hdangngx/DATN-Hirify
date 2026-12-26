import { ChevronsLeft, ChevronLeft, ChevronRight, ChevronsRight } from 'lucide-react'

export default function Pagination({
  page = 0,
  totalPages = 0,
  totalElements = 0,
  pageSize = 10,
  onPageChange,
  showInfo = true,
}) {
  const safeTotalPages = Math.max(0, Number(totalPages) || 0)
  const safePage = Math.min(Math.max(0, Number(page) || 0), Math.max(safeTotalPages - 1, 0))
  const firstItem = totalElements > 0 ? safePage * pageSize + 1 : 0
  const lastItem = totalElements > 0 ? Math.min((safePage + 1) * pageSize, totalElements) : 0
  const start =
    safeTotalPages <= 5
      ? 0
      : Math.min(Math.max(safePage - 4, 0), safeTotalPages - 5)
  const visiblePages = Array.from(
    { length: Math.min(5, safeTotalPages) },
    (_, index) => start + index
  )

  const changePage = (nextPage) => {
    if (nextPage < 0 || nextPage >= safeTotalPages || nextPage === safePage || !onPageChange) return
    onPageChange(nextPage)
    window.scrollTo({ top: 0 })
  }

  if (safeTotalPages === 0) return null

  return (
    <div className="workspace-ui-pagination">
      {showInfo ? (
        <p className="workspace-ui-page-info">
          Hiển thị <strong>{firstItem} - {lastItem}</strong> / <strong>{totalElements}</strong> kết quả · Trang{' '}
          <strong>{safePage + 1}/{safeTotalPages}</strong>
        </p>
      ) : (
        <span />
      )}

      <nav aria-label="Phân trang" className="workspace-ui-page-nav">
        <button
          type="button"
          aria-label="Trang đầu"
          onClick={() => changePage(0)}
          disabled={safePage === 0}
          className="workspace-ui-page-btn"
        >
          <ChevronsLeft size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Trang trước"
          onClick={() => changePage(safePage - 1)}
          disabled={safePage === 0}
          className="workspace-ui-page-btn"
        >
          <ChevronLeft size={16} aria-hidden="true" />
          <span className="hidden sm:inline">Trước</span>
        </button>

        {visiblePages.map((pageNumber) => (
          <button
            key={pageNumber}
            type="button"
            aria-current={pageNumber === safePage ? 'page' : undefined}
            onClick={() => changePage(pageNumber)}
            className="workspace-ui-page-btn"
          >
            {pageNumber + 1}
          </button>
        ))}

        <button
          type="button"
          aria-label="Trang sau"
          onClick={() => changePage(safePage + 1)}
          disabled={safePage >= safeTotalPages - 1}
          className="workspace-ui-page-btn"
        >
          <span className="hidden sm:inline">Sau</span>
          <ChevronRight size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Trang cuối"
          onClick={() => changePage(safeTotalPages - 1)}
          disabled={safePage >= safeTotalPages - 1}
          className="workspace-ui-page-btn"
        >
          <ChevronsRight size={16} aria-hidden="true" />
        </button>
      </nav>
    </div>
  )
}
