import ErrorMessage from './ErrorMessage.jsx';
import Loading from './Loading.jsx';

// Handles loading and errors for a useFetch result. children is a function of the data.
export default function AsyncContent({ request, children }) {
  if (request.isLoading) return <Loading />;
  if (request.error) {
    return <ErrorMessage message={request.error.message} onRetry={request.refetch} />;
  }
  return children(request.data);
}
