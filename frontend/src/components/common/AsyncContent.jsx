import ErrorMessage from './ErrorMessage.jsx';
import Loading from './Loading.jsx';

// Handles loading and errors for a useFetch result. children is a function of the data.
export default function AsyncContent({ request, children }) {
  if (request.isLoading && !request.data) return <Loading />;
  if (request.error) {
    return <ErrorMessage message={request.error.message} onRetry={request.refetch} />;
  }
  // With keepPrevious, the old data stays on screen, dimmed, until the new data arrives.
  return (
    <div className="async-content" aria-busy={request.isLoading}>
      {children(request.data)}
    </div>
  );
}
