import Button from './Button.jsx';

export default function Pagination({ meta, onChange }) {
  const { page, totalPages, total } = meta;
  if (totalPages <= 1) return null;

  return (
    <nav className="pagination" aria-label="Pages">
      <span>
        Page {page} of {totalPages} ({total} in total)
      </span>
      <Button variant="secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Previous
      </Button>
      <Button variant="secondary" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Next
      </Button>
    </nav>
  );
}
