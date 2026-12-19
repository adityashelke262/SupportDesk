import { Bell, ChevronRight, PanelLeft, Plus } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import { useNotifications } from '../../hooks/useNotifications.js';
import { findBreadcrumb } from '../../utils/navigation.js';
import SearchBox from '../common/SearchBox.jsx';
import ThemeToggle from './ThemeToggle.jsx';

function NotificationBell() {
  const { unread } = useNotifications();
  return (
    <Link
      to="/notifications"
      className="icon-button"
      aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
      title="Notifications"
    >
      <Bell size={18} aria-hidden="true" />
      {unread > 0 && (
        <span className="icon-button__count" aria-hidden="true">
          {unread > 99 ? '99+' : unread}
        </span>
      )}
    </Link>
  );
}

export default function Navbar({ onToggleSidebar }) {
  const { user } = useAuth();
  const { pathname, key } = useLocation();
  const navigate = useNavigate();
  const breadcrumb = findBreadcrumb(user.role, pathname);

  return (
    <div className="navbar">
      <button
        type="button"
        className="icon-button"
        aria-label="Toggle sidebar"
        onClick={onToggleSidebar}
      >
        <PanelLeft size={18} aria-hidden="true" />
      </button>
      <p className="breadcrumb">
        {breadcrumb.map((name, i) => (
          <span key={name} className="breadcrumb__item">
            {i > 0 && <ChevronRight size={14} aria-hidden="true" />}
            {name}
          </span>
        ))}
      </p>
      <div className="navbar__actions">
        {/* The key empties the box after each navigation. */}
        <SearchBox
          key={key}
          label="Search tickets"
          value=""
          onSearch={(text) => text && navigate(`/tickets?${new URLSearchParams({ search: text })}`)}
        />
        <ThemeToggle />
        <NotificationBell />
        <Link to="/tickets/new" className="button button--primary navbar__create">
          <Plus size={16} aria-hidden="true" />
          <span>Create ticket</span>
        </Link>
      </div>
    </div>
  );
}
