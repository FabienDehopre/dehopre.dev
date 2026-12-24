/// <reference types="vitest" />

import analog from '@analogjs/platform';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { viteStaticCopy } from 'vite-plugin-static-copy';
import tsconfigPaths from 'vite-tsconfig-paths';

/** What the browser requests besides the pages. Production only serves files, so the build has to write them (ADR 0002). */
const STATIC_RESPONSES = [
  '/404.html',
  // The data the router fetches on client-side navigation: one route per `*.server.ts` file in `src/app/pages`.
  '/api/_analog/pages/index',
  '/api/_analog/pages/(default)/projects',
  // One image per entry of `PAGE_TITLES`.
  '/og/home.png',
  '/og/about.png',
  '/og/projects.png',
];

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  return {
    root: __dirname,
    cacheDir: '../../node_modules/.vite/apps/website',
    build: {
      outDir: '../../dist/apps/website/client',
      reportCompressedSize: true,
      target: ['es2020'],
    },
    resolve: {
      mainFields: ['module'],
    },
    plugins: [
      analog({
        ssr: true,
        prerender: {
          routes: mode === 'production' ? ['/', '/about', '/projects'] : [],
          sitemap: {
            host: 'https://dehopre.dev',
          },
        },
        content: {
          highlighter: 'prism',
        },
        nitro: {
          // A prerendered page that answers non-200 (e.g. a Project fetch from GitHub failed) fails the build (ADR 0001).
          prerender: { failOnError: true },
          hooks: {
            // Added here rather than in the `routes` above, which all end up in the sitemap.
            'prerender:routes': (routes) => {
              if (mode === 'production') {
                for (const route of STATIC_RESPONSES) {
                  routes.add(route);
                }
              }
            },
          },
        },
      }),
      tailwindcss(),
      tsconfigPaths(),
      viteStaticCopy({
        targets: [{ src: '*.md', dest: '.' }],
        // Root `*.md` files are optional: copy them when present, without failing the build when there are none.
        // TODO: remove `silent` once a root `*.md` file exists; it also hides the plugin's copy logs.
        silent: true,
      }),
    ],
    server: {
      fs: {
        allow: ['.'],
      },
    },
    // Uncomment this if you are using workers.
    // worker: {
    //  plugins: [ nxViteTsPaths() ],
    // },
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: ['src/test-setup.ts'],
      include: ['**/*.spec.ts'],
      reporters: ['default'],
      coverage: {
        reportsDirectory: '../../coverage/apps/website',
        provider: 'v8',
        include: ['src/**/*.ts'],
      },
    },
    define: {
      'import.meta.vitest': mode !== 'production',
    },
  };
});
