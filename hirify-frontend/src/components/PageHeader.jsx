export default function PageHeader({ eyebrow, title, description, action }) {
  return (
    <div className="workspace-page-header mb-7 flex flex-col gap-5 border-b border-[#e1e5de] pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0 max-w-4xl [overflow-wrap:anywhere]">
        {eyebrow && <p className="workspace-eyebrow workspace-ui-eyebrow">{eyebrow}</p>}
        <h1 className="text-2xl font-bold tracking-[-0.03em] text-ink sm:text-3xl">{title}</h1>
        {description && <p className="workspace-description mt-2 max-w-3xl text-sm leading-6 text-muted">{description}</p>}
      </div>
      {action && <div className="min-w-0 max-w-full shrink-0">{action}</div>}
    </div>
  )
}
