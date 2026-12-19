import { Component } from 'react';
import Button from './Button.jsx';

// Catches errors thrown while drawing a page, which would otherwise leave a blank screen.
// React supports this only in class components.
export default class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="full-page">
        <div className="empty-state" role="alert">
          <h1>Something went wrong</h1>
          <p>The page could not be displayed. Reloading usually fixes this.</p>
          <Button onClick={() => window.location.reload()}>Reload page</Button>
        </div>
      </div>
    );
  }
}
