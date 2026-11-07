export default function HomeWidgetEntry({ order, children }) {
  return <div className="home-widget-entry" style={{'--widget-order':order}}>{children}</div>
}
