export const surfaceMotion = {
  opening: 400,
  closing: 300,
  enterOvershoot: 1.035,
  exitOvershoot: 1.02,
  fallbackScale: .94,
}

export function originTransform(source, destination) {
  if (!source || !destination || source.width <= 0 || source.height <= 0 || destination.width <= 0 || destination.height <= 0) return `translate(0px, 0px) scale(${surfaceMotion.fallbackScale})`
  const x = source.left + source.width / 2 - destination.left - destination.width / 2
  const y = source.top + source.height / 2 - destination.top - destination.height / 2
  // Escala uniforme: conserva la proporción de texto e ilustraciones.
  const scale = Math.min(1, source.width / destination.width, source.height / destination.height)
  return `translate(${x}px, ${y}px) scale(${scale})`
}

export function visibleOrigin(element) {
  if (!element?.isConnected) return null
  const rect = element.getBoundingClientRect()
  return rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.right > 0 && rect.top < window.innerHeight && rect.left < window.innerWidth ? rect : null
}
