import globals from 'globals'
import tseslint from 'typescript-eslint'
import { defineConfig } from 'eslint/config'

export default defineConfig([
  {
    ignores: [
      'dist',
      'node_modules',
      'android/app/build',
      'android/app/src/main/assets',
      'android/build',
      'android/.gradle',
      '**/assets/public/assets',
      'fix-*.js',
      'test-*.js',
      'test-*.cjs',
      '**/*.apk',
      '**/*.tsbuildinfo'
    ]
  },
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    rules: {
      '@typescript-eslint/no-unused-vars': 'off',
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/ban-ts-comment': 'off',
      'no-unused-vars': 'off',
      'prefer-const': 'off',
      'no-empty': 'off',
      'no-empty-pattern': 'off',
      'react-refresh/only-export-components': 'off'
    }
  },
])
