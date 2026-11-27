import {useState} from 'react'
import {AnimatePresence} from 'framer-motion'
import toast from 'react-hot-toast'
import {Truck, ArrowRight, ScanLine, Star} from 'lucide-react'
import {useStore, useMe} from '../../store/useStore'
import {mineIds, NEXT, ORDER_FILTERS} from '../../lib/domain'
import Page from '../../components/ui/Page'
import Button from '../../components/ui/Button'
import NumInput from '../../components/ui/NumInput'
import Stars from '../../components/ui/Stars'
import {Card, Pill, Empty} from '../../components/ui/Card'
import OrderTracker from '../../components/orders/OrderTracker'
import CompletedPanel from '../../components/orders/CompletedPanel'
import ProfileLink from '../profile/ProfileLink'
import ListingImage from '../../components/listings/ListingImage'

export default function Orders() {
  const me = useMe(), {db, step, verify} = useStore(), [fl, setFl] = useState('all'), [c, setC] = useState({}), [busy, setBusy] = useState({}), ids = mineIds(db, me.id)
  const os = db.orders.filter(o => ids.includes(o.lid) && (fl === 'all' || o.status === fl)).reverse()
  const run = async (id, action, success) => {
    setBusy(state => ({...state, [id]: true}))
    try {
      const error = await action()
      if (error) toast.error(error)
      else toast.success(success)
    } catch (error) {
      toast.error(error.message)
    } finally {
      setBusy(state => ({...state, [id]: false}))
    }
  }
  return <Page title="Orders"><div className="row" style={{marginBottom: 12}}>{ORDER_FILTERS.map(x => <Button key={x} variant={fl === x ? 'primary' : 'ghost'} onClick={() => setFl(x)}>{x}</Button>)}</div>
    {!os.length && <Empty text="No orders here yet. Orders from customers will appear as they come in."/>}
    <AnimatePresence>{os.map(o => {
      const l = db.listings.find(x => x.id === o.lid), dv = o.mode === 'delivery', rv = db.reviews.find(r => r.kind === 'order' && r.refId === o.id)
      return <Card key={o.id}><div className="row"><ListingImage listing={l} className="listing-mini-image"/><b>#{o.id}</b><span>{o.q} × {l.name}</span><span>NPR {o.total + o.fee}</span><Pill>{o.pay}</Pill>{dv && <Pill><Truck size={12}/> delivery</Pill>}<Pill c={o.status === 'cancelled' ? 'r' : ''}>{o.status}</Pill></div>
        <small className="mut">Customer: <ProfileLink id={o.custId}>{o.cust}</ProfileLink></small>
        <OrderTracker o={o}/>
        <div className="order-actions">
          {NEXT[o.status] && <Button icon={ArrowRight} disabled={!!busy[o.id]} onClick={() => run(o.id, () => step(o.id), 'Order updated')}>Mark {NEXT[o.status]}</Button>}
          {dv && o.status === 'ready' && <Button icon={Truck} disabled={!!busy[o.id]} onClick={() => run(o.id, () => step(o.id), 'Rider dispatched')}>Dispatch rider</Button>}
          {(o.status === 'ready' && !dv || o.status === 'out for delivery') && <div className="row"><NumInput code style={{width: 220}} maxLength={4} placeholder="Customer code" aria-label="Customer code" value={c[o.id] || ''} onChange={v => setC({...c, [o.id]: v})}/><Button icon={ScanLine} disabled={!!busy[o.id]} onClick={() => run(o.id, () => verify(o.id, c[o.id] || ''), 'Handover verified. Order complete')}>Verify handover</Button></div>}
        </div>
        {o.status === 'completed' && <><CompletedPanel o={o} name={l.name} customerView={false}/>
          {rv ? <div className="rv"><div className="row"><b>Customer review</b><Stars value={rv.rating} size={15}/></div>{rv.text && <p>{rv.text}</p>}</div> : <small className="mut"><Star size={12}/> Waiting for the customer's review</small>}</>}</Card>})}</AnimatePresence></Page>
}
