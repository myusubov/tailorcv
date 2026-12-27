/**
 * Application constants and static asset URLs
 */

export const ASSETS = {
  // Brand logos and images
  LOGOS: {
    TAILORCV_PRIMARY: '/brand/tailorcv-mark-primary.svg',
    TAILORCV_INVERSE: '/brand/tailorcv-mark-inverse.svg',
    TAILORCV_MONOCHROME: '/brand/tailorcv-mark-monochrome.svg',
  },

  // Common icons or other reusable images can be added here
  ICONS: {
    // Add icon URLs here as needed
  },

  // Placeholder images
  PLACEHOLDERS: {
    // Add placeholder image URLs here as needed
  },
} as const;

export const CONTACT_EMAIL = 'me@muradyusubov.dev';

// Always the production address, so every deployment points search engines at it.
export const SITE_URL = 'https://tailorcv.muradyusubov.dev';

export const ROUTES = {
  LOGIN: '/login',
  REGISTER: '/register',
  FORGOT_PASSWORD: '/forgot-password',
  SSO_CALLBACK: '/sso-callback',
  ONBOARDING: '/onboarding',
  RESUMES: '/resumes',
  PROJECTS: '/projects',
  SETTINGS: '/settings',
  PRIVACY: '/privacy',
  TERMS: '/terms',
} as const;

// Export individual constants for easy access
export const { LOGOS, ICONS, PLACEHOLDERS } = ASSETS;

// Type exports for TypeScript support
export type AssetType = typeof ASSETS;
export type LogoType = typeof LOGOS;
