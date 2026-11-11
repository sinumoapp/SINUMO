const clamp = (value, min, max) => Math.max(min, Math.min(max, value))

export function tourTarget(id, root = document) {
  if (!root) return null
  if (Array.isArray(id)) return id.map(key => tourTarget(key, root)).find(visibleTourTarget) ?? null
  return root.querySelector(`[data-tour-id="${CSS.escape(id)}"]`)
}

export function visibleTourTarget(element) {
  if (!element?.isConnected || element.closest('[hidden]')) return false
  const box = element.getBoundingClientRect(), style = getComputedStyle(element)
  return box.width > 0 && box.height > 0 && style.visibility !== 'hidden' && style.display !== 'none'
}

// Work in CSS viewport coordinates. The entire card (including NUMO) is measured.
export function placeTourCard(target, size, bounds, preferred = 'top', gap = 16) {
  const spaces = {
    top: { left: bounds.left, top: bounds.top, right: bounds.right, bottom: Math.min(bounds.bottom, target.top - gap) },
    bottom: { left: bounds.left, top: Math.max(bounds.top, target.bottom + gap), right: bounds.right, bottom: bounds.bottom },
    left: { left: bounds.left, top: bounds.top, right: Math.min(bounds.right, target.left - gap), bottom: bounds.bottom },
    right: { left: Math.max(bounds.left, target.right + gap), top: bounds.top, right: bounds.right, bottom: bounds.bottom },
  }
  const order = [...new Set([preferred, 'top', 'bottom', 'right', 'left'])].filter(side => spaces[side])
  const fits = side => spaces[side].right - spaces[side].left >= size.width && spaces[side].bottom - spaces[side].top >= size.height
  const side = order.find(fits) ?? order.filter(key => spaces[key].right - spaces[key].left >= size.width).sort((a,b) => (spaces[b].bottom-spaces[b].top)-(spaces[a].bottom-spaces[a].top))[0]
  if (!side || spaces[side].bottom-spaces[side].top < 130) return null
  const free = spaces[side], height = Math.min(size.height, free.bottom-free.top)
  const width = Math.min(size.width, free.right-free.left)
  const left = clamp(target.left+(target.width-width)/2,free.left,free.right-width)
  const top = side === 'top' ? free.bottom-height : side === 'bottom' ? free.top : clamp(target.top+(target.height-height)/2,free.top,free.bottom-height)
  return { left, top, width, maxHeight: free.bottom-free.top, side }
}
