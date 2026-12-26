import { Link } from 'react-router'
import { getBrandLogoAsset } from '../utils/brandLogo.js'

export { getBrandLogoAsset }

export default function BrandLogo({
  variant = 'full',
  tone = 'default',
  size = 'md',
  to = '/',
  loading = 'eager',
  ariaLabel = 'Hirify - Trang chủ',
  alt,
  className = '',
  title,
}) {
  const asset = getBrandLogoAsset({ variant, tone })
  const isLink = Boolean(to)
  const resolvedAlt = alt !== undefined ? alt : isLink ? '' : 'Hirify'
  const resolvedSize = size === 'sm' || size === 'lg' ? size : 'md'

  const img = (
    <img
      src={asset.src}
      alt={resolvedAlt}
      width={asset.width}
      height={asset.height}
      loading={loading === 'lazy' ? 'lazy' : undefined}
      decoding="async"
      className={`brand-logo-img brand-logo-img--${asset.variant} brand-logo-img--${resolvedSize}`}
    />
  )

  if (!isLink) {
    return (
      <span className={`brand-logo ${className}`.trim()} title={title}>
        {img}
      </span>
    )
  }

  return (
    <Link
      viewTransition
      to={to}
      className={`brand-logo ${className}`.trim()}
      aria-label={ariaLabel}
      title={title}
    >
      {img}
    </Link>
  )
}
