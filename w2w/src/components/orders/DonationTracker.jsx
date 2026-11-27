import {motion} from 'framer-motion'
import {Check, Store, Building2, Truck} from 'lucide-react'
import {DON_FLOW, donStage, donLabel} from '../../lib/domain'

export default function DonationTracker({x}) {
  const stage = donStage(x)
  const flow = x.collectionMode === 'pickup' ? ['offered', 'accepted', 'scheduled', 'collected'] : DON_FLOW
  const cur = flow.indexOf(stage), moving = x.collectionMode === 'delivery' && stage === 'dispatched' && x.status === 'scheduled'
  const showRoute = x.collectionMode === 'delivery' && ['packed', 'dispatched', 'collected'].includes(stage)
  const p = stage === 'collected' ? 100 : stage === 'dispatched' ? x.prog || 0 : 0
  return <>
    <ol className="order-track" aria-label="Donation tracking progress">
      {flow.map((status, index) => {
        const passed = index < cur, current = index === cur
        return <li key={status} className={`${passed ? 'passed' : ''} ${current ? 'current' : ''}`}>
          <span className="order-track-node">{passed || current && index === flow.length - 1 ? <Check size={13}/> : index + 1}</span>
          <span className="order-track-label">{donLabel(status)}</span>
        </li>
      })}
    </ol>
    {showRoute && <div className="route"><Store size={20}/><div className="line"><motion.div className="fill" animate={{width: p + '%'}}/>{moving && p < 100 && <motion.span className="rider" animate={{left: p + '%'}} transition={{ease: 'linear', duration: 2.5}}><Truck size={18}/></motion.span>}</div><Building2 size={20}/></div>}
    {moving && <small className="mut">{p < 100 ? `${x.biz} dispatched this donation · ETA ~${Math.ceil((100 - p) / 10 * 2.5)} min (simulated)` : 'Arrived. The organization verifies the handover code to collect.'}</small>}
    {stage === 'packed' && <small className="mut">Packed by {x.biz}. Waiting to be dispatched.</small>}
    {stage === 'scheduled' && x.collectionMode === 'pickup' && <small className="mut">The organization will collect this donation during the scheduled slot.</small>}
  </>
}
