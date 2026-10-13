import {
  Building2,
  Check,
  CheckCircle2,
  Clock3,
  MapPin,
  Plus,
  Search,
  ShieldCheck,
  UserPlus,
  UsersRound,
  XCircle,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import Modal from '../../components/Modal'
import PageHeader from '../../components/PageHeader'
import companyService from '../../services/companyService'

const emptyForm = {
  name: '',
  website: '',
  address: '',
  companySize: '',
  description: '',
}

function getErrorMessage(error) {
  return (
    error?.response?.data?.message ||
    'Đã xảy ra lỗi. Vui lòng thử lại.'
  )
}

function RoleBadge({ role }) {
  const isMainHr = role === 'MAIN_HR'

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold ${
        isMainHr
          ? 'bg-jade-100 text-jade-800'
          : 'bg-slate-100 text-slate-600'
      }`}
    >
      {isMainHr && <ShieldCheck size={15} />}
      {isMainHr ? 'Main HR' : 'HR'}
    </span>
  )
}

export default function RecruiterCompany() {
  const [companies, setCompanies] = useState([])
  const [currentCompanyId, setCurrentCompanyId] =
    useState(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [createOpen, setCreateOpen] = useState(false)
  const [createForm, setCreateForm] =
    useState(emptyForm)
  const [creating, setCreating] = useState(false)

  const [joinOpen, setJoinOpen] = useState(false)
  const [keyword, setKeyword] = useState('')
  const [searchResults, setSearchResults] =
    useState([])
  const [searching, setSearching] = useState(false)
  const [joiningId, setJoiningId] = useState(null)
  const [joinMessage, setJoinMessage] = useState('')

  const [joinRequests, setJoinRequests] =
    useState([])
  const [requestsLoading, setRequestsLoading] =
    useState(false)
  const [processingRequestId, setProcessingRequestId] =
    useState(null)

  const currentCompany = useMemo(
    () =>
      companies.find(
        (company) =>
          company.companyId === currentCompanyId,
      ) || null,
    [companies, currentCompanyId],
  )

  useEffect(() => {
    loadCompanies()
  }, [])

  useEffect(() => {
    if (
      currentCompany?.role === 'MAIN_HR'
    ) {
      loadJoinRequests(currentCompany.companyId)
    } else {
      setJoinRequests([])
    }
  }, [currentCompanyId, currentCompany?.role])

  async function loadCompanies() {
    try {
      setLoading(true)
      setError('')

      const data =
        await companyService.getMyCompanies()

      setCompanies(data)

      const savedId =
        companyService.getCurrentCompanyId()

      const validSavedCompany = data.find(
        (company) =>
          company.companyId === savedId,
      )

      if (validSavedCompany) {
        setCurrentCompanyId(
          validSavedCompany.companyId,
        )
      } else if (data.length > 0) {
        setCurrentCompanyId(
          data[0].companyId,
        )

        companyService.setCurrentCompanyId(
          data[0].companyId,
        )
      } else {
        setCurrentCompanyId(null)
        companyService.clearCurrentCompany()
      }
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  async function loadJoinRequests(companyId) {
    try {
      setRequestsLoading(true)

      const data =
        await companyService.getJoinRequests(
          companyId,
        )

      setJoinRequests(data)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setRequestsLoading(false)
    }
  }

  function selectCompany(companyId) {
    setCurrentCompanyId(companyId)
    companyService.setCurrentCompanyId(companyId)
  }

  function handleCreateChange(event) {
    const { name, value } = event.target

    setCreateForm((current) => ({
      ...current,
      [name]: value,
    }))
  }

  async function handleCreateCompany(event) {
    event.preventDefault()

    if (!createForm.name.trim()) {
      return
    }

    try {
      setCreating(true)
      setError('')

      const company =
        await companyService.createCompany({
          ...createForm,
          name: createForm.name.trim(),
        })

      setCompanies((current) => [
        ...current,
        company,
      ])

      setCurrentCompanyId(company.companyId)

      companyService.setCurrentCompanyId(
        company.companyId,
      )

      setCreateForm(emptyForm)
      setCreateOpen(false)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setCreating(false)
    }
  }

  async function handleSearch(event) {
    event.preventDefault()

    try {
      setSearching(true)
      setJoinMessage('')

      const data =
        await companyService.searchCompanies(
          keyword.trim(),
        )

      setSearchResults(data)
    } catch (err) {
      setJoinMessage(getErrorMessage(err))
    } finally {
      setSearching(false)
    }
  }

  async function handleJoin(companyId) {
    try {
      setJoiningId(companyId)
      setJoinMessage('')

      await companyService.requestToJoin(
        companyId,
      )

      setJoinMessage(
        'Đã gửi yêu cầu tham gia. Bạn cần chờ Main HR phê duyệt.',
      )
    } catch (err) {
      setJoinMessage(getErrorMessage(err))
    } finally {
      setJoiningId(null)
    }
  }

  async function handleApprove(membershipId) {
    if (!currentCompany) return

    try {
      setProcessingRequestId(membershipId)

      await companyService.approveJoinRequest(
        currentCompany.companyId,
        membershipId,
      )

      setJoinRequests((current) =>
        current.filter(
          (request) =>
            request.membershipId !== membershipId,
        ),
      )
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setProcessingRequestId(null)
    }
  }

  async function handleReject(membershipId) {
    if (!currentCompany) return

    try {
      setProcessingRequestId(membershipId)

      await companyService.rejectJoinRequest(
        currentCompany.companyId,
        membershipId,
      )

      setJoinRequests((current) =>
        current.filter(
          (request) =>
            request.membershipId !== membershipId,
        ),
      )
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setProcessingRequestId(null)
    }
  }

  const myCompanyIds = new Set(
    companies.map(
      (company) => company.companyId,
    ),
  )

  return (
    <div>
      <PageHeader
        eyebrow="Không gian tuyển dụng"
        title="Công ty của tôi"
        description="Quản lý các công ty bạn đang làm việc hoặc gửi yêu cầu tham gia một công ty có sẵn."
        action={
          <div className="flex flex-wrap gap-3">
            <button
              className="btn-secondary"
              onClick={() => {
                setJoinOpen(true)
                setJoinMessage('')
              }}
            >
              <UserPlus size={17} />
              Tham gia công ty
            </button>

            <button
              className="btn-primary"
              onClick={() =>
                setCreateOpen(true)
              }
            >
              <Plus size={17} />
              Tạo công ty
            </button>
          </div>
        }
      />

      {error && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-base text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="card p-8 text-muted">
          Đang tải danh sách công ty...
        </div>
      ) : companies.length === 0 ? (
        <div className="card p-10 text-center">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-jade-100 text-jade-700">
            <Building2 size={30} />
          </div>

          <h2 className="mt-5 text-2xl font-semibold">
            Bạn chưa thuộc công ty nào
          </h2>

          <p className="mx-auto mt-2 max-w-xl text-muted">
            Tạo một công ty mới để trở thành
            Main HR hoặc gửi yêu cầu tham gia
            công ty đã có trên Hirify.
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              className="btn-secondary"
              onClick={() =>
                setJoinOpen(true)
              }
            >
              <UserPlus size={17} />
              Tham gia công ty
            </button>

            <button
              className="btn-primary"
              onClick={() =>
                setCreateOpen(true)
              }
            >
              <Plus size={17} />
              Tạo công ty
            </button>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
          <section className="card p-5">
            <div className="mb-4">
              <h2 className="text-xl font-semibold">
                Công ty đang làm
              </h2>

              <p className="mt-1 text-sm text-muted">
                Chọn công ty bạn muốn quản lý.
              </p>
            </div>

            <div className="grid gap-3">
              {companies.map((company) => {
                const active =
                  company.companyId ===
                  currentCompanyId

                return (
                  <button
                    key={company.companyId}
                    onClick={() =>
                      selectCompany(
                        company.companyId,
                      )
                    }
                    className={`w-full rounded-xl border p-4 text-left transition ${
                      active
                        ? 'border-jade-400 bg-jade-50'
                        : 'border-[#e1e5de] bg-white hover:border-jade-300 hover:bg-[#fafbf9]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-jade-100 text-lg font-semibold text-jade-800">
                        {company.name
                          ?.charAt(0)
                          .toUpperCase() ||
                          'C'}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="truncate font-semibold text-ink">
                            {company.name}
                          </p>

                          {active && (
                            <Check
                              size={18}
                              className="shrink-0 text-jade-700"
                            />
                          )}
                        </div>

                        <div className="mt-2">
                          <RoleBadge
                            role={company.role}
                          />
                        </div>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </section>

          {currentCompany && (
            <div className="grid gap-6">
              <section className="card overflow-hidden">
                <div className="h-32 bg-linear-to-r from-slate-950 to-jade-700" />

                <div className="p-6">
                  <div className="-mt-14 flex flex-col gap-5 sm:flex-row sm:items-end">
                    <div className="grid h-24 w-24 place-items-center rounded-xl border-4 border-white bg-white text-3xl font-semibold text-jade-700 shadow-md">
                      {currentCompany.name
                        ?.charAt(0)
                        .toUpperCase()}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-3">
                        <h2 className="text-2xl font-semibold">
                          {currentCompany.name}
                        </h2>

                        <RoleBadge
                          role={
                            currentCompany.role
                          }
                        />
                      </div>

                      <p className="mt-2 text-muted">
                        {currentCompany.role ===
                        'MAIN_HR'
                          ? 'Bạn là Main HR của công ty này.'
                          : 'Bạn là HR của công ty này.'}
                      </p>
                    </div>
                  </div>

                  <div className="mt-8 grid gap-5 sm:grid-cols-2">
                    <Info
                      label="Website"
                      value={
                        currentCompany.website ||
                        'Chưa cập nhật'
                      }
                    />

                    <Info
                      label="Quy mô"
                      value={
                        currentCompany.companySize ||
                        'Chưa cập nhật'
                      }
                    />

                    <Info
                      label="Địa điểm"
                      value={
                        currentCompany.address ||
                        'Chưa cập nhật'
                      }
                      icon={MapPin}
                    />

                    <Info
                      label="Vai trò của bạn"
                      value={
                        currentCompany.role ===
                        'MAIN_HR'
                          ? 'Main HR'
                          : 'HR'
                      }
                      icon={UsersRound}
                    />
                  </div>

                  <div className="mt-6">
                    <p className="label">
                      Giới thiệu công ty
                    </p>

                    <div className="rounded-xl border border-[#e1e5de] bg-[#fafbf9] p-5 text-base leading-7 text-muted">
                      {currentCompany.description ||
                        'Công ty chưa cập nhật phần giới thiệu.'}
                    </div>
                  </div>
                </div>
              </section>

              {currentCompany.role ===
                'MAIN_HR' && (
                <section className="card p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h2 className="text-xl font-semibold">
                        Yêu cầu tham gia
                      </h2>

                      <p className="mt-1 text-sm text-muted">
                        Chỉ Main HR mới có
                        quyền phê duyệt thành
                        viên mới.
                      </p>
                    </div>

                    <span className="rounded-full bg-jade-100 px-3 py-1 text-sm font-semibold text-jade-800">
                      {joinRequests.length}{' '}
                      đang chờ
                    </span>
                  </div>

                  {requestsLoading ? (
                    <p className="mt-6 text-muted">
                      Đang tải yêu cầu...
                    </p>
                  ) : joinRequests.length ===
                    0 ? (
                    <div className="mt-6 rounded-xl border border-dashed border-[#d9ded5] p-8 text-center">
                      <CheckCircle2
                        size={28}
                        className="mx-auto text-jade-600"
                      />

                      <p className="mt-3 font-semibold">
                        Không có yêu cầu nào
                      </p>

                      <p className="mt-1 text-sm text-muted">
                        Các yêu cầu tham gia
                        mới sẽ hiển thị tại đây.
                      </p>
                    </div>
                  ) : (
                    <div className="mt-6 grid gap-3">
                      {joinRequests.map(
                        (request) => (
                          <div
                            key={
                              request.membershipId
                            }
                            className="flex flex-col gap-4 rounded-xl border border-[#e1e5de] p-4 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="font-semibold">
                                  {
                                    request.recruiterName
                                  }
                                </p>

                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-sm font-semibold text-amber-700">
                                  <Clock3
                                    size={13}
                                  />
                                  Đang chờ
                                </span>
                              </div>

                              <p className="mt-1 text-sm text-muted">
                                {
                                  request.recruiterEmail
                                }
                              </p>
                            </div>

                            <div className="flex gap-2">
                              <button
                                disabled={
                                  processingRequestId ===
                                  request.membershipId
                                }
                                onClick={() =>
                                  handleReject(
                                    request.membershipId,
                                  )
                                }
                                className="btn-secondary px-4 py-2.5"
                              >
                                <XCircle
                                  size={16}
                                />
                                Từ chối
                              </button>

                              <button
                                disabled={
                                  processingRequestId ===
                                  request.membershipId
                                }
                                onClick={() =>
                                  handleApprove(
                                    request.membershipId,
                                  )
                                }
                                className="btn-primary px-4 py-2.5"
                              >
                                <CheckCircle2
                                  size={16}
                                />
                                Duyệt
                              </button>
                            </div>
                          </div>
                        ),
                      )}
                    </div>
                  )}
                </section>
              )}
            </div>
          )}
        </div>
      )}

      <Modal
        open={createOpen}
        onClose={() =>
          !creating && setCreateOpen(false)
        }
        title="Tạo công ty mới"
        footer={
          <>
            <button
              type="button"
              className="btn-secondary"
              disabled={creating}
              onClick={() =>
                setCreateOpen(false)
              }
            >
              Hủy
            </button>

            <button
              form="create-company-form"
              type="submit"
              className="btn-primary"
              disabled={
                creating ||
                !createForm.name.trim()
              }
            >
              <Building2 size={17} />
              {creating
                ? 'Đang tạo...'
                : 'Tạo công ty'}
            </button>
          </>
        }
      >
        <form
          id="create-company-form"
          onSubmit={handleCreateCompany}
          className="grid gap-5"
        >
          <Field
            label="Tên công ty"
            name="name"
            value={createForm.name}
            onChange={handleCreateChange}
            required
            placeholder="Ví dụ: ABC Technology"
          />

          <Field
            label="Website"
            name="website"
            value={createForm.website}
            onChange={handleCreateChange}
            placeholder="https://abc.vn"
          />

          <Field
            label="Địa chỉ"
            name="address"
            value={createForm.address}
            onChange={handleCreateChange}
            placeholder="Hà Nội"
          />

          <Field
            label="Quy mô"
            name="companySize"
            value={createForm.companySize}
            onChange={handleCreateChange}
            placeholder="50 - 100 nhân sự"
          />

          <div>
            <label className="label">
              Giới thiệu công ty
            </label>

            <textarea
              className="input min-h-32 resize-none"
              name="description"
              value={createForm.description}
              onChange={handleCreateChange}
              placeholder="Mô tả ngắn về công ty..."
            />
          </div>
        </form>
      </Modal>

      <Modal
        open={joinOpen}
        onClose={() => {
          setJoinOpen(false)
          setJoinMessage('')
        }}
        title="Tham gia công ty"
      >
        <form
          onSubmit={handleSearch}
          className="flex gap-2"
        >
          <input
            className="input"
            value={keyword}
            onChange={(event) =>
              setKeyword(event.target.value)
            }
            placeholder="Tìm tên công ty..."
          />

          <button
            type="submit"
            className="btn-primary shrink-0 px-4"
            disabled={searching}
          >
            <Search size={18} />
          </button>
        </form>

        {joinMessage && (
          <div className="mt-4 rounded-xl border border-jade-200 bg-jade-50 p-4 text-sm text-jade-800">
            {joinMessage}
          </div>
        )}

        <div className="mt-5 grid max-h-96 gap-3 overflow-y-auto">
          {searchResults.map((company) => {
            const alreadyMember =
              myCompanyIds.has(company.id)

            return (
              <div
                key={company.id}
                className="flex items-center justify-between gap-4 rounded-xl border border-[#e1e5de] p-4"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold">
                    {company.name}
                  </p>

                  <p className="mt-1 truncate text-sm text-muted">
                    {company.address ||
                      'Chưa cập nhật địa chỉ'}
                  </p>
                </div>

                {alreadyMember ? (
                  <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-jade-700">
                    <Check size={16} />
                    Đã tham gia
                  </span>
                ) : (
                  <button
                    type="button"
                    className="btn-secondary shrink-0 px-4 py-2.5"
                    disabled={
                      joiningId === company.id
                    }
                    onClick={() =>
                      handleJoin(company.id)
                    }
                  >
                    <UserPlus size={16} />
                    {joiningId ===
                    company.id
                      ? 'Đang gửi...'
                      : 'Tham gia'}
                  </button>
                )}
              </div>
            )
          })}

          {!searching &&
            searchResults.length === 0 &&
            keyword && (
              <p className="py-6 text-center text-muted">
                Không tìm thấy công ty phù hợp.
              </p>
            )}
        </div>
      </Modal>
    </div>
  )
}

function Field({
  label,
  name,
  value,
  onChange,
  placeholder,
  required,
}) {
  return (
    <div>
      <label className="label">
        {label}
      </label>

      <input
        className="input"
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
      />
    </div>
  )
}

function Info({
  label,
  value,
  icon: Icon,
}) {
  return (
    <div className="rounded-xl border border-[#e1e5de] p-4">
      <p className="text-sm font-semibold text-muted">
        {label}
      </p>

      <div className="mt-2 flex items-center gap-2 font-semibold text-ink">
        {Icon && (
          <Icon
            size={17}
            className="shrink-0 text-jade-700"
          />
        )}

        <span>{value}</span>
      </div>
    </div>
  )
}