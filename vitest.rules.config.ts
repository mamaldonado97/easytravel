import { defineConfig } from 'vitest/config';

/** Security rules tests: they need the Firestore emulator, started by `npm run test:rules`. */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/firestore/**/*.test.ts'],
    // All tests share one emulator database; running files one after another keeps them apart.
    fileParallelism: false,
  },
});
