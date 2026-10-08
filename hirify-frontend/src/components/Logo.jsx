import { Link } from 'react-router'

export default function Logo({ compact = false, inverse = false }) {
  return (
    <Link viewTransition to="/" className={`inline-flex items-center gap-3 ${inverse ? 'text-white' : 'text-ink'}`} aria-label="Hirify - Trang chủ">
      <span className={`grid h-11 w-11 place-items-center rounded-xl text-lg font-bold ${inverse ? 'bg-jade-300 text-[#263023]' : 'bg-jade-400 text-[#263023]'}`}>H</span>
      {!compact && <span className="text-2xl font-semibold tracking-[-0.035em]">Hirify</span>}
    </Link>
  )
}
