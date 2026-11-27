import {NavLink} from 'react-router-dom'
import {motion} from 'framer-motion'
import {Recycle} from 'lucide-react'
import {useMe} from '../../store/useStore'
import {NAV} from '../../app/routes'
export default function Sidebar() {
  const me = useMe(), role = me.role, compost = me.profile.type === 'Compost Facility'
  return <nav className="side" aria-label="Main">{NAV[role].map(({path, label, icon: Icon}) => {
    const text = compost && path === 'feed' ? 'Available Collections' : label
    const I = compost && path === 'feed' ? Recycle : Icon
    return <NavLink key={path} to={`/${role}/${path}`} className="nl">{({isActive}) => <>{isActive && <motion.span layoutId="nav" className="pill-bg"/>}<I size={18}/><b>{text}</b></>}</NavLink>
  })}</nav>
}
