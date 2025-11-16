const nextJest = require('next/jest')

const createJestConfig = nextJest({
  // Provide the path to your Next.js app to load next.config.js and .env files in your test environment
  dir: './',
})

// Add any custom config to be passed to Jest
const customJestConfig = {
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  testEnvironment: 'jest-environment-jsdom',
  moduleNameMapper: {
    // Handle module aliases (this will be automatically configured for you soon)
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  transformIgnorePatterns: [
    // Allow transformation of @clerk packages
    'node_modules/(?!(@clerk)/)',
  ],
  collectCoverageFrom: [
    'src/**/*.{js,jsx,ts,tsx}',
    '!src/**/*.d.ts',
    '!src/**/*.stories.{js,jsx,ts,tsx}',
    '!src/components/ui/**', // Exclude shadcn UI components
    '!src/components/timetable/**',
    '!src/app/**/page.{js,jsx,ts,tsx}',
    '!src/app/**/layout.{js,jsx,ts,tsx}',
    '!src/middleware.{js,ts}',
    '!src/components/layout/**',
    '!src/lib/**',
    '!src/app/api/upload/route.{js,jsx,ts,tsx}',
    '!src/components/NavBar.{js,jsx,ts,tsx}',
    '!src/components/clerk-provider.{js,jsx,ts,tsx}',
    '!src/components/theme-provider.{js,jsx,ts,tsx}',
    '!src/components/theme-toggle.{js,jsx,ts,tsx}',
  ],
  testMatch: [
    '**/__tests__/**/*.[jt]s?(x)',
    '**/?(*.)+(spec|test).[jt]s?(x)'
  ],
}

// createJestConfig is exported this way to ensure that next/jest can load the Next.js config which is async
module.exports = createJestConfig(customJestConfig)
