import {motion} from 'framer-motion'
import {Store, Home, Bike, Check} from 'lucide-react'
import {stepsOf, stageLabel} from '../../lib/domain'

const eventDate = ts => {
  const date = new Date(ts)
  return Number.isNaN(date.getTime()) ? null : date
}

export default function OrderTracker({o}) {
  const history = Array.isArray(o.statusHistory) ? o.statusHistory : []
  const flow = stepsOf(o)
  const stages = o.status === 'cancelled'
    ? [...new Set([...history.map(event => event.status), 'cancelled'])]
    : flow
  const current = stages.indexOf(o.status)
  const currentFlowIndex = flow.indexOf(o.status)
  const visibleHistory = o.status === 'cancelled'
    ? history
    : history.filter(event => flow.indexOf(event.status) >= 0 && flow.indexOf(event.status) <= currentFlowIndex)
  const times = new Map()
  visibleHistory.forEach(event => {if (!times.has(event.status)) times.set(event.status, event.ts)})
  const mv = o.status === 'out for delivery', p = mv ? o.prog || 0 : o.status === 'completed' ? 100 : 0, dv = o.mode === 'delivery' && o.status !== 'cancelled'
  return <>
    <ol className="order-track" aria-label="Order tracking progress">
      {stages.map((status, index) => {
        const done = current >= 0 && index < current, active = index === current
        const date = times.has(status) ? eventDate(times.get(status)) : null
        return <li key={`${status}-${index}`} className={`${done ? 'passed' : ''} ${active ? 'current' : ''} ${status === 'cancelled' ? 'cancelled' : ''}`}>
          <span className="order-track-node">{done ? <Check size={13}/> : index + 1}</span>
          <span className="order-track-label">{stageLabel(status, o)}</span>
          {date && <time dateTime={date.toISOString()}>{date.toLocaleString()}</time>}
        </li>
      })}
    </ol>
    {dv && <div className="route"><Store size={20}/><div className="line"><motion.div className="fill" animate={{width: p + '%'}}/>{mv && <motion.span className="rider" animate={{left: p + '%'}} transition={{ease: 'linear', duration: 2.5}}><Bike size={18}/></motion.span>}</div><Home size={20}/></div>}
    {dv && <small className="mut order-delivery-details">Deliver to {o.addr}{o.rider && ` · Rider ${o.rider.n} (${o.rider.ph})`}{mv && ` · ETA ~${Math.ceil((100 - p) / 10 * 2.5)} min (simulated)`}</small>}
  </>
}
