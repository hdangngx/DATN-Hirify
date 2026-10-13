import {
  ArrowRight,
  Building2,
  MapPin,
  Search,
  UsersRound,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import publicService from '../../services/publicService'

function getErrorMessage(error) {
  if (error?.response?.status === 404) {
    return 'API danh sách công ty chưa được kết nối.'
  }

  return (
    error?.response?.data?.message ||
    'Không thể tải danh sách công ty.'
  )
}

export default function Companies() {
  const [companies, setCompanies] = useState([])
  const [keyword, setKeyword] = useState('')
  const [searchKeyword, setSearchKeyword] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    loadCompanies()
  }, [searchKeyword])

  async function loadCompanies() {
    try {
      setLoading(true)
      setError('')

      const data =
        await publicService.getCompanies(
          searchKeyword,
        )

      setCompanies(Array.isArray(data) ? data : [])
    } catch (err) {
      setCompanies([])
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  function handleSearch(event) {
    event.preventDefault()
    setSearchKeyword(keyword.trim())
  }

  function handleReset() {
    setKeyword('')
    setSearchKeyword('')
  }

  return (
    <div className="min-h-screen bg-canvas pb-20">
      <section className="border-b border-[#dce2d8] bg-[#eef1eb]">
        <div className="container-page py-14 sm:py-16">
          <div className="max-w-4xl">
            <p className="text-base font-semibold text-jade-700">
              Doanh nghiệp
            </p>

            <h1 className="mt-2 text-3xl font-semibold tracking-[-0.035em] text-ink sm:text-4xl">
              Khám phá nơi bạn muốn làm việc
            </h1>

            <p className="mt-4 max-w-3xl text-lg leading-8 text-muted">
              Tìm hiểu doanh nghiệp, quy mô,
              địa điểm và các cơ hội tuyển dụng
              đang có trên Hirify.
            </p>
          </div>

          <form
            onSubmit={handleSearch}
            className="mt-8 flex max-w-4xl flex-col gap-3 sm:flex-row"
          >
            <label className="flex min-h-16 flex-1 items-center gap-3 rounded-xl border border-[#dce2d8] bg-white px-5 shadow-sm">
              <Search
                size={21}
                className="shrink-0 text-jade-700"
              />

              <input
                className="w-full bg-transparent text-base outline-none placeholder:text-[#939b91]"
                value={keyword}
                onChange={(event) =>
                  setKeyword(event.target.value)
                }
                placeholder="Nhập tên công ty..."
              />
            </label>

            <button
              type="submit"
              className="btn-primary min-h-16"
            >
              Tìm kiếm
            </button>
          </form>
        </div>
      </section>

      <main className="container-page py-10 sm:py-12">
        <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-ink">
              Danh sách doanh nghiệp
            </h2>

            <p className="mt-1 text-base text-muted">
              {searchKeyword
                ? `Kết quả tìm kiếm cho "${searchKeyword}".`
                : 'Các doanh nghiệp đang hoạt động trên Hirify.'}
            </p>
          </div>

          {!loading && !error && (
            <span className="text-base font-medium text-muted">
              {companies.length} doanh nghiệp
            </span>
          )}
        </div>

        {error && (
          <div className="card p-8">
            <div className="flex items-start gap-4">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-red-50 text-red-600">
                <Building2 size={22} />
              </div>

              <div>
                <p className="font-semibold text-ink">
                  Chưa thể tải doanh nghiệp
                </p>

                <p className="mt-1 text-base text-muted">
                  {error}
                </p>
              </div>
            </div>
          </div>
        )}

        {loading && (
          <CompanySkeleton />
        )}

        {!loading &&
          !error &&
          companies.length === 0 && (
            <div className="card py-16 text-center">
              <Building2
                size={34}
                className="mx-auto text-jade-600"
              />

              <h3 className="mt-4 text-xl font-semibold">
                Không tìm thấy công ty
              </h3>

              <p className="mt-2 text-muted">
                Thử tìm kiếm bằng tên khác.
              </p>

              {searchKeyword && (
                <button
                  onClick={handleReset}
                  className="btn-secondary mt-6"
                >
                  Xóa tìm kiếm
                </button>
              )}
            </div>
          )}

        {!loading &&
          !error &&
          companies.length > 0 && (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {companies.map((company) => (
                <CompanyCard
                  key={company.id}
                  company={company}
                />
              ))}
            </div>
          )}
      </main>
    </div>
  )
}

function CompanyCard({ company }) {
  return (
    <Link
      viewTransition
      to={`/companies/${company.id}`}
      className="card card-hover flex h-full flex-col p-6"
    >
      <div className="flex items-start gap-4">
        {company.logoUrl ? (
          <img
            src={company.logoUrl}
            alt={company.name}
            className="h-16 w-16 shrink-0 rounded-xl border border-[#dde2d9] object-cover"
          />
        ) : (
          <div className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-jade-100 text-xl font-semibold text-jade-800">
            {company.name
              ?.charAt(0)
              .toUpperCase() || 'C'}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 text-xl font-semibold leading-7 text-ink">
            {company.name}
          </h3>

          {company.website && (
            <p className="mt-1 truncate text-sm text-muted">
              {company.website}
            </p>
          )}
        </div>
      </div>

      <div className="mt-6 space-y-3 border-t border-[#edf0eb] pt-5">
        <div className="flex items-start gap-2.5 text-base text-[#5f685c]">
          <MapPin
            size={18}
            className="mt-1 shrink-0 text-jade-700"
          />

          <span>
            {company.address ||
              'Chưa cập nhật địa điểm'}
          </span>
        </div>

        <div className="flex items-center gap-2.5 text-base text-[#5f685c]">
          <UsersRound
            size={18}
            className="shrink-0 text-jade-700"
          />

          <span>
            {company.companySize ||
              'Chưa cập nhật quy mô'}
          </span>
        </div>
      </div>

      <div className="mt-auto pt-6">
        <div className="flex items-center justify-between rounded-xl bg-jade-50 px-4 py-3">
          <span className="font-semibold text-jade-800">
            {company.openJobs ?? 0} vị trí đang mở
          </span>

          <ArrowRight
            size={18}
            className="text-jade-700"
          />
        </div>
      </div>
    </Link>
  )
}

function CompanySkeleton() {
  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {[1, 2, 3, 4].map((item) => (
        <div
          key={item}
          className="card animate-pulse p-6"
        >
          <div className="flex gap-4">
            <div className="h-16 w-16 rounded-xl bg-slate-100" />

            <div className="flex-1">
              <div className="h-5 w-3/4 rounded bg-slate-100" />
              <div className="mt-3 h-4 w-1/2 rounded bg-slate-100" />
            </div>
          </div>

          <div className="mt-6 h-4 w-full rounded bg-slate-100" />
          <div className="mt-3 h-4 w-2/3 rounded bg-slate-100" />
        </div>
      ))}
    </div>
  )
}