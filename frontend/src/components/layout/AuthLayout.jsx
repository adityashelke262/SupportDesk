import { ChartLine, MessageSquare, Timer } from 'lucide-react';
import PageHeader from '../common/PageHeader.jsx';
import Brand from './Brand.jsx';

const POINTS = [
  { icon: MessageSquare, text: 'Every request and reply in one conversation' },
  { icon: Timer, text: 'Clear response and resolution targets' },
  { icon: ChartLine, text: 'A live picture of your support team' },
];

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="auth">
      <aside className="auth__intro">
        <Brand />
        <div>
          <p className="auth__headline">Support that never loses track of a customer.</p>
          <ul className="auth__points">
            {POINTS.map(({ icon: Icon, text }) => (
              <li key={text}>
                <Icon size={18} aria-hidden="true" />
                {text}
              </li>
            ))}
          </ul>
        </div>
      </aside>
      <main className="auth__main">
        <div className="auth__card">
          <PageHeader title={title} subtitle={subtitle} />
          {children}
          <p className="auth__footer">{footer}</p>
        </div>
      </main>
    </div>
  );
}
