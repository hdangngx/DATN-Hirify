export default function PageHeader({ eyebrow, title, description, action }) {
  return (
    <div className="workspace-page-header mb-9 flex flex-col gap-6 border-b border-[#e1e5de] pb-7 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0 max-w-4xl [overflow-wrap:anywhere]">
        {eyebrow && <p className="workspace-eyebrow mb-2 text-base font-semibold text-jade-700">{eyebrow}</p>}
        <h1 className="text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-4xl">{title}</h1>
        {description && <p className="workspace-description mt-3 max-w-4xl text-lg leading-8 text-muted">{description}</p>}
      </div>
      {action && <div className="min-w-0 max-w-full">{action}</div>}
    </div>
  )
}
