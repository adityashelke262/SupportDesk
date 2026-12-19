import { Inbox } from 'lucide-react';

export default function EmptyState({ message, children }) {
  return (
    <div className="empty-state">
      <Inbox size={28} aria-hidden="true" />
      <p>{message}</p>
      {children}
    </div>
  );
}
