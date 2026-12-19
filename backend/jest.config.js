export default {
  testEnvironment: 'node',
  // Native ES modules need no Babel transform.
  transform: {},
  setupFiles: ['./tests/setupEnv.js'],
  // The first run may download the in-memory MongoDB binary.
  testTimeout: 60_000,
};
