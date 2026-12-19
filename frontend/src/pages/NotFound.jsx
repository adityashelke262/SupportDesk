import { Link } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader.jsx';

export default function NotFound() {
  return (
    <>
      <PageHeader title="Page not found" subtitle="This address does not match any page." />
      <Link to="/" className="button">
        Back to dashboard
      </Link>
    </>
  );
}
