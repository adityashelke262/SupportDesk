export default function Button({ variant = 'primary', isLoading, children, ...props }) {
  return (
    <button type="button" className={`button button--${variant}`} disabled={isLoading} {...props}>
      {isLoading ? 'Please wait…' : children}
    </button>
  );
}
