import { LogOut } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAction } from '../../hooks/useAction.js';
import { useAuth } from '../../hooks/useAuth.js';
import { ROLE_LABELS } from '../../utils/constants.js';
import { NAVIGATION } from '../../utils/navigation.js';
import Avatar from '../common/Avatar.jsx';
import Brand from './Brand.jsx';

export default function Sidebar({ onNavigate }) {
  const { user, logout } = useAuth();
  const { run, error, isPending } = useAction(logout);

  return (
    <aside className="sidebar">
      <Brand />
      <nav className="sidebar__nav" aria-label="Main">
        {NAVIGATION[user.role].map(({ heading, items }) => (
          <section key={heading} className="sidebar__group">
            <p className="sidebar__heading">{heading}</p>
            {items.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} end className="sidebar__link" onClick={onNavigate}>
                <Icon size={17} aria-hidden="true" />
                {label}
              </NavLink>
            ))}
          </section>
        ))}
      </nav>
      <div className="sidebar__footer">
        {error && (
          <p className="field__error" role="alert">
            {error.message}
          </p>
        )}
        <div className="sidebar__user">
          <Avatar name={user.name} />
          <div className="sidebar__identity">
            <p>{user.name}</p>
            <p className="sidebar__role">{ROLE_LABELS[user.role]}</p>
          </div>
          <button
            type="button"
            className="icon-button"
            aria-label="Log out"
            title="Log out"
            disabled={isPending}
            onClick={() => run()}
          >
            <LogOut size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  );
}
