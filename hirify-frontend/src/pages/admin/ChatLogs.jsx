import { Bot, MessageSquareText, Search, UserRound } from 'lucide-react'
import PageHeader from '../../components/PageHeader'

const logs = [
  { id: 1, user: 'Nguyễn Văn A', question: 'CV của tôi còn thiếu gì để ứng tuyển Frontend?', time: '07/10/2026 15:20', messages: 8 },
  { id: 2, user: 'Lê Minh', question: 'Gợi ý việc Java phù hợp tại Hà Nội', time: '07/10/2026 14:48', messages: 5 },
  { id: 3, user: 'Trần Thu Hà', question: 'Cách chuẩn bị phỏng vấn Business Analyst?', time: '07/10/2026 13:10', messages: 12 },
  { id: 4, user: 'Phạm Đức', question: 'Quy trình ứng tuyển trên Hirify như thế nào?', time: '07/10/2026 11:32', messages: 4 },
]

export default function AdminChatLogs() {
  return <div><PageHeader eyebrow="AI Monitoring" title="Lịch sử Chatbot" description="Theo dõi metadata phiên chat để vận hành và cải thiện chất lượng chatbot. Không hiển thị dữ liệu nhạy cảm ngoài phạm vi cho phép." /><div className="card p-4"><div className="relative"><Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input className="input pl-10" placeholder="Tìm người dùng hoặc nội dung phiên chat..." /></div></div><div className="mt-5 space-y-4">{logs.map((log) => <article key={log.id} className="card card-hover p-5"><div className="flex flex-col gap-4 sm:flex-row sm:items-center"><div className="grid h-11 w-11 place-items-center rounded-xl bg-jade-50 text-jade-700"><MessageSquareText size={19} /></div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="font-semibold">{log.user}</p><span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-bold text-slate-500">{log.messages} tin nhắn</span></div><p className="mt-1 truncate text-base text-slate-500">{log.question}</p><p className="mt-2 text-sm text-slate-400">{log.time}</p></div><button className="btn-secondary"><Bot size={16} /> Xem phiên</button></div></article>)}</div></div>
}
