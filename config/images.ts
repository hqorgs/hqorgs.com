import type { ImagesConfig } from '@stacksjs/types'

/**
 * **Images Configuration**
 *
 * Generated imagery — the social cards link previews show, the App Store
 * screenshot set, and the platform icon sets — is declared here and built by
 * `buddy generate:images`. Because Stacks is fully-typed, you may hover any of
 * the options below and the definitions will be provided. In case you have any
 * questions, feel free to reach out via Discord or GitHub Discussions.
 *
 * Every generator is off until you fill it in: each one needs an asset the
 * framework cannot invent — a TrueType face, a product capture, a square
 * source icon.
 */
export default {
  // Cards draw real glyphs, so the face is a file the project depends on.
  // Geist, the same family the site sets its type in.
  fonts: {
    title: '@expo-google-fonts/geist/700Bold/Geist_700Bold.ttf',
    body: '@expo-google-fonts/geist/400Regular/Geist_400Regular.ttf',
  },

  // The site's dark paper and ink (public/assets/styles/site.css).
  background: {
    color: '#0c0d10',
  },
  color: '#f6f5f1',
  accent: '#a3a5ac',

  // Printed on the cards and used as the web manifest's name.
  brand: 'HQ Orgs',

  social: {
    enabled: true,
    outputDir: 'public/social',
    publicPath: '/social',
    presets: ['og', 'square', 'portrait'],
    pages: [
      {
        path: '/',
        title: 'One headquarters for everything you ship.',
        subtitle: 'Seven open source tools for errors, logs, uptime, analytics, audience, support and maps.',
      },
    ],
  },

  appStore: {
    enabled: false,
    outputDir: 'resources/app-store/screenshots',
    displays: ['APP_IPHONE_67', 'APP_IPAD_PRO_3GEN_129', 'APP_DESKTOP'],
  },

  // resources/icon.png is the org mark, full bleed. Only the favicons are
  // used: this app has no native build.
  appIcons: {
    enabled: true,
    source: 'resources/icon.png',
    outputDir: 'resources/app-icons',
    platforms: [],
    favicon: true,
    faviconDir: 'public',
    manifest: { themeColor: '#0c0d10', backgroundColor: '#0c0d10' },
  },
} satisfies ImagesConfig
