import { initials } from '../../utils/format.js';

// Decorative: the name is always written next to it.
export default function Avatar({ name }) {
  return (
    <span className="avatar" aria-hidden="true">
      {initials(name)}
    </span>
  );
}
