import { LoaderCircle } from 'lucide-react';

export default function Loading({ label = 'Loading' }) {
  return (
    <div className="loading" role="status">
      <LoaderCircle className="loading__icon" size={20} aria-hidden="true" />
      {label}
    </div>
  );
}
