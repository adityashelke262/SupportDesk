import { PanelLeft } from 'lucide-react';

export default function Navbar({ title, onToggleSidebar }) {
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
      <span className="navbar__title">{title}</span>
    </div>
  );
}
