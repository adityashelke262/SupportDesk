import PageHeader from '../common/PageHeader.jsx';
import Brand from './Brand.jsx';

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <main className="full-page">
      <div className="auth-card">
        <Brand />
        <PageHeader title={title} subtitle={subtitle} />
        {children}
        <p className="auth-card__footer">{footer}</p>
      </div>
    </main>
  );
}
