const nextJest = require('next/jest');

// next/jest wires up the SWC transform (JSX/TS), the `@/` path alias, CSS module
// mocking and next/font stubs — matching how the app is actually built.
const createJestConfig = nextJest({ dir: './' });

/** @type {import('jest').Config} */
const customJestConfig = {
  testEnvironment: 'jest-environment-jsdom',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  testMatch: ['<rootDir>/src/**/*.test.{ts,tsx}'],
  clearMocks: true,
  // Ratchet: coverage is scoped to the units that actually have tests, and the
  // threshold floors them at today's level so they can't silently regress. Add a
  // source file here when you add its first test — the list grows with the suite.
  collectCoverageFrom: [
    'src/components/common/MediaImage.tsx',
    'src/components/layout/MobileNav.tsx',
    'src/components/layout/UserMenu.tsx',
    'src/components/layout/LocaleSwitcher.tsx',
    'src/lib/utils/media.ts',
  ],
  coverageThreshold: {
    global: { statements: 85, branches: 70, functions: 75, lines: 85 },
  },
};

module.exports = createJestConfig(customJestConfig);
