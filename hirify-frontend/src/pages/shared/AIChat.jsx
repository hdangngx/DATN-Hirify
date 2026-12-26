import {
  ArrowRight,
  Bot,
  BriefcaseBusiness,
  Check,
  Code2,
  Compass,
  Copy,
  FileText,
  Menu,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Send,
  Sparkles,
  Square,
  Trash2,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import AIMarkdown from '../../components/AIMarkdown'
import { useAuth } from '../../context/AuthContext'
import chatApi from '../../services/chatApi'
import './ai-chat.css'

const configs = {
  candidate: {
    eyebrow: 'Career Assistant',
    title: 'Trợ lý nghề nghiệp của bạn',
    description: 'Tư vấn CV, kỹ năng, phỏng vấn và định hướng nghề nghiệp cùng Hirify AI.',
    name: 'Hirify Career AI',
    roleLabel: 'Ứng viên',
    welcome: (name) =>
      `Chào ${name || 'bạn'}! Mình là trợ lý nghề nghiệp của Hirify. Bạn muốn được tư vấn về CV, kỹ năng, phỏng vấn hay định hướng công việc?`,
    suggestions: [
      { text: 'Hướng dẫn viết CV cho sinh viên IT', icon: FileText },
      { text: 'Cần kỹ năng gì để trở thành Java Backend Developer?', icon: Code2 },
      { text: 'Gợi ý lộ trình học Spring Boot', icon: Compass },
      { text: 'Cách chuẩn bị cho buổi phỏng vấn đầu tiên', icon: BriefcaseBusiness },
    ],
    features: ['Tư vấn CV', 'Định hướng nghề nghiệp', 'Phát triển kỹ năng', 'Chuẩn bị phỏng vấn'],
  },
  recruiter: {
    eyebrow: 'Recruitment Assistant',
    title: 'Trợ lý tuyển dụng của bạn',
    description: 'Hỗ trợ xây dựng tin tuyển dụng, phỏng vấn và quản lý quy trình tuyển dụng.',
    name: 'Hirify Recruitment AI',
    roleLabel: 'Nhà tuyển dụng',
    welcome: (name) =>
      `Chào ${name || 'bạn'}! Mình là trợ lý tuyển dụng của Hirify. Mình có thể giúp bạn viết JD, lên kế hoạch tuyển dụng hoặc chuẩn bị câu hỏi phỏng vấn.`,
    suggestions: [
      { text: 'Viết JD tuyển dụng Java Backend Developer', icon: FileText },
      { text: 'Gợi ý câu hỏi phỏng vấn lập trình viên', icon: Code2 },
      { text: 'Cách đánh giá ứng viên phù hợp', icon: Compass },
      { text: 'Viết email mời ứng viên phỏng vấn', icon: BriefcaseBusiness },
    ],
    features: ['Soạn mô tả công việc', 'Tư vấn tuyển dụng', 'Câu hỏi phỏng vấn', 'Quy trình tuyển dụng'],
  },
  admin: {
    eyebrow: 'Operations Assistant',
    title: 'Trợ lý quản trị hệ thống',
    description: 'Hỗ trợ kiểm duyệt tin tuyển dụng, rà soát doanh nghiệp, an toàn CV và vận hành Hirify.',
    name: 'Hirify Admin AI',
    roleLabel: 'Quản trị viên',
    welcome: (name) =>
      `Chào ${name || 'Quản trị viên'}! Mình là trợ lý vận hành của Hirify. Mình có thể hỗ trợ bạn tiêu chí kiểm duyệt tin rác, xác minh doanh nghiệp và tối ưu quy trình quản trị.`,
    suggestions: [
      { text: 'Tiêu chí phát hiện tin tuyển dụng lừa đảo, thu phí', icon: FileText },
      { text: 'Quy trình thẩm định và duyệt hồ sơ doanh nghiệp mới', icon: BriefcaseBusiness },
      { text: 'Cách xử lý CV nghi vấn chứa mã độc hoặc script', icon: Code2 },
      { text: 'Gợi ý thông báo bảo trì hệ thống gửi người dùng', icon: Compass },
    ],
    features: ['Kiểm duyệt nội dung', 'Xác minh doanh nghiệp', 'An toàn hệ thống', 'Soạn thông báo'],
  },
}

function AiIdentityEmblem({ size = 64 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 72 72"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="36" cy="36" r="34" fill="#18251d" />
      <g className="ai-chat-aura-ring">
        <circle cx="36" cy="36" r="31" stroke="#4b7f54" strokeWidth="1" opacity="0.45" />
      </g>
      <g className="ai-chat-orbit-slow">
        <circle
          cx="36"
          cy="36"
          r="25"
          stroke="#6ab878"
          strokeWidth="1.2"
          strokeDasharray="7 6"
          opacity="0.7"
        />
        <circle cx="36" cy="11" r="2.8" fill="#9de0aa" />
      </g>
      <g className="ai-chat-orbit-rev">
        <circle
          cx="36"
          cy="36"
          r="17.5"
          stroke="#9de0aa"
          strokeWidth="1"
          strokeDasharray="3 5"
          opacity="0.48"
        />
      </g>
      <g className="ai-chat-core-beat">
        <rect x="26" y="26" width="20" height="20" rx="6.5" fill="#3f6d47" />
        <path
          d="M36 29.5L37.6 34.4L42.5 36L37.6 37.6L36 42.5L34.4 37.6L29.5 36L34.4 34.4L36 29.5Z"
          fill="#f4f8f3"
        />
      </g>
    </svg>
  )
}

export default function AIChat() {
  const { user } = useAuth()
  const role =
    user?.role === 'admin'
      ? 'admin'
      : user?.role === 'recruiter'
      ? 'recruiter'
      : 'candidate'
  const config = configs[role]

  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [sessions, setSessions] = useState([])
  const [currentSessionId, setCurrentSessionId] = useState(null)
  const [loadingSessions, setLoadingSessions] = useState(true)
  const [sessionError, setSessionError] = useState('')
  const [sessionSearch, setSessionSearch] = useState('')
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)
  const [desktopSidebarCollapsed, setDesktopSidebarCollapsed] = useState(false)
  const [copiedIndex, setCopiedIndex] = useState(null)

  const scrollRef = useRef(null)
  const composerRef = useRef(null)
  const abortControllerRef = useRef(null)
  const isSendingRef = useRef(false)

  const composerId = useId()
  const sessionSearchId = useId()

  // Sync visualViewport height on iPhone Safari when soft keyboard opens/closes
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const updateViewportHeight = () => {
      document.documentElement.style.setProperty('--ai-chat-vvh', `${vv.height}px`)
    }
    updateViewportHeight()
    vv.addEventListener('resize', updateViewportHeight)
    vv.addEventListener('scroll', updateViewportHeight)
    return () => {
      vv.removeEventListener('resize', updateViewportHeight)
      vv.removeEventListener('scroll', updateViewportHeight)
      document.documentElement.style.removeProperty('--ai-chat-vvh')
    }
  }, [])

  // Auto-resize composer textarea cleanly
  useEffect(() => {
    const el = composerRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`
  }, [input])

  // Auto-scroll stream on new messages (keep top visible on welcome screen)
  useEffect(() => {
    const element = scrollRef.current
    if (!element) return
    const hasUserMessage = messages.some((m) => m.role === 'user')
    element.scrollTop = hasUserMessage ? element.scrollHeight : 0
  }, [messages, sending])

  // Close mobile drawer on Escape
  useEffect(() => {
    if (!mobileDrawerOpen) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileDrawerOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [mobileDrawerOpen])

  const formatBackendMessages = useCallback((rawMessages) => {
    if (!Array.isArray(rawMessages) || rawMessages.length === 0) return []
    return rawMessages.map((m) => ({
      id: m.id ? Number(m.id) : null,
      role: m.sender === 'USER' ? 'user' : 'assistant',
      text: m.content,
      feedback: m.feedback || null,
    }))
  }, [])

  const loadSessions = useCallback(
    async (autoSelectLatest = false, silent = false) => {
      try {
        if (!silent) {
          setLoadingSessions(true)
        }
        setSessionError('')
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
        setSessionError('Không thể tải lịch sử trò chuyện.')
        if (autoSelectLatest) {
          setMessages([{ role: 'assistant', text: config.welcome(user?.name) }])
        }
      } finally {
        if (!silent) {
          setLoadingSessions(false)
        }
      }
    },
    [config, formatBackendMessages, user?.name]
  )

  useEffect(() => {
    loadSessions(true)
  }, [loadSessions])

  const handleSelectSession = async (sessionId) => {
    if (isSendingRef.current || sending || currentSessionId === sessionId) {
      setMobileDrawerOpen(false)
      return
    }
    try {
      setCurrentSessionId(sessionId)
      setMobileDrawerOpen(false)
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
    setMobileDrawerOpen(false)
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
            loadSessions(false, true)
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
          isSendingRef.current = false
          setSending(false)
          loadSessions(false, true)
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

  const handleFormSubmit = (event) => {
    event.preventDefault()
    if (!sending && input.trim() && input.length <= 2000) {
      send()
    }
  }

  // IME-safe Enter-to-submit
  const handleComposerKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      if (event.nativeEvent?.isComposing || event.keyCode === 229) {
        return
      }
      if (!sending && input.trim() && input.length <= 2000) {
        send()
      }
    }
  }

  const filteredSessions = useMemo(() => {
    const q = sessionSearch.trim().toLowerCase()
    if (!q) return sessions
    return sessions.filter((s) => (s.title || 'Đoạn hội thoại').toLowerCase().includes(q))
  }, [sessions, sessionSearch])

  const activeSession = sessions.find((s) => s.id === currentSessionId)
  const hasConversation = messages.some((m) => m.role === 'user')

  return (
    <div className={`ai-chat ${desktopSidebarCollapsed ? 'is-sidebar-collapsed' : ''}`}>
      {/* Mobile Drawer Backdrop */}
      <div
        className={`ai-chat-sidebar-backdrop ${mobileDrawerOpen ? 'is-open' : ''}`}
        onClick={() => setMobileDrawerOpen(false)}
        aria-hidden="true"
      />

      {/* ══════════════ LEFT CONVERSATION SIDEBAR ══════════════ */}
      <aside
        className={`ai-chat-sidebar ${mobileDrawerOpen ? 'is-open' : ''}`}
        aria-label="Lịch sử trò chuyện"
      >
        <div className="ai-chat-sidebar-head">
          <div className="ai-chat-brand-row">
            <div className="ai-chat-brand-id">
              <AiIdentityEmblem size={36} />
              <div>
                <h2 className="ai-chat-brand-title">{config.name}</h2>
                <span className="ai-chat-role-chip">{config.roleLabel}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(false)}
              className="ai-chat-sidebar-close"
              aria-label="Đóng lịch sử trò chuyện"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleNewChat}
            disabled={sending}
            className="ai-chat-new-btn"
          >
            <Plus size={16} aria-hidden="true" />
            Cuộc trò chuyện mới
          </button>

          <search className="ai-chat-sidebar-search">
            <label htmlFor={sessionSearchId} className="sr-only">
              Tìm kiếm cuộc trò chuyện
            </label>
            <Search size={14} className="ai-chat-sidebar-search-icon" aria-hidden="true" />
            <input
              id={sessionSearchId}
              type="search"
              value={sessionSearch}
              onChange={(e) => setSessionSearch(e.target.value)}
              placeholder="Tìm lịch sử..."
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              className="ai-chat-sidebar-search-input"
            />
          </search>
        </div>

        <div className="ai-chat-sessions-scroll thin-scrollbar">
          <div className="ai-chat-sessions-label">Lịch sử ({filteredSessions.length})</div>

          {loadingSessions ? (
            <div style={{ padding: '6px 8px', display: 'grid', gap: 8 }}>
              {[...Array(5)].map((_, i) => (
                <div
                  key={i}
                  className="ai-chat-skel-pulse"
                  style={{
                    height: 36,
                    borderRadius: 9,
                    background: 'rgba(255,255,255,0.08)',
                  }}
                />
              ))}
            </div>
          ) : sessionError ? (
            <p style={{ fontSize: '0.75rem', color: '#f3b2ad', padding: '12px 10px', margin: 0 }}>
              {sessionError}
            </p>
          ) : filteredSessions.length === 0 ? (
            <p style={{ fontSize: '0.75rem', color: '#8ca891', padding: '14px 10px', margin: 0 }}>
              {sessions.length === 0
                ? 'Chưa có phiên trò chuyện nào.'
                : 'Không tìm thấy phiên phù hợp.'}
            </p>
          ) : (
            filteredSessions.map((sess) => {
              const isActive = currentSessionId === sess.id
              return (
                <div
                  key={sess.id}
                  className={`ai-chat-session-row ${isActive ? 'is-active' : ''}`}
                >
                  <button
                    type="button"
                    disabled={sending}
                    onClick={() => handleSelectSession(sess.id)}
                    className="ai-chat-session-btn"
                    title={sess.title || 'Đoạn hội thoại'}
                  >
                    <MessageSquare
                      size={14}
                      aria-hidden="true"
                      style={{ flexShrink: 0, opacity: 0.8 }}
                    />
                    <span className="ai-chat-session-title">
                      {sess.title || 'Đoạn hội thoại'}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={sending}
                    onClick={(e) => handleDeleteSession(e, sess.id)}
                    className="ai-chat-session-del"
                    aria-label={`Xóa ${sess.title || 'phiên trò chuyện'}`}
                    title="Xóa phiên trò chuyện"
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </div>
              )
            })
          )}
        </div>

        <div className="ai-chat-sidebar-foot">
          <div className="ai-chat-features-list" aria-label="Khả năng hỗ trợ">
            {config.features.map((feature) => (
              <span key={feature} className="ai-chat-feature-pill">
                {feature}
              </span>
            ))}
          </div>
        </div>
      </aside>

      {/* ══════════════ MAIN CHAT STAGE ══════════════ */}
      <section className="ai-chat-stage" aria-label="Không gian hội thoại AI">
        <header className="ai-chat-topbar">
          <div className="ai-chat-topbar-left">
            <button
              type="button"
              onClick={() => setDesktopSidebarCollapsed((v) => !v)}
              className="ai-chat-icon-trigger ai-chat-desktop-toggle-btn"
              aria-label={desktopSidebarCollapsed ? 'Mở thanh lịch sử' : 'Thu gọn thanh lịch sử'}
              title={desktopSidebarCollapsed ? 'Mở lịch sử' : 'Thu gọn lịch sử'}
            >
              {desktopSidebarCollapsed ? (
                <PanelLeftOpen size={17} aria-hidden="true" />
              ) : (
                <PanelLeftClose size={17} aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="ai-chat-icon-trigger ai-chat-mobile-drawer-btn"
              aria-label="Mở lịch sử trò chuyện"
            >
              <Menu size={18} aria-hidden="true" />
            </button>

            <div style={{ minWidth: 0 }}>
              <h1 className="ai-chat-topbar-title">
                {activeSession?.title || config.title}
              </h1>
              <div className="ai-chat-topbar-status">
                <span className={`ai-chat-status-dot ${sending ? 'is-busy' : ''}`} aria-hidden="true" />
                <span>{sending ? 'Gemini đang phản hồi...' : 'Gemini Stream'}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleNewChat}
            disabled={sending}
            className="ai-chat-topbar-new"
          >
            <Plus size={16} aria-hidden="true" />
            <span>Mới</span>
          </button>
        </header>

        {/* Scrollable Conversation Area */}
        <div
          ref={scrollRef}
          className="ai-chat-stream thin-scrollbar"
          aria-live="polite"
        >
          {!hasConversation ? (
            <div className="ai-chat-welcome-canvas ai-chat-msg-enter">
              <AiIdentityEmblem size={68} />
              <div className="ai-chat-welcome-badge">
                <Sparkles size={13} aria-hidden="true" />
                <span>{config.name} · {config.roleLabel}</span>
              </div>
              <h2 className="ai-chat-welcome-heading">{config.title}</h2>
              <p className="ai-chat-welcome-copy">
                {messages[0]?.text || config.welcome(user?.name)}
              </p>

              <div className="ai-chat-prompts-grid" role="group" aria-label="Gợi ý câu hỏi">
                {config.suggestions.map((item, idx) => {
                  const Icon = item.icon
                  return (
                    <button
                      key={item.text}
                      type="button"
                      disabled={sending}
                      onClick={() => send(item.text)}
                      className={`ai-chat-prompt-card ai-chat-welcome-stagger ai-chat-welcome-stagger-${idx + 1}`}
                    >
                      <span className="ai-chat-prompt-lead">
                        <span className="ai-chat-prompt-icon" aria-hidden="true">
                          <Icon size={15} />
                        </span>
                        <span>{item.text}</span>
                      </span>
                      <span className="ai-chat-prompt-arrow" aria-hidden="true">
                        <ArrowRight size={14} />
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          ) : (
            <div className="ai-chat-stream-inner">
              {messages.map((message, index) => (
                <div
                  key={message.id ?? `msg-${index}`}
                  className={`ai-chat-msg-row ai-chat-msg-enter ${message.role === 'user' ? 'is-user' : ''}`}
                >
                  {message.role === 'assistant' && (
                    <div className="ai-chat-msg-avatar" aria-hidden="true">
                      <Bot size={16} />
                    </div>
                  )}

                  <div className="ai-chat-msg-col">
                    <div
                      className={`ai-chat-bubble ${
                        message.role === 'user'
                          ? 'is-user'
                          : message.error
                          ? 'is-error'
                          : 'is-ai'
                      }`}
                    >
                      {message.role === 'assistant' && !message.error ? (
                        message.text ? (
                          <AIMarkdown content={message.text} />
                        ) : (
                          <div
                            className="ai-chat-typing"
                            role="status"
                            aria-label="AI đang soạn câu trả lời"
                          >
                            <span className="ai-chat-typing-dots" aria-hidden="true">
                              <span className="ai-chat-typing-dot" />
                              <span className="ai-chat-typing-dot" />
                              <span className="ai-chat-typing-dot" />
                            </span>
                            <span>Đang chuẩn bị câu trả lời...</span>
                          </div>
                        )
                      ) : (
                        message.text
                      )}
                    </div>

                    {message.role === 'assistant' && !message.error && message.text && (
                      <div className="ai-chat-msg-tools">
                        <button
                          type="button"
                          onClick={() => handleCopy(message.text, index)}
                          className={`ai-chat-copy-btn ${copiedIndex === index ? 'is-copied' : ''}`}
                          title="Sao chép nội dung"
                        >
                          {copiedIndex === index ? (
                            <>
                              <Check size={13} aria-hidden="true" />
                              <span>Đã chép</span>
                            </>
                          ) : (
                            <>
                              <Copy size={13} aria-hidden="true" />
                              <span>Sao chép</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Modern Floating Message Composer */}
        <div className="ai-chat-composer-dock">
          <div className="ai-chat-composer-shell">
            <form onSubmit={handleFormSubmit} className="ai-chat-composer-card">
              <div className="ai-chat-composer-input-row">
                <label htmlFor={composerId} className="sr-only">
                  Nội dung tin nhắn gửi tới {config.name}
                </label>
                <textarea
                  id={composerId}
                  ref={composerRef}
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={handleComposerKeyDown}
                  placeholder={sending ? 'AI đang stream phản hồi...' : 'Nhắn cho Hirify AI...'}
                  maxLength={2000}
                  rows={1}
                  disabled={sending}
                  className="ai-chat-textarea"
                />

                {sending ? (
                  <button
                    type="button"
                    onClick={handleStop}
                    className="ai-chat-stop-btn"
                    aria-label="Dừng phản hồi"
                    title="Dừng phản hồi"
                  >
                    <Square size={15} fill="currentColor" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!input.trim() || input.length > 2000 || sending}
                    className="ai-chat-send-btn"
                    aria-label="Gửi tin nhắn"
                    title="Gửi tin nhắn"
                  >
                    <Send size={17} aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className={`ai-chat-composer-footer ${input.length === 0 ? 'is-minimal' : ''}`}>
                <span className="ai-chat-kbd-hint">Enter để gửi · Shift + Enter để xuống dòng</span>
                {input.length > 0 && (
                  <span
                    className="ai-chat-char-count"
                    style={{
                      color: input.length >= 1900 ? '#b4332a' : undefined,
                      fontWeight: input.length >= 1900 ? 700 : undefined,
                    }}
                  >
                    {input.length}/2000
                  </span>
                )}
              </div>
            </form>
          </div>
        </div>
      </section>
    </div>
  )
}
