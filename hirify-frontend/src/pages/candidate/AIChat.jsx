import { Bot, Send, Sparkles, UserRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import PageHeader from '../../components/PageHeader'
import candidateApi from '../../services/candidateApi'
import publicJobService from '../../services/publicJobService'
import { buildRecommendations, getProfileCompletion } from '../../utils/candidateData'

const suggestions = [
  'CV của tôi còn thiếu gì?',
  'Gợi ý việc phù hợp nhất',
  'Tôi nên bổ sung kỹ năng gì?',
  'Tóm tắt hồ sơ của tôi',
]

export default function AIChat() {
  const [profile, setProfile] = useState(null)
  const [recommendations, setRecommendations] = useState([])
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => { loadContext() }, [])

  async function loadContext() {
    try {
      setLoading(true)
      const [profileData, jobPage] = await Promise.all([
        candidateApi.getProfile(),
        publicJobService.getJobs({ page: 0, size: 100 }),
      ])
      setProfile(profileData)
      setRecommendations(
        buildRecommendations(profileData, jobPage?.content || []).slice(0, 10),
      )
      setMessages([
        {
          role: 'assistant',
          text: `Chào ${profileData?.fullName || 'bạn'}. Mình đang dùng hồ sơ và danh sách việc làm thật trong Hirify để hỗ trợ bạn. Phiên bản này chưa gọi LLM bên ngoài nên chỉ trả lời các câu hỏi dựa trên dữ liệu hiện có.`,
        },
      ])
    } catch {
      setMessages([
        {
          role: 'assistant',
          text: 'Không thể tải dữ liệu hồ sơ hoặc việc làm lúc này. Hãy kiểm tra backend rồi thử lại.',
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  function send(text = input) {
    const question = text.trim()
    if (!question || loading) return

    const answer = answerFromRealData(question, profile, recommendations)

    setMessages((prev) => [
      ...prev,
      { role: 'user', text: question },
      { role: 'assistant', text: answer },
    ])
    setInput('')
  }

  return (
    <div>
      <PageHeader
        eyebrow="Career Assistant"
        title="Trợ lý nghề nghiệp của bạn"
        description="Phản hồi hiện tại được tạo từ hồ sơ và dữ liệu tuyển dụng thật; không dùng hồ sơ demo."
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_300px]">
        <section className="card flex min-h-[650px] flex-col overflow-hidden">
          <div className="flex items-center gap-3 border-b border-slate-100 p-4">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-jade-400 text-white"><Bot size={19} /></div>
            <div>
              <p className="text-base font-semibold">Hirify Career Assistant</p>
              <p className="text-sm text-emerald-600">● Dùng dữ liệu tài khoản hiện tại</p>
            </div>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50/60 p-4 sm:p-6">
            {messages.map((msg, i) => (
              <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : ''}`}>
                {msg.role === 'assistant' && <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-jade-400 text-white"><Bot size={15} /></div>}
                <div className={`max-w-[80%] whitespace-pre-line rounded-xl px-4 py-3 text-base leading-6 ${msg.role === 'user' ? 'bg-slate-950 text-white' : 'border border-slate-200 bg-white text-slate-600'}`}>
                  {msg.text}
                </div>
                {msg.role === 'user' && <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-200 text-slate-600"><UserRound size={15} /></div>}
              </div>
            ))}
          </div>

          <div className="border-t border-slate-100 bg-white p-4">
            <div className="mb-3 flex flex-wrap gap-2">
              {suggestions.slice(0, 2).map((x) => (
                <button key={x} onClick={() => send(x)} className="rounded-full bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-600 hover:bg-jade-100 hover:text-jade-900">{x}</button>
              ))}
            </div>
            <div className="flex gap-2">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    send()
                  }
                }}
                className="input min-h-12 resize-none"
                placeholder="Nhập câu hỏi của bạn..."
              />
              <button onClick={() => send()} className="btn-primary px-4" disabled={loading}><Send size={18} /></button>
            </div>
            <p className="mt-2 text-sm text-slate-400">Chưa kết nối LLM/OpenAI ở branch này; không tạo câu trả lời AI giả.</p>
          </div>
        </section>

        <aside className="space-y-5">
          <div className="rounded-xl bg-slate-950 p-5 text-white">
            <Sparkles className="text-jade-400" />
            <h3 className="mt-4 font-semibold">Gợi ý câu hỏi</h3>
            <div className="mt-4 grid gap-2">
              {suggestions.map((x) => (
                <button key={x} onClick={() => send(x)} className="rounded-xl bg-slate-900 px-3 py-3 text-left text-sm leading-5 text-slate-300 hover:bg-slate-800">{x}</button>
              ))}
            </div>
          </div>

          <div className="card p-5">
            <h3 className="text-lg font-semibold">Ngữ cảnh đang dùng</h3>
            <ul className="mt-4 space-y-2 text-base text-slate-500">
              <li>✓ Hồ sơ ứng viên thật</li>
              <li>✓ Kỹ năng đã lưu</li>
              <li>✓ Việc làm PUBLISHED</li>
              <li>✓ Điểm matching hiện tại</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  )
}

function answerFromRealData(question, profile, recommendations) {
  if (!profile) return 'Chưa tải được hồ sơ ứng viên.'

  const q = question.toLowerCase()
  const skills = (profile.skills || []).map((skill) => skill.name).filter(Boolean)
  const completion = getProfileCompletion(profile)

  if (q.includes('thiếu') || q.includes('cv')) {
    const missing = [
      !profile.headline && 'tiêu đề nghề nghiệp',
      !profile.summary && 'giới thiệu bản thân',
      profile.experienceYears == null && 'số năm kinh nghiệm',
      !profile.location && 'địa điểm',
      skills.length === 0 && 'kỹ năng',
      !profile.portfolioUrl && 'portfolio',
    ].filter(Boolean)

    return missing.length
      ? `Hồ sơ hiện hoàn thiện khoảng ${completion}%. Bạn nên bổ sung: ${missing.join(', ')}.`
      : `Các trường hồ sơ chính đã khá đầy đủ, mức hoàn thiện hiện tại là ${completion}%.`
  }

  if (q.includes('gợi ý') || q.includes('phù hợp') || q.includes('việc')) {
    const top = recommendations.slice(0, 3)
    if (top.length === 0) return 'Hiện chưa có tin tuyển dụng PUBLISHED để so khớp.'
    return top
      .map((job, index) => `${index + 1}. ${job.title} - ${job.company?.name || 'Chưa có tên công ty'}: ${job.matchScore}%`)
      .join('\n')
  }

  if (q.includes('kỹ năng')) {
    const top = recommendations[0]
    const required = (top?.skills || []).map((skill) => skill.name).filter(Boolean)
    const owned = new Set(skills.map((skill) => skill.toLowerCase()))
    const missing = required.filter((skill) => !owned.has(skill.toLowerCase()))
    if (!top) return 'Chưa có việc làm để đối chiếu kỹ năng.'
    return missing.length
      ? `Với vị trí phù hợp nhất hiện tại là "${top.title}", bạn có thể cân nhắc bổ sung: ${missing.join(', ')}.`
      : `Các kỹ năng được gắn với vị trí phù hợp nhất "${top.title}" hiện đã có trong hồ sơ của bạn.`
  }

  if (q.includes('tóm tắt') || q.includes('hồ sơ')) {
    return `${profile.fullName || 'Ứng viên'} - ${profile.headline || 'chưa cập nhật tiêu đề nghề nghiệp'}. Kinh nghiệm: ${profile.experienceYears ?? 'chưa cập nhật'} năm. Địa điểm: ${profile.location || 'chưa cập nhật'}. Kỹ năng: ${skills.length ? skills.join(', ') : 'chưa cập nhật'}.`
  }

  return 'Mình hiện chỉ trả lời từ dữ liệu hồ sơ và việc làm thật. Bạn có thể hỏi về phần hồ sơ còn thiếu, việc phù hợp nhất, kỹ năng nên bổ sung hoặc yêu cầu tóm tắt hồ sơ.'
}
