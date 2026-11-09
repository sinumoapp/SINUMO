import { useRef } from 'react'
import useSurfaceMotion from '../hooks/useSurfaceMotion'
import '../styles/onboarding-motion.css'

export default function AnimatedDialog({ children, id, className = '', labelledBy, describedBy, openerRef, dialogRef, initialFocus = 'button', floating = false, onDismiss, dismissOutside = false, canDismiss }) {
  const ownRef = useRef(null), content = useRef(null)
  const element = dialogRef ?? ownRef
  const requestClose = useSurfaceMotion({ elementRef: element, contentRef: content, openerRef, initialFocus })
  const close = action => {
    if (typeof action !== 'function' && canDismiss && !canDismiss()) return
    requestClose(typeof action === 'function' ? action : onDismiss)
  }
  return <dialog ref={element} id={id} className={`${className} animated-dialog${floating ? ' animated-dialog--floating' : ''}`}
    aria-labelledby={labelledBy} aria-describedby={describedBy}
    onCancel={event => { if (event.target !== event.currentTarget) return; event.preventDefault(); close() }}
    onClick={event => {
      if (!dismissOutside || event.target !== event.currentTarget) return
      const rect = event.currentTarget.getBoundingClientRect()
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) close()
    }}>
    <div ref={content} className={floating ? 'dialog-motion-float' : 'dialog-motion-content'}>
      {typeof children === 'function' ? children({ close }) : children}
    </div>
  </dialog>
}
