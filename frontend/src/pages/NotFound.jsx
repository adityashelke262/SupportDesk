import { Link } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader.jsx';

export default function NotFound({
  title = 'Page not found',
  message = 'This page does not exist, or your account cannot open it.',
}) {
  return (
    <>
      <PageHeader title={title} subtitle={message} />
      <Link to="/" className="button button--primary">
        Back to dashboard
      </Link>
    </>
  );
}
