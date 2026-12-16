// The engine is plain TypeScript, so tests run under ts-jest without any React Native shims.
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['**/__tests__/**/*.test.ts'],
};
