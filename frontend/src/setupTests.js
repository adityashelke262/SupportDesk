import '@testing-library/jest-dom/vitest';

// jsdom may lack the dialog methods, so provide the minimum our modal needs.
HTMLDialogElement.prototype.showModal ??= function showModal() {
  this.open = true;
};
HTMLDialogElement.prototype.close ??= function close() {
  this.open = false;
};
