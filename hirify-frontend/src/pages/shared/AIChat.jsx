import { Bot, Send, Sparkles, UserRound, LoaderCircle, ShieldCheck, Square } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import PageHeader from '../../components/PageHeader'
import { useAuth } from '../../context/AuthContext'
import chatApi from '../../services/chatApi'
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
  const scrollRef = useRef(null)
  const abortControllerRef = useRef(null)

  useEffect(() => {
    setMessages([{ role: 'assistant', text: config.welcome(user?.name) }])
    setInput('')
  }, [role, user?.name])

  useEffect(() => {
    const element = scrollRef.current
    if (element) element.scrollTop = element.scrollHeight
  }, [messages, sending])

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

    // Chỉ thêm tin nhắn người dùng, KHÔNG chèn tin nhắn rỗng của AI
    setMessages((prev) => [...prev, { role: 'user', text: question }])

    try {
      // Dùng chatApi chính thống (qua Axios Interceptor để đảm bảo luôn có Token hợp lệ)
      const data = await chatApi.sendMessage(question, controller.signal)
      const aiReply = data?.reply || data?.message || (typeof data === 'string' ? data : null)
      if (!aiReply?.trim()) throw new Error('Gemini không trả về nội dung.')
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: aiReply },
      ])
    } catch (error) {
      if (error?.name === 'CanceledError' || error?.code === 'ERR_CANCELED' || controller.signal.aborted) {
        return // Bấm dừng thì không báo lỗi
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

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
        <section className="card flex h-[680px] min-h-[540px] flex-col overflow-hidden">
          {/* Chat header */}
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

          {/* Messages List */}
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

          {/* Input */}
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
                /* Nút DỪNG khi AI đang tạo câu trả lời */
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
                /* Nút GỬI bình thường khi không gửi */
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

        {/* Sidebar */}
        <aside className="space-y-5">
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

          <div className="rounded-xl border border-jade-100 bg-jade-50 p-5">
            <p className="text-sm font-semibold text-jade-900">Lưu ý</p>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Hệ thống kết nối trực tiếp với mô hình Gemini AI. Dữ liệu ngữ cảnh cá nhân của bạn đã được tích hợp an toàn để AI đưa ra câu trả lời chính xác nhất.
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}