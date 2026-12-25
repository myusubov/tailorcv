import queryPlugin from '@tanstack/eslint-plugin-query';
import nextPlugin from 'eslint-config-next';
import tailwindPlugin from 'eslint-plugin-better-tailwindcss';

const eslintConfig = [
  {
    ignores: [
      '**/node_modules/**',
      '**/.next/**',
      '**/out/**',
      '**/build/**',
      '**/dist/**',
      '**/.cache/**',
      '**/coverage/**',
      '**/next-env.d.ts',
      '**/.turbo/**',
      '**/public/**',
    ],
  },
  ...nextPlugin,
  ...queryPlugin.configs['flat/recommended-strict'],
  {
    files: ['apps/frontend/**/*.{ts,tsx}'],
    plugins: { 'better-tailwindcss': tailwindPlugin },
    settings: {
      'better-tailwindcss': {
        cwd: `${import.meta.dirname}/apps/frontend`,
        entryPoint: 'app/globals.css',
        rootFontSize: 16,
      },
    },
    rules: {
      'better-tailwindcss/enforce-canonical-classes': [
        'warn',
        {
          collapse: false,
          // The theme rescales radii, so a suggestion like rounded-[3px] to rounded-md changes the look.
          ignore: ['^rounded-'],
        },
      ],
    },
  },
];

export default eslintConfig;
