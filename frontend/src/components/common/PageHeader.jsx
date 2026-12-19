import { useEffect } from 'react';

export default function PageHeader({ title, subtitle, children }) {
  useEffect(() => {
    document.title = `${title} | SupportDesk`;
  }, [title]);

  return (
    <header className="page-header">
      <div className="page-header__text">
        <h1 className="page-header__title">{title}</h1>
        {subtitle && <p className="page-header__subtitle">{subtitle}</p>}
      </div>
      {children && <div className="page-header__actions">{children}</div>}
    </header>
  );
}
