import {useState} from 'react'
import {AnimatePresence} from 'framer-motion'
import {Search, Heart, Star} from 'lucide-react'
import {useStore, useMe} from '../../store/useStore'
import {CATS, sellable, off, bizRating} from '../../lib/domain'
import Page from '../../components/ui/Page'
import Button from '../../components/ui/Button'
import {Card, Pill, Empty} from '../../components/ui/Card'
import ListingImage from '../../components/listings/ListingImage'
import ProductModal from './ProductModal'
import BusinessPeek from '../profile/BusinessPeek'

export default function Explore() {
  const me = useMe(), {db, fav} = useStore(), favs = db.favs[me.id] || [], [q, setQ] = useState(''), [cat, setCat] = useState('All'), [so, setSo] = useState('dist'), [fo, setFo] = useState(false), [sel, setSel] = useState(null)
  const L = db.listings.filter(l => l.type === 'sale' && sellable(db, l) > 0 && (!fo || favs.includes(l.id)) && (cat === 'All' || l.cat === cat) && (l.name + l.biz).toLowerCase().includes(q.toLowerCase())).sort((a, b) => so === 'dist' ? a.dist - b.dist : so === 'price' ? a.price - b.price : off(b) - off(a))
  return <Page title="Explore Surplus Food"><div className="row" style={{marginBottom: 12}}><div style={{position: 'relative', flex: 1, minWidth: 200}}><Search size={16} style={{position: 'absolute', left: 10, top: 12, color: '#62806d'}}/><input style={{paddingLeft: 32}} placeholder="Search food or business" aria-label="Search" value={q} onChange={e => setQ(e.target.value)}/></div>
    <select style={{width: 'auto'}} aria-label="Sort" value={so} onChange={e => setSo(e.target.value)}><option value="dist">Nearest</option><option value="price">Lowest price</option><option value="disc">Biggest discount</option></select><Button variant={fo ? 'primary' : 'ghost'} icon={Heart} onClick={() => setFo(!fo)}>Favorites</Button></div>
    <div className="row" style={{marginBottom: 12}}>{['All', ...CATS.filter(c => c !== 'Organic Scraps')].map(x => <Button key={x} variant={cat === x ? 'primary' : 'ghost'} onClick={() => setCat(x)}>{x}</Button>)}</div>
    {!L.length && <Empty text="Nothing available right now."/>}<div className="grid"><AnimatePresence>{L.map(l => {const rt = bizRating(db, l.bizId); return <Card hover key={l.id}><ListingImage listing={l} className="thumb product-thumb"/><div className="row"><b className="grow">{l.name}</b><Heart size={20} role="button" aria-label="Favorite" style={{cursor: 'pointer'}} fill={favs.includes(l.id) ? '#d04a3a' : 'none'} color="#d04a3a" onClick={() => fav(l.id)}/></div>
      <small className="mut">{l.biz} · {l.dist} km{rt.n > 0 && <> · <Star size={11} fill="#b7791f" color="#b7791f"/> {rt.avg.toFixed(1)} ({rt.n})</>}</small><p><b>NPR {l.price}</b> <s className="mut">{l.orig}</s> <Pill>{off(l)}% OFF</Pill></p><small className="mut">{sellable(db, l)} {l.unit} left</small><BusinessPeek bizId={l.bizId} name={l.biz}/><div><Button onClick={() => setSel(l)}>View details</Button></div></Card>})}</AnimatePresence></div>
    <AnimatePresence>{sel && <ProductModal key={sel.id} l={sel} onClose={() => setSel(null)}/>}</AnimatePresence></Page>
}
