import { Building2, MapPin, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import PageHeader from "../../components/PageHeader";
import publicCompanyService from "../../services/publicCompanyService";

export default function Companies() {
  const [companies, setCompanies] = useState([]);
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchCompanies("");
  }, []);

  const fetchCompanies = async (searchKeyword) => {
    try {
      setLoading(true);
      setError("");
      const data = await publicCompanyService.getCompanies(searchKeyword);
      setCompanies(Array.isArray(data) ? data : []);
    } catch (err) {
      setError("Không thể tải danh sách công ty. Vui lòng thử lại sau.");
      setCompanies([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchCompanies(keyword);
  };

  return (    <div className="container-page py-8">
      <PageHeader
        eyebrow="Doanh nghiệp đối tác"
        title="Danh sách các Công ty"
        description="Khám phá các doanh nghiệp uy tín và tìm kiếm cơ hội việc làm phù hợp."
      />

      {/* Thanh tìm kiếm */}
      <form onSubmit={handleSearch} className="card mb-8 p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              className="input pl-10"
              placeholder="Nhập tên công ty để tìm kiếm..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
          </div>
          <button type="submit" className="btn-primary sm:w-36">
            Tìm kiếm
          </button>
        </div>
      </form>

      {/* Thông báo lỗi */}
      {error && (
        <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-700">
          {error}
        </div>
      )}

      {/* Danh sách Công ty */}
      {loading ? (
        <div className="card p-12 text-center text-muted">
          Đang tải danh sách công ty...
        </div>
      ) : companies.length === 0 ? (
        <div className="card p-12 text-center text-muted">
          Không tìm thấy công ty nào phù hợp với từ khóa.
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {companies.map((company) => (
            <article
              key={company.id}
              className="card card-hover flex flex-col justify-between p-6"
            >
              <div>
                <div className="flex items-center gap-4">
                  {company.logoUrl ? (
                    <img
                      src={company.logoUrl}
                      alt={company.name}
                      className="h-16 w-16 shrink-0 rounded-xl border border-[#dde2d9] bg-white object-cover"
                    />
                  ) : (
                    <div className="grid h-16 w-16 shrink-0 place-items-center rounded-xl border border-[#dde2d9] bg-jade-50 text-xl font-bold text-jade-800">
                      {company.name?.charAt(0)?.toUpperCase() || "C"}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-xl font-semibold text-ink">
                      {company.name}
                    </h3>
                    <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-muted">
                      <Building2 size={15} />
                      {company.companySize || "Chưa cập nhật quy mô"}
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-2 text-sm text-muted">
                  {company.address && (
                    <p className="flex items-center gap-1.5 truncate">
                      <MapPin size={15} className="shrink-0" />
                      {company.address}
                    </p>
                  )}
                  <p className="line-clamp-2 mt-2 leading-relaxed text-[#5c6559]">
                    {company.description || "Chưa có mô tả công ty."}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-[#edf0eb] pt-4">
                <span className="rounded-lg bg-jade-50 px-3 py-1.5 text-sm font-semibold text-jade-800">
                  {company.openJobs || 0} việc làm đang tuyển
                </span>
                <Link
                  to={`/companies/${company.id}`}
                  className="font-semibold text-jade-700 transition hover:text-jade-900"
                >
                  Xem chi tiết →
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}