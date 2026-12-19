import { Headset } from 'lucide-react';

export default function Brand() {
  return (
    <div className="brand">
      <span className="brand__logo">
        <Headset size={18} aria-hidden="true" />
      </span>
      <div>
        <p className="brand__name">SupportDesk</p>
        <p className="brand__tagline">Support Platform</p>
      </div>
    </div>
  );
}
