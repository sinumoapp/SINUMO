export default function Button({ children, variant = 'primary', onClick, type = 'button', disabled = false }) {
  return <button type={type} disabled={disabled} className={`button button--${variant}`} onClick={onClick}>{children}</button>
}
