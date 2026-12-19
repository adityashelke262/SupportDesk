import { Search } from 'lucide-react';
import { useState } from 'react';
import Button from './Button.jsx';

// Searches on Enter or on the button, so the server is not asked about every keystroke.
export default function SearchBox({ label, value, onSearch }) {
  const [text, setText] = useState(value);
  const [lastValue, setLastValue] = useState(value);

  // Follow changes made elsewhere, such as the back button or "Clear filters".
  if (value !== lastValue) {
    setLastValue(value);
    setText(value);
  }

  function handleSubmit(event) {
    event.preventDefault();
    onSearch(text.trim());
  }

  return (
    <form className="search-box" role="search" onSubmit={handleSubmit}>
      <input
        className="control"
        type="search"
        aria-label={label}
        placeholder={label}
        maxLength={100}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <Button type="submit" variant="secondary" aria-label="Search">
        <Search size={18} aria-hidden="true" />
      </Button>
    </form>
  );
}
