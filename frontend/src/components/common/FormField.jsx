import { useId } from 'react';

// A labelled input, textarea or select with an accessible error message.
export default function FormField({ label, as: Control = 'input', error, hint, children, ...props }) {
  const id = useId();
  const noteId = `${id}-note`;
  const note = error ?? hint;

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <Control
        id={id}
        className="control"
        aria-invalid={Boolean(error)}
        aria-describedby={note ? noteId : undefined}
        {...props}
      >
        {children}
      </Control>
      {note && (
        <p id={noteId} className={error ? 'field__error' : 'field__hint'}>
          {note}
        </p>
      )}
    </div>
  );
}
