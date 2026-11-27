// Keep the native modal/focus trap until exit completes in browsers without overlay.
// The data-closing path also makes interrupted closes safe without a timer-driven state machine.
export async function closeAnimatedDialog(element) {
  element.setAttribute('data-closing', '')
  const animations = element.getAnimations({ subtree: true }).filter(animation => animation.effect?.getTiming().iterations !== Infinity)
  if (animations.length) {
    await Promise.race([
      Promise.allSettled(animations.map(animation => animation.finished)),
      new Promise(resolve => setTimeout(resolve, 300)),
    ])
  }
  if (!element.hasAttribute('data-closing') || !element.isConnected) return
  element.close()
  element.removeAttribute('data-closing')
}
