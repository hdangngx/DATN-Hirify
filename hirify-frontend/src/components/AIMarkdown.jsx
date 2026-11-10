import React, { useMemo } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

/**
 * Kiểm tra tính an toàn của URL (Chống javascript:, data:, vbscript: XSS)
 */
function isSafeUrl(url) {
  if (!url || typeof url !== 'string') return false
  const trimmed = url.trim().toLowerCase()

  // Chặn tuyệt đối các giao thức thực thi mã độc
  if (
    trimmed.startsWith('javascript:') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('vbscript:') ||
    trimmed.startsWith('file:')
  ) {
    return false
  }

  // Cho phép đường dẫn tương đối nội bộ hoặc anchor
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) {
    return true
  }

  try {
    const parsed = new URL(url, 'https://hirify.vn')
    return ['http:', 'https:', 'mailto:', 'tel:'].includes(parsed.protocol)
  } catch {
    return false
  }
}

/**
 * Làm sạch văn bản Markdown thô trước khi đưa vào parser:
 * - Triệt tiêu các thẻ script, iframe, object, embed
 * - Xóa bỏ các thuộc tính event handler dạng on*=...
 */
function sanitizeMarkdownContent(raw) {
  if (!raw || typeof raw !== 'string') return ''
  return raw
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
    .replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, '')
    .replace(/<embed\b[^<]*(?:(?!<\/embed>)<[^<]*)*<\/embed>/gi, '')
    .replace(/\bon\w+\s*=\s*(?:'[^']*'|"[^"]*"|[^\s>]+)/gi, '')
}

/**
 * AIMarkdown Component (Bản nâng cấp bảo mật Mục 4.3)
 * Chuyển đổi mã Markdown do Gemini / LLM AI trả về thành giao diện đẹp mắt, dễ đọc:
 * - Lọc sạch mã độc XSS và các URL nguy hiểm
 * - Render tiêu đề (h1, h2, h3) rõ ràng, khoảng cách thoáng
 * - Render chữ in đậm (**) và in nghiêng (*) chuẩn xác
 * - Render danh sách (ul, ol, li) có thụt lề và dấu chấm bullet màu xanh
 * - Render khối mã lệnh (code block) và bảng dữ liệu (table)
 * - Tự động bổ sung rel="noopener noreferrer" cho liên kết ngoài
 */
export default function AIMarkdown({ content }) {
  if (!content) return null

  // Làm sạch văn bản nội dung trước khi render
  const cleanContent = useMemo(() => sanitizeMarkdownContent(content), [content])

  return (
    <div className="ai-markdown-content text-slate-800 leading-relaxed text-base space-y-2">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        urlTransform={(url) => (isSafeUrl(url) ? url : '')}
        components={{
          h1: ({ node, ...props }) => (
            <h1 className="text-xl font-bold text-slate-900 mt-4 mb-2 pb-1 border-b border-slate-200" {...props} />
          ),
          h2: ({ node, ...props }) => (
            <h2 className="text-lg font-bold text-slate-900 mt-3 mb-2 text-jade-800" {...props} />
          ),
          h3: ({ node, ...props }) => (
            <h3 className="text-base font-semibold text-slate-900 mt-2.5 mb-1" {...props} />
          ),
          p: ({ node, ...props }) => (
            <p className="mb-2 leading-7 last:mb-0" {...props} />
          ),
          ul: ({ node, ...props }) => (
            <ul className="list-disc pl-5 mb-3 space-y-1 marker:text-emerald-600" {...props} />
          ),
          ol: ({ node, ...props }) => (
            <ol className="list-decimal pl-5 mb-3 space-y-1 marker:text-emerald-600" {...props} />
          ),
          li: ({ node, ...props }) => (
            <li className="leading-relaxed" {...props} />
          ),
          strong: ({ node, ...props }) => (
            <strong className="font-semibold text-slate-900" {...props} />
          ),
          em: ({ node, ...props }) => (
            <em className="italic text-slate-700" {...props} />
          ),
          blockquote: ({ node, ...props }) => (
            <blockquote className="border-l-4 border-jade-600 bg-jade-50/60 pl-3.5 py-1.5 my-2.5 rounded-r-lg text-slate-700 italic" {...props} />
          ),
          code: ({ node, inline, className, children, ...props }) => {
            return inline ? (
              <code className="px-1.5 py-0.5 rounded bg-slate-100 text-emerald-800 font-mono text-[13px] font-semibold border border-slate-200" {...props}>
                {children}
              </code>
            ) : (
              <div className="my-3 overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
                <pre className="p-3.5 font-mono text-xs text-slate-100 overflow-x-auto">
                  <code {...props}>{children}</code>
                </pre>
              </div>
            )
          },
          table: ({ node, ...props }) => (
            <div className="overflow-x-auto my-3 rounded-xl border border-slate-200">
              <table className="min-w-full divide-y divide-slate-200 text-sm" {...props} />
            </div>
          ),
          th: ({ node, ...props }) => (
            <th className="bg-slate-100 px-3.5 py-2 text-left font-semibold text-slate-900" {...props} />
          ),
          td: ({ node, ...props }) => (
            <td className="px-3.5 py-2 border-t border-slate-100 text-slate-700" {...props} />
          ),
          hr: ({ node, ...props }) => (
            <hr className="my-4 border-slate-200" {...props} />
          ),
          // Bổ sung render thẻ <a> có kiểm soát an toàn và chống Reverse Tabnabbing (Mục 4.3)
          a: ({ node, href, children, ...props }) => {
            const safe = isSafeUrl(href)
            if (!safe) {
              return (
                <span
                  className="text-slate-500 underline decoration-dotted cursor-not-allowed"
                  title="Liên kết này đã bị chặn do không an toàn"
                >
                  {children}
                </span>
              )
            }
            return (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-700 hover:text-emerald-800 underline font-medium transition-colors"
                {...props}
              >
                {children}
              </a>
            )
          },
          // Bổ sung render thẻ <img> có kiểm tra nguồn an toàn (Mục 4.3)
          img: ({ node, src, alt, ...props }) => {
            if (!isSafeUrl(src)) {
              return null
            }
            return (
              <img
                src={src}
                alt={alt || 'Hình ảnh từ AI'}
                loading="lazy"
                className="rounded-xl max-w-full h-auto my-2 border border-slate-200"
                {...props}
              />
            )
          },
        }}
      >
        {cleanContent}
      </ReactMarkdown>
    </div>
  )
}