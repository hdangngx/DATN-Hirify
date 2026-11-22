import {
  Bot,
  Send,
  Sparkles,
  UserRound,
  LoaderCircle,
  Square,
  MessageSquare,
  Trash2,
  Plus,
  Clock,
  Copy,
  Check,
} from 'lucide-react'
import { useEffect, useRef, useState, useCallback } from 'react'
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
  const [sessions, setSessions] = useState([])
  const [currentSessionId, setCurrentSessionId] = useState(null)
  const [loadingSessions, setLoadingSessions] = useState(true)

  // State tiện ích Copy
  const [copiedIndex, setCopiedIndex] = useState(null)

  const scrollRef = useRef(null)
  const abortControllerRef = useRef(null)
  const isSendingRef = useRef(false)

  useEffect(() => {
    const element = scrollRef.current
    if (element) {
      element.scrollTop = element.scrollHeight
    }
  }, [messages, sending])

  const formatBackendMessages = useCallback((rawMessages) => {
    if (!Array.isArray(rawMessages) || rawMessages.length === 0) return []
    return rawMessages.map((m) => ({
      id: m.id ? Number(m.id) : null,
      role: m.sender === 'USER' ? 'user' : 'assistant',
      text: m.content,
      feedback: m.feedback || null,
    }))
  }, [])

  const loadSessions = useCallback(async (autoSelectLatest = false) => {
    try {
      setLoadingSessions(true)
      const data = await chatApi.getSessions(0, 50)
      const sessionList = data?.content || (Array.isArray(data) ? data : [])
      setSessions(sessionList)

      if (autoSelectLatest && sessionList.length > 0) {
        const latestSession = sessionList[0]
        setCurrentSessionId(latestSession.id)
        const detail = await chatApi.getSessionDetail(latestSession.id)
        const parsedMsgs = formatBackendMessages(detail?.messages)
        if (parsedMsgs.length > 0) {
          setMessages(parsedMsgs)
        } else {
          setMessages([{ role: 'assistant', text: config.welcome(user?.name) }])
        }
      } else if (autoSelectLatest && sessionList.length === 0) {
        setMessages([{ role: 'assistant', text: config.welcome(user?.name) }])
      }
    } catch (err) {
      console.error('Lỗi khi tải danh sách phiên trò chuyện:', err)
      if (autoSelectLatest) {
        setMessages([{ role: 'assistant', text: config.welcome(user?.name) }])
      }
    } finally {
      setLoadingSessions(false)
    }
  }, [config, formatBackendMessages, user?.name])

  useEffect(() => {
    loadSessions(true)
  }, [loadSessions])

  const handleSelectSession = async (sessionId) => {
    if (isSendingRef.current || sending || currentSessionId === sessionId) return
    try {
      setCurrentSessionId(sessionId)
      const detail = await chatApi.getSessionDetail(sessionId)
      const parsedMsgs = formatBackendMessages(detail?.messages)
      if (parsedMsgs.length > 0) {
        setMessages(parsedMsgs)
      } else {
        setMessages([{ role: 'assistant', text: config.welcome(user?.name) }])
      }
    } catch (err) {
      console.error('Lỗi khi tải chi tiết phiên trò chuyện:', err)
    }
  }

  const handleNewChat = () => {
    if (isSendingRef.current || sending) return
    setCurrentSessionId(null)
    setMessages([{ role: 'assistant', text: config.welcome(user?.name) }])
    setInput('')
  }

  const handleDeleteSession = async (e, sessionId) => {
    e.stopPropagation()
    if (isSendingRef.current || sending) return
    if (!window.confirm('Bạn có chắc chắn muốn xóa phiên trò chuyện này không?')) return
    try {
      await chatApi.deleteSession(sessionId)
      setSessions((prev) => prev.filter((s) => s.id !== sessionId))
      if (currentSessionId === sessionId) {
        handleNewChat()
      }
    } catch (err) {
      alert(err?.response?.data?.message || 'Không thể xóa phiên trò chuyện.')
    }
  }

  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
    }
    isSendingRef.current = false
    setSending(false)
  }

  // Tiện ích sao chép câu trả lời
  const handleCopy = (text, index) => {
    if (!text) return
    navigator.clipboard.writeText(text).then(() => {
      setCopiedIndex(index)
      setTimeout(() => setCopiedIndex(null), 2000)
    })
  }

  async function send(text = input) {
    const question = text.trim()
    if (!question || isSendingRef.current || sending) return

    isSendingRef.current = true
    const controller = new AbortController()
    abortControllerRef.current = controller
    setSending(true)
    setInput('')

    setMessages((prev) => [
      ...prev,
      { role: 'user', text: question },
      { role: 'assistant', text: '', id: null },
    ])

    try {
      await chatApi.streamMessage({
        message: question,
        sessionId: currentSessionId,
        signal: controller.signal,
        onMeta: (newSessionId) => {
          if (newSessionId && !currentSessionId) {
            setCurrentSessionId(newSessionId)
            // 👉 Cập nhật danh sách lịch sử bên phải NGAY LẬP TỨC khi phiên vừa được tạo
            loadSessions(false)
          }
        },
        onChunk: (chunkText) => {
          setMessages((prev) => {
            const next = [...prev]
            const lastIdx = next.length - 1
            if (lastIdx >= 0 && next[lastIdx].role === 'assistant') {
              next[lastIdx] = {
                ...next[lastIdx],
                text: next[lastIdx].text + chunkText,
              }
            }
            return next
          })
        },
        onError: (errorMessage) => {
          setMessages((prev) => {
            const next = [...prev]
            const lastIdx = next.length - 1
            if (lastIdx >= 0 && next[lastIdx].role === 'assistant') {
              next[lastIdx] = {
                ...next[lastIdx],
                text: next[lastIdx].text
                  ? `${next[lastIdx].text}\n\n[Lỗi]: ${errorMessage}`
                  : errorMessage,
                error: true,
              }
            }
            return next
          })
          isSendingRef.current = false
          setSending(false)
        },
        onDone: (finalSessionId, messageId) => {
          if (finalSessionId) {
            setCurrentSessionId(finalSessionId)
          }
          if (messageId) {
            setMessages((prev) => {
              const next = [...prev]
              const lastIdx = next.length - 1
              if (lastIdx >= 0 && next[lastIdx].role === 'assistant') {
                next[lastIdx] = { ...next[lastIdx], id: Number(messageId) }
              }
              return next
            })
          }
          // 👉 ĐƯA NÚT VỀ GỬI VÀ LOAD LẠI TIÊU ĐỀ PHIÊN TỨC THÌ
          isSendingRef.current = false
          setSending(false)
          loadSessions(false)
        },
      })
    } catch (error) {
      if (error?.name === 'AbortError' || controller.signal.aborted) {
        return
      }
      setMessages((prev) => {
        const next = [...prev]
        const lastIdx = next.length - 1
        if (lastIdx >= 0 && next[lastIdx].role === 'assistant') {
          next[lastIdx] = {
            ...next[lastIdx],
            text: 'Không thể nhận phản hồi từ AI vào lúc này. Vui lòng thử lại sau ít phút.',
            error: true,
          }
        }
        return next
      })
    } finally {
      isSendingRef.current = false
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

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px] items-start">
        {/* Khung chat chính cố định chuẩn 1050px (tương ứng chiều dọc 5 đoạn chat + gợi ý câu hỏi + AI hỗ trợ) */}
        <section className="card flex flex-col overflow-hidden min-h-0 h-[740px] xl:h-[1050px] xl:max-h-[1050px]">
          <div className="flex shrink-0 items-center gap-3 border-b border-slate-100 p-4 sm:px-6">
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-jade-400 text-white">
              <Bot size={21} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-base font-semibold text-ink">{config.name}</p>
              <p className="text-sm text-jade-700">Trợ lý AI · Gemini Stream</p>
            </div>
            <span className="hidden rounded-full bg-jade-50 px-3 py-1.5 text-xs font-semibold text-jade-800 sm:block">
              {role === 'recruiter' ? 'Recruiter' : 'Candidate'}
            </span>
          </div>

          <div
            ref={scrollRef}
            className="min-h-0 flex-1 space-y-5 overflow-y-auto bg-slate-50/60 p-4 sm:p-6 thin-scrollbar"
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
                <div className={`max-w-[85%] ${message.role === 'user' ? 'items-end' : 'items-start'} flex flex-col`}>
                  <div
                    className={`w-full break-words rounded-2xl px-4 py-3 text-base leading-7 ${
                      message.role === 'user'
                        ? 'rounded-tr-md bg-slate-950 text-white whitespace-pre-wrap'
                        : message.error
                        ? 'rounded-tl-md border border-red-200 bg-red-50 text-red-700 whitespace-pre-wrap'
                        : 'rounded-tl-md border border-slate-200 bg-white text-slate-700 shadow-xs'
                    }`}
                  >
                    {message.role === 'assistant' && !message.error ? (
                      message.text ? (
                        <AIMarkdown content={message.text} />
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-sm text-slate-400 animate-pulse">
                          <LoaderCircle size={14} className="animate-spin text-jade-600" />
                          Đang chuẩn bị câu trả lời...
                        </span>
                      )
                    ) : (
                      message.text
                    )}
                  </div>

                  {/* Thanh công cụ Copy & Feedback dưới mỗi câu trả lời AI (Mục 6.1) */}
                  {message.role === 'assistant' && !message.error && message.text && (
                    <div className="mt-1.5 flex items-center gap-1 text-slate-400 pl-1">
                      <button
                        type="button"
                        onClick={() => handleCopy(message.text, index)}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs hover:bg-slate-200/60 hover:text-slate-700 transition"
                        title="Sao chép nội dung"
                      >
                        {copiedIndex === index ? (
                          <>
                            <Check size={13} className="text-emerald-600" />
                            <span className="text-emerald-600 font-medium">Đã chép</span>
                          </>
                        ) : (
                          <>
                            <Copy size={13} />
                            <span>Sao chép</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>

                {message.role === 'user' && (
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-200 text-slate-600">
                    <UserRound size={17} />
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Form nhập liệu cố định ở đáy */}
          <div className="shrink-0 border-t border-slate-100 bg-white p-4 sm:px-6">
            <div className="mb-3 flex flex-wrap gap-2">
              {config.suggestions.slice(0, 2).map((question) => (
                <button
                  key={question}
                  type="button"
                  disabled={sending}
                  onClick={() => send(question)}
                  className="rounded-full bg-slate-100 px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-jade-100 hover:text-jade-900 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {question}
                </button>
              ))}
            </div>

            <div className="flex items-end gap-3">
              <div className="relative flex-1 flex flex-col justify-end">
                <textarea
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.shiftKey) {
                      event.preventDefault()
                      if (!sending && input.trim()) send()
                    }
                  }}
                  placeholder={sending ? 'AI đang stream phản hồi...' : 'Nhập câu hỏi của bạn...'}
                  aria-label="Nội dung tin nhắn"
                  maxLength={2000}
                  rows={2}
                  disabled={sending}
                  className="input block min-h-14 w-full resize-none pb-6 disabled:bg-slate-50 disabled:cursor-not-allowed"
                />
                <span
                  className={`absolute bottom-2 right-3 text-[11px] font-mono select-none ${
                    input.length >= 1900 ? 'text-rose-600 font-bold' : 'text-slate-400'
                  }`}
                >
                  {input.length}/2000
                </span>
              </div>

              {sending ? (
                <button
                  type="button"
                  onClick={handleStop}
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white shadow-sm transition-colors hover:bg-rose-700 focus:outline-none focus:ring-4 focus:ring-rose-100"
                  aria-label="Dừng phản hồi"
                  title="Dừng phản hồi"
                >
                  <Square size={16} fill="currentColor" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => send()}
                  disabled={!input.trim() || input.length > 2000 || sending}
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-jade-700 hover:bg-jade-800 text-white shadow-sm transition-all focus:outline-none focus:ring-4 focus:ring-jade-100 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-jade-700"
                  aria-label="Gửi tin nhắn"
                >
                  <Send size={19} />
                </button>
              )}
            </div>

            <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
              <p>Enter để gửi · Shift + Enter để xuống dòng.</p>
              {input.length > 1800 && (
                <p className="text-amber-700 font-medium">Sắp đạt giới hạn 2000 ký tự</p>
              )}
            </div>
          </div>
        </section>

        {/* Sidebar Bên phải */}
        <aside className="space-y-5">
          {/* Lịch sử trò chuyện */}
          <div className="card p-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Clock size={18} className="text-jade-700" />
                <h3 className="text-base font-bold text-ink">Lịch sử trò chuyện</h3>
              </div>
              <button
                type="button"
                onClick={handleNewChat}
                disabled={sending}
                className="inline-flex items-center gap-1 rounded-lg bg-jade-50 hover:bg-jade-100 px-2.5 py-1 text-xs font-semibold text-jade-800 border border-jade-200 transition shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
                title="Tạo đoạn chat mới"
              >
                <Plus size={14} /> Mới
              </button>
            </div>

            <div className="mt-3 max-h-[260px] overflow-y-auto space-y-1.5 pr-1 thin-scrollbar">
              {loadingSessions ? (
                <p className="text-xs text-slate-400 py-4 text-center">Đang tải danh sách...</p>
              ) : sessions.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">Chưa có phiên trò chuyện nào.</p>
              ) : (
                sessions.map((sess) => {
                  const isActive = currentSessionId === sess.id
                  return (
                    <div
                      key={sess.id}
                      onClick={() => handleSelectSession(sess.id)}
                      className={`group flex items-center justify-between gap-2 p-2.5 rounded-xl text-xs transition border ${
                        sending ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
                      } ${
                        isActive
                          ? 'bg-jade-50 border-jade-300 text-jade-900 font-semibold shadow-xs'
                          : 'border-transparent hover:bg-slate-100 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <MessageSquare
                          size={15}
                          className={`shrink-0 ${isActive ? 'text-jade-700' : 'text-slate-400'}`}
                        />
                        <span className="truncate" title={sess.title}>
                          {sess.title || 'Đoạn hội thoại'}
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={sending}
                        onClick={(e) => handleDeleteSession(e, sess.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition shrink-0 disabled:opacity-40"
                        title="Xóa phiên trò chuyện"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )
                })
              )}
            </div>
          </div>

          {/* Gợi ý câu hỏi */}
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
                  className="rounded-xl bg-slate-900 px-4 py-3 text-left text-sm leading-6 text-slate-200 transition-colors hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {question}
                </button>
              ))}
            </div>
          </div>

          {/* Tính năng AI hỗ trợ */}
          <div className="card p-5">
            <h3 className="text-lg font-semibold text-ink">AI có thể hỗ trợ</h3>
            <div className="mt-4 space-y-3">
              {config.features.map((feature) => (
                <div key={feature} className="flex items-center gap-2.5 text-sm text-slate-600">
                  <span className="h-1.5 w-1.5 rounded-full bg-jade-600"></span>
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