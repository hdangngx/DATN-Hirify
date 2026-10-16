import { MessageSquare } from 'lucide-react'
import { useEffect, useState } from 'react'
import PageHeader from '../../components/PageHeader'

export default function AdminChatLogs() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    // Nếu có API lấy chat log thực tế thì gọi tại đây. Mặc định khởi tạo rỗng để không hiện data giả.
    setLogs([])
  }, [])

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Quản trị hệ thống"
        title="Lịch sử Trò chuyện AI"
        description="Nhật ký trò chuyện của người dùng với Chatbot AI tuyển dụng."
      />

      <div className="card overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-500">Đang tải nhật ký trò chuyện...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b text-slate-700 font-semibold">
                <tr>
                  <th className="p-4">Thời gian</th>
                  <th className="p-4">Người dùng</th>
                  <th className="p-4">Nội dung câu hỏi</th>
                  <th className="p-4">Phản hồi của AI</th>
                </tr>
              </thead>
              <tbody className="divide-y text-slate-600">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="p-6 text-center text-slate-500">
                      Chưa có nhật ký trò chuyện nào trong CSDL.
                    </td>
                  </tr>
                ) : (
                  logs.map((log, index) => (
                    <tr key={index} className="hover:bg-slate-50">
                      <td className="p-4 text-xs text-slate-400">{log.createdAt}</td>
                      <td className="p-4 font-semibold text-ink">{log.userName}</td>
                      <td className="p-4 max-w-xs truncate">{log.userPrompt}</td>
                      <td className="p-4 max-w-xs truncate">{log.aiResponse}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}