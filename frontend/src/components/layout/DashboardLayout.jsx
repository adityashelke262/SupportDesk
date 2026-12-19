import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { navigationItems } from '../../utils/navigation.js';
import Navbar from './Navbar.jsx';
import Sidebar from './Sidebar.jsx';

export default function DashboardLayout() {
  const [isToggled, setIsToggled] = useState(false);
  const { pathname } = useLocation();
  const title = navigationItems.find((item) => item.to === pathname)?.label ?? 'SupportDesk';
  const toggle = () => setIsToggled((current) => !current);

  return (
    <div className={`layout${isToggled ? ' layout--collapsed' : ''}`}>
      <Sidebar />
      <button
        type="button"
        className="layout__backdrop"
        aria-label="Close sidebar"
        onClick={toggle}
      />
      <div className="layout__main">
        <Navbar title={title} onToggleSidebar={toggle} />
        <main className="layout__content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
