export function getBrandLogoAsset({ variant = 'full', tone = 'default' } = {}) {
  const isIcon = variant === 'icon'
  const isInverse = tone === 'inverse'

  if (isIcon) {
    return {
      src: isInverse ? '/branding/hirify-mark-light.png' : '/branding/hirify-mark.png',
      width: 256,
      height: 256,
      variant: 'icon',
      tone: isInverse ? 'inverse' : 'default',
    }
  }

  return {
    src: isInverse ? '/branding/hirify-logo-light.png' : '/branding/hirify-logo.png',
    width: 700,
    height: 203,
    variant: 'full',
    tone: isInverse ? 'inverse' : 'default',
  }
}
