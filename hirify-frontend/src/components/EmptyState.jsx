import { Inbox } from 'lucide-react'

export default function EmptyState({ title = 'Chưa có dữ liệu', description = 'Dữ liệu sẽ hiển thị tại đây khi có.' }) {
  return (
    <div className="card px-6 py-14 text-center">
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-slate-100 text-slate-500"><Inbox size={22} /></div>
      <h3 className="mt-4 font-bold text-slate-900">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-base leading-6 text-slate-500">{description}</p>
    </div>
  )
}
