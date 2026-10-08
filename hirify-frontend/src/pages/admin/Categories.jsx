import { Edit3, Plus, Tags, Trash2 } from 'lucide-react'
import PageHeader from '../../components/PageHeader'
import { categories } from '../../data/mockData'

export default function AdminCategories() {
  return <div><PageHeader eyebrow="Danh mục hệ thống" title="Ngành nghề" description="Quản lý danh mục dùng cho tin tuyển dụng, tìm kiếm và AI matching." action={<button className="btn-primary"><Plus size={17} /> Thêm ngành nghề</button>} /><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{categories.map((cat) => <article key={cat.id} className="card p-5"><div className="flex items-start justify-between"><div className="grid h-11 w-11 place-items-center rounded-xl bg-jade-50 text-jade-700"><Tags size={19} /></div><div className="flex gap-1"><button className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-jade-100 hover:text-jade-800"><Edit3 size={15} /></button><button className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={15} /></button></div></div><h2 className="mt-4 font-semibold">{cat.name}</h2><p className="mt-1 text-base text-slate-500">{cat.jobs} việc làm đang thuộc danh mục này.</p></article>)}</div></div>
}
