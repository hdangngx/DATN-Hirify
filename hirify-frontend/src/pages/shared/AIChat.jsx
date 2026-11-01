import { Bot, Send, Sparkles, UserRound, LoaderCircle, ShieldCheck, Square, History, MessageSquare } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import PageHeader from '../../components/PageHeader'
import { useAuth } from '../../context/AuthContext'
import chatApi from '../../services/chatApi'
import api from '../../services/api'
import AIMarkdown from '../../components/AIMarkdown'

const configs = {
  candidate: {
    eyebrow: 'Career Assistant',
    title: 'Trợ lý nghề nghiệp của bạn',
    description: 'Tư vấn CV, kỹ năng, phỏng vấn và định hướng nghề nghiệp cùng Hirify AI.',
    name: 'Hirify Career Assistant',
    welcome: (name) =>
      `Chào ${name || 'bạn'}! Mình là trợ lý nghề nghiệp của Hirify. Bạn muốn được tư vấn về CV, kỹ năng, phỏng vấn hay định hướng công việc?`,
    suggestions: [
      'Hướng dẫn viết CV cho sinh viên IT',
      'Cần kỹ năng gì để trở thành Java Backend Developer?',
      'Gợi ý lộ trình học Spring Boot',
      'Cách chuẩn bị cho buổi phỏng vấn đầu tiên',
    ],
    features: ['Tư vấn CV', 'Định hướng nghề nghiệp', 'Phát triển kỹ năng', 'Chuẩn bị phỏng vấn'],
  },
  recruiter: {
    eyebrow: 'Recruitment Assistant',
    title: 'Trợ lý tuyển dụng của bạn',
    description: 'Hỗ trợ xây dựng tin tuyển dụng, phỏng vấn và quản lý quy trình tuyển dụng.',
    name: 'Hirify Recruitment Assistant',
    welcome: (name) =>
      `Chào ${name || 'bạn'}! Mình là trợ lý tuyển dụng của Hirify. Mình có thể giúp bạn viết JD, lên kế hoạch tuyển dụng hoặc chuẩn bị câu hỏi phỏng vấn.`,
    suggestions: [
      'Viết JD tuyển dụng Java Backend Developer',
      'Gợi ý câu hỏi phỏng vấn lập trình viên',
      'Cách đánh giá ứng viên phù hợp',
      'Viết email mời ứng viên phỏng vấn',
    ],
    features: ['Soạn mô tả công việc', 'Tư vấn tuyển dụng', 'Câu hỏi phỏng vấn', 'Quy trình tuyển dụng'],
  },
}

export default function AIChat() {
  const { user } = useAuth()
  const role = user?.role === 'recruiter' ? 'recruiter' : 'candidate'
  const config = configs[role]
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [sessions, setSessions] = useState([])
  const [loadingSessions, setLoadingSessions] = useState(false)

  const scrollRef = useRef(null)
  const abortControllerRef = useRef(null)

  useEffect(() => {
    setMessages([{ role: 'assistant', text: config.welcome(user?.name) }])
    setInput('')
    fetchChatSessions()
  }, [role, user?.name])

  useEffect(() => {
    const element = scrollRef.current
    if (element) element.scrollTop = element.scrollHeight
  }, [messages, sending])

  // Lấy danh sách phiên hội thoại cũ của người dùng
  const fetchChatSessions = async () => {
    try {
      setLoadingSessions(true)
      const res = await api.get('/chat/sessions')
      const sessionList = res.data?.data?.content || res.data?.content || []
      setSessions(sessionList)
    } catch (e) {
      console.warn('Chưa thể tải danh sách phiên chat:', e)
    } finally {
      setLoadingSessions(false)
    }
  }

  // Tải chi tiết phiên chat khi click vào lịch sử
  const handleLoadSession = async (sessionId) => {
    try {
      setSending(true)
      const res = await api.get(`/chat/sessions/${sessionId}`)
      const detail = res.data?.data || res.data
      if (detail && Array.isArray(detail.messages)) {
        const mapped = detail.messages.map((m) => ({
          role: m.sender === 'USER' ? 'user' : 'assistant',
          text: m.content,
        }))
        setMessages(mapped)
      }
    } catch (err) {
      alert('Không thể tải chi tiết phiên hội thoại.')
    } finally {
      setSending(false)
    }
  }

  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
    }
    setSending(false)
  }

  async function send(text = input) {
    const question = text.trim()
    if (!question || sending) return

    const controller = new AbortController()
    abortControllerRef.current = controller
    setSending(true)
    setInput('')

    // Thêm tin nhắn của User
    setMessages((prev) => [...prev, { role: 'user', text: question }])

    try {
      const data = await chatApi.sendMessage(question, controller.signal)
      const aiReply = data?.reply || data?.message || (typeof data === 'string' ? data : null)
      if (!aiReply?.trim()) throw new Error('Gemini không trả về nội dung.')
      
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: aiReply },
      ])
      fetchChatSessions()
    } catch (error) {
      if (error?.name === 'CanceledError' || error?.code === 'ERR_CANCELED' || controller.signal.aborted) {
        return
      }
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: error.response?.data?.message ||
            error.message ||
            'Không thể nhận phản hồi từ AI. Vui lòng thử lại sau.',
          error: true,
        },
      ])
    } finally {
      setSending(false)
      abortControllerRef.current = null
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow={config.eyebrow}
        title={config.title}
        description={config.description}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        {/* Khung chat chính */}
        <section className="card flex h-[680px] min-h-[540px] flex-col overflow-hidden">
          <div className="flex items-center gap-3 border-b border-slate-100 p-4 sm:px-6">
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-jade-400 text-white">
              <Bot size={21} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-base font-semibold text-ink">{config.name}</p>
              <p className="text-sm text-jade-700">Trợ lý AI · Gemini</p>
            </div>
            <span className="hidden rounded-full bg-jade-50 px-3 py-1.5 text-xs font-semibold text-jade-800 sm:block">
              {role === 'recruiter' ? 'Recruiter' : 'Candidate'}
            </span>
          </div>

          <div
            ref={scrollRef}
            className="min-h-0 flex-1 space-y-5 overflow-y-auto bg-slate-50/60 p-4 sm:p-6"
            aria-live="polite"
          >
            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex items-start gap-3 ${message.role === 'user' ? 'justify-end' : ''}`}
              >
                {message.role === 'assistant' && (
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-jade-400 text-white">
                    <Bot size={17} />
                  </div>
                )}
                <div
                  className={`max-w-[85%] break-words rounded-2xl px-4 py-3 text-base leading-7 ${
                    message.role === 'user'
                      ? 'rounded-tr-md bg-slate-950 text-white whitespace-pre-wrap'
                      : message.error
                      ? 'rounded-tl-md border border-red-200 bg-red-50 text-red-700 whitespace-pre-wrap'
                      : 'rounded-tl-md border border-slate-200 bg-white text-slate-700 shadow-xs'
                  }`}
                >
                  {message.role === 'assistant' && !message.error ? (
                    <AIMarkdown content={message.text} />
                  ) : (
                    message.text
                  )}
                </div>
                {message.role === 'user' && (
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-200 text-slate-600">
                    <UserRound size={17} />
                  </div>
                )}
              </div>
            ))}

            {sending && (
              <div className="flex items-center gap-3">
                <div className="grid h-9 w-9 place-items-center rounded-xl bg-jade-400 text-white">
                  <Bot size={17} />
                </div>
                <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500">
                  <LoaderCircle size={16} className="animate-spin text-jade-700" />
                  Hirify AI đang trả lời...
                </div>
              </div>
            )}
          </div>

          {/* Form nhập liệu */}
          <div className="border-t border-slate-100 bg-white p-4 sm:px-6">
            <div className="mb-3 flex flex-wrap gap-2">
              {config.suggestions.slice(0, 2).map((question) => (
                <button
                  key={question}
                  type="button"
                  disabled={sending}
                  onClick={() => send(question)}
                  className="rounded-full bg-slate-100 px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-jade-100 hover:text-jade-900 disabled:opacity-50"
                >
                  {question}
                </button>
              ))}
            </div>

            <div className="flex items-end gap-3">
              <textarea
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault()
                    send()
                  }
                }}
                placeholder="Nhập câu hỏi của bạn..."
                aria-label="Nội dung tin nhắn"
                maxLength={2000}
                rows={2}
                disabled={sending}
                className="input min-h-14 flex-1 resize-none"
              />

              {sending ? (
                <button
                  type="button"
                  onClick={handleStop}
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white transition-colors hover:bg-slate-800"
                  aria-label="Dừng câu trả lời"
                  title="Dừng phản hồi"
                >
                  <Square size={16} fill="currentColor" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => send()}
                  disabled={!input.trim()}
                  className="btn-primary flex h-14 shrink-0 items-center justify-center gap-2 px-5 disabled:cursor-not-allowed disabled:opacity-50"
                  aria-label="Gửi tin nhắn"
                >
                  <Send size={19} />
                </button>
              )}
            </div>
            <p className="mt-3 text-xs text-slate-400">
              Enter để gửi · Shift + Enter để xuống dòng · AI có thể mắc sai sót.
            </p>
          </div>
        </section>

        {/* Sidebar Lịch sử & Thông tin */}
        <aside className="space-y-5">
          {/* Lịch sử phiên trò chuyện */}
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-3 text-slate-900 font-bold text-base">
              <History size={18} className="text-jade-700" />
              <span>Phiên hội thoại trước</span>
            </div>
            {loadingSessions ? (
              <p className="text-xs text-slate-400">Đang tải lịch sử...</p>
            ) : sessions.length === 0 ? (
              <p className="text-xs text-slate-400">Chưa có phiên trò chuyện nào.</p>
            ) : (
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {sessions.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => handleLoadSession(s.id)}
                    className="w-full text-left p-2 rounded-lg hover:bg-slate-100 text-xs text-slate-700 truncate flex items-center gap-2 transition"
                  >
                    <MessageSquare size={13} className="shrink-0 text-slate-400" />
                    <span className="truncate">{s.title || 'Phiên không tên'}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl bg-slate-950 p-5 text-white">
            <Sparkles size={23} className="text-jade-400" />
            <h3 className="mt-4 text-lg font-semibold">Gợi ý câu hỏi</h3>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              Bắt đầu cuộc trò chuyện với một chủ đề phù hợp.
            </p>
            <div className="mt-5 grid gap-2">
              {config.suggestions.map((question) => (
                <button
                  key={question}
                  type="button"
                  onClick={() => send(question)}
                  disabled={sending}
                  className="rounded-xl bg-slate-900 px-4 py-3 text-left text-sm leading-6 text-slate-200 transition-colors hover:bg-slate-800 disabled:opacity-50"
                >
                  {question}
                </button>
              ))}
            </div>
          </div>

          <div className="card p-5">
            <h3 className="text-lg font-semibold text-ink">AI có thể hỗ trợ</h3>
            <div className="mt-4 space-y-3">
              {config.features.map((feature) => (
                <div key={feature} className="flex items-center gap-2.5 text-sm text-slate-600">
                  <ShieldCheck size={17} className="shrink-0 text-jade-700" />
                  <span>{feature}</span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}