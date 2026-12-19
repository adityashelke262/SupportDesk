import '@testing-library/jest-dom/vitest';

// jsdom cannot scroll. Like current Chrome, this stand-in returns a promise.
window.scrollTo = () => Promise.resolve();

// jsdom may lack the dialog methods, so provide the minimum our modal needs.
HTMLDialogElement.prototype.showModal ??= function showModal() {
  this.open = true;
};
HTMLDialogElement.prototype.close ??= function close() {
  this.open = false;
};
