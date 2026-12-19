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

// The top bar asks for this on every page, so all tests share one harmless answer.
vi.mock('./services/notificationService.js', () => ({
  getUnreadCount: async () => 3,
  listNotifications: vi.fn(),
  markRead: vi.fn(async () => {}),
  markAllRead: vi.fn(async () => {}),
}));

beforeEach(() => localStorage.clear());
