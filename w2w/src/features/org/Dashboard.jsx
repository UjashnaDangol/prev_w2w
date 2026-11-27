import {useNavigate} from 'react-router-dom'
import {Inbox, CalendarClock, PackageCheck, Boxes, Recycle} from 'lucide-react'
import {useStore, useMe} from '../../store/useStore'
import {feed, sum, CAT_ICON, donStage, donLabel} from '../../lib/domain'
import Page from '../../components/ui/Page'
import {Stat, Card, Pill} from '../../components/ui/Card'
import Chart from '../../components/ui/Chart'
export default function Dashboard() {
  const me = useMe(), d = useStore(s => s.db), nav = useNavigate()
  if (me.profile.type === 'Compost Facility') {
    const collections = d.compostCollections || []
    const available = collections.filter(item => item.compostStatus === 'available')
    const mine = collections.filter(item => item.compostOrgId === me.id)
    const active = mine.filter(item => ['claimed', 'scheduled'].includes(item.compostStatus))
    const completed = mine.filter(item => item.compostStatus === 'collected')
    return <Page title={me.name}><div className="grid">
      <Stat icon={Recycle} label="Available collections" value={available.length} onClick={() => nav('/org/feed')}/>
      <Stat icon={CalendarClock} label="In progress" value={active.length} onClick={() => nav('/org/collections')}/>
      <Stat icon={PackageCheck} label="Collections completed" value={completed.length}/>
      <Stat icon={Boxes} label="Units composted" value={sum(completed, item => Number(item.qty || 0))}/>
    </div><Card><h3>Compost collections</h3><p className="mut">Claim available business listings, schedule a collection, and mark it collected when composting is complete.</p></Card></Page>
  }
  const mine = d.donations.filter(x => x.orgId === me.id), up = mine.filter(x => ['accepted', 'scheduled'].includes(x.status)), ok = mine.filter(x => x.status === 'collected'), open = feed(d, me), by = {}
  ok.forEach(x => by[x.cat] = (by[x.cat] || 0) + x.act)
  return <Page title={me.name}><div className="grid"><Stat icon={Inbox} label="Available offers" value={open.length} onClick={() => nav('/org/feed')}/><Stat icon={CalendarClock} label="Upcoming collections" value={up.length} onClick={() => nav('/org/collections')}/><Stat icon={PackageCheck} label="Collections done" value={ok.length}/><Stat icon={Boxes} label="Received (units)" value={sum(ok, x => x.act)}/></div>
    <div className="grid two"><Card><h3>Open offers by accepted category</h3>{me.profile.cats.map(c => {const I = CAT_ICON[c], n = open.filter(x => x.cat === c).length; return <p key={c} className="row"><I size={16} color="#1b7a43"/><span className="grow">{c}</span><Pill c={n ? '' : 'a'}>{n}</Pill></p>})}</Card>
      <Card><h3>Upcoming collections</h3>{!up.length && <span className="mut">None scheduled</span>}{up.map(x => <p key={x.id}>{x.name} · {x.q} {x.unit} · {x.biz} <Pill>{donLabel(donStage(x))}</Pill></p>)}</Card></div>
    <Card><h3>Received by category (units)</h3>{ok.length ? <Chart data={Object.entries(by).map(([name, v]) => ({name, v}))}/> : <span className="mut">No completed collections yet</span>}</Card></Page>
}
