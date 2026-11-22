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
  const start = safeTotalPages <= 5
    ? 0
    : Math.min(Math.max(safePage - 4, 0), safeTotalPages - 5)
  const visiblePages = Array.from(
    { length: Math.min(5, safeTotalPages) },
    (_, index) => start + index,
  )

  const changePage = (nextPage) => {
    if (nextPage < 0 || nextPage >= safeTotalPages || nextPage === safePage || !onPageChange) return
    onPageChange(nextPage)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (safeTotalPages === 0) return null

  const buttonClass =
    'inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg border px-3 text-sm font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-jade-200'

  return (
    <div className="flex flex-col gap-4 border-t border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
      {showInfo ? (
        <p className="text-sm text-slate-600">
          Hiển thị <span className="font-semibold text-slate-900">{firstItem} - {lastItem}</span> trong tổng số{' '}
          <span className="font-semibold text-slate-900">{totalElements}</span> kết quả (Trang{' '}
          <span className="font-semibold text-slate-900">{safePage + 1} / {safeTotalPages}</span>)
        </p>
      ) : <span />}

      <nav aria-label="Phân trang" className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          aria-label="Trang đầu"
          onClick={() => changePage(0)}
          disabled={safePage === 0}
          className={`${buttonClass} border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white`}
        >
          <ChevronsLeft size={17} />
        </button>
        <button
          type="button"
          aria-label="Trang trước"
          onClick={() => changePage(safePage - 1)}
          disabled={safePage === 0}
          className={`${buttonClass} border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white`}
        >
          <ChevronLeft size={17} />
          <span className="hidden sm:inline">Trước</span>
        </button>

        {visiblePages.map((pageNumber) => (
          <button
            key={pageNumber}
            type="button"
            aria-current={pageNumber === safePage ? 'page' : undefined}
            onClick={() => changePage(pageNumber)}
            className={`${buttonClass} min-w-11 ${
              pageNumber === safePage
                ? 'border-jade-800 bg-jade-800 text-white shadow-sm'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {pageNumber + 1}
          </button>
        ))}

        <button
          type="button"
          aria-label="Trang sau"
          onClick={() => changePage(safePage + 1)}
          disabled={safePage >= safeTotalPages - 1}
          className={`${buttonClass} border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white`}
        >
          <span className="hidden sm:inline">Sau</span>
          <ChevronRight size={17} />
        </button>
        <button
          type="button"
          aria-label="Trang cuối"
          onClick={() => changePage(safeTotalPages - 1)}
          disabled={safePage >= safeTotalPages - 1}
          className={`${buttonClass} border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white`}
        >
          <ChevronsRight size={17} />
        </button>
      </nav>
    </div>
  )
}
