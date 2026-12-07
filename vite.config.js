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
  const { GTM_CONTAINER_ID: containerId } = loadEnv(mode, process.cwd(), 'GTM_')

  return {
    root: 'src',
    publicDir: '../public',
    plugins: command === 'build' && containerId?.trim() ? [tagManager(containerId.trim())] : [],
    build: {
      outDir: '../dist',
      emptyOutDir: true
    },
    server: {
      port: 5173,
      open: true
    }
  }
})
