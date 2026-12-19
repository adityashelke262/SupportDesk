import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import NotificationProvider from '../../context/NotificationProvider.jsx';
import Navbar from './Navbar.jsx';
import Sidebar from './Sidebar.jsx';

export default function DashboardLayout() {
  // On desktop "toggled" hides the sidebar; on small screens it opens the drawer.
  const [isToggled, setIsToggled] = useState(false);
  const { pathname, search } = useLocation();

  // Without this, opening a ticket from the bottom of a list would start halfway down the page.
  // The braces matter: scrollTo returns a promise in new browsers, and React would
  // mistake a returned value for a cleanup function.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname, search]);

  return (
    <NotificationProvider>
      <div className={`layout${isToggled ? ' layout--toggled' : ''}`}>
        <Sidebar onNavigate={() => setIsToggled(false)} />
        <button
          type="button"
          className="layout__backdrop"
          aria-label="Close sidebar"
          onClick={() => setIsToggled(false)}
        />
        <div className="layout__main">
          <Navbar onToggleSidebar={() => setIsToggled((value) => !value)} />
          <main className="layout__content">
            <Outlet />
          </main>
        </div>
      </div>
    </NotificationProvider>
  );
}
