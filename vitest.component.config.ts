import react from '@vitejs/plugin-react';
import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  test: {
    include: [
      'src/**/*.component.test.{ts,tsx}',
      'worker/**/*.component.test.{ts,tsx}',
    ],
    exclude: [...configDefaults.exclude, 'e2e/**'],
  },
});
