import { defineConfig, loadEnv } from 'vite'

function tagManager(containerId) {
  if (!/^GTM-[A-Z0-9]+$/.test(containerId)) {
    throw new Error('GTM_CONTAINER_ID must be a Google Tag Manager web container ID (GTM-…).')
  }

  return {
    name: 'google-tag-manager',
    transformIndexHtml() {
      return [
        {
          tag: 'script',
          injectTo: 'head-prepend',
          children: `
            (() => {
              window.dataLayer = window.dataLayer || [];
              window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
              const tag = document.createElement('script');
              tag.async = true;
              tag.src = 'https://www.googletagmanager.com/gtm.js?id=${containerId}';
              document.head.appendChild(tag);
            })();`,
        },
        {
          tag: 'noscript',
          injectTo: 'body-prepend',
          children: [{
            tag: 'iframe',
            attrs: {
              src: `https://www.googletagmanager.com/ns.html?id=${containerId}`,
              title: 'Google Tag Manager',
              height: '0',
              width: '0',
              style: 'display:none;visibility:hidden',
            },
          }],
        },
      ]
    },
  }
}

export default defineConfig(({ command, mode }) => {
  const { GTM_CONTAINER_ID: containerId, X_LIST_URL: listUrl } = loadEnv(mode, process.cwd(), ['GTM_', 'X_LIST_'])
  const listId = listUrl?.trim().match(/^https:\/\/(?:www\.)?(?:x|twitter)\.com\/i\/lists\/(\d+)\/?(?:[?#].*)?$/i)?.[1]
  if (listUrl && !listId) console.warn('X_LIST_URL must be a public X list URL (https://x.com/i/lists/…).')

  return {
    root: 'src',
    publicDir: '../public',
    plugins: command === 'build' && containerId?.trim() ? [tagManager(containerId.trim())] : [],
    define: { __X_LIST_URL__: JSON.stringify(listId ? `https://x.com/i/lists/${listId}` : '') },
    build: {
      // Keep the production browser targets used by the Vite 4 build.
      target: ['es2020', 'edge88', 'firefox78', 'chrome87', 'safari14'],
      outDir: '../dist',
      emptyOutDir: true
    },
    server: {
      port: 5173,
      open: true
    }
  }
})
