import { initials } from '../../utils/format.js';

const TONES = 5;

// The same name always gets the same colour.
function toneOf(name) {
  return [...name].reduce((sum, letter) => sum + letter.codePointAt(0), 0) % TONES;
}

// Decorative: the name is always written next to it.
export default function Avatar({ name }) {
  return (
    <span className={`avatar avatar--${toneOf(name)}`} aria-hidden="true">
      {initials(name)}
    </span>
  );
}
