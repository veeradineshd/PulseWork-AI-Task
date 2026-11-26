import { AlertTriangle, CheckCircle2, X } from 'lucide-react'
import { useState } from 'react'

const bannerStates = {
  operational: { label: 'All systems operational', className: 'system-operational', icon: CheckCircle2 },
  degraded: { label: 'Service disruption', className: 'system-degraded', icon: AlertTriangle },
  maintenance: { label: 'Scheduled maintenance', className: 'system-maintenance', icon: AlertTriangle },
}

function SystemBanner({ status, message }) {
  const [isDismissed, setIsDismissed] = useState(false)
  const systemState = bannerStates[status] || bannerStates.operational
  const StatusIcon = systemState.icon

  if (isDismissed) return null

  return (
    <div className={`system-banner ${systemState.className}`} role="status">
      <StatusIcon size={17} />
      <span className="system-banner-title">{systemState.label}</span>
      <span className="system-banner-message">{message}</span>
      <button className="system-banner-close" aria-label="Dismiss system message" onClick={() => setIsDismissed(true)}>
        <X size={16} />
      </button>
    </div>
  )
}

export default SystemBanner
