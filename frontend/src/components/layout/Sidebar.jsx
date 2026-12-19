import { Headset } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { navigationItems } from '../../utils/navigation.js';

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <span className="sidebar__logo">
          <Headset size={18} aria-hidden="true" />
        </span>
        <div>
          <p className="sidebar__name">SupportDesk</p>
          <p className="sidebar__tagline">Support Platform</p>
        </div>
      </div>
      <nav aria-label="Main">
        <p className="sidebar__heading">Navigation</p>
        {navigationItems.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end className="sidebar__link">
            <Icon size={18} aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
