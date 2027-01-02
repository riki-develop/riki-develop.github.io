import { defineConfig, loadEnv } from 'vite'
import { pages, readData, renderPage, sitemap } from './scripts/site.mjs'

function staticPages(listUrl) {
  return {
    name: 'football-pages',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = req.url.split('?')[0]
        if (path === '/sitemap.xml') {
          res.setHeader('Content-Type', 'application/xml')
          return res.end(sitemap())
        }
        if (path === '/formation/') {
          res.writeHead(302, { Location: '/players/#formation' })
          return res.end()
        }
        if (pages.some(page => page.path === path || page.path + 'index.html' === path)) {
          req.url = '/index.html'
        }
        next()
      })
    },
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        if (!ctx.server) return
        const path = (ctx.originalUrl || ctx.path).split('?')[0].replace(/index\.html$/, '')
        const page = pages.find(item => item.path === path)
        if (page) return renderPage(html, page, readData(), Date.now(), listUrl)
      },
    },
    // Reuse the shell after Vite has inserted hashed assets and the optional GTM tags.
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const template = bundle['index.html'].source
        const data = readData()
        const now = Date.now()
        for (const page of pages) {
          const source = renderPage(template, page, data, now, listUrl)
          if (page.path === '/') bundle['index.html'].source = source
          else this.emitFile({ type: 'asset', fileName: page.path.slice(1) + 'index.html', source })
        }
        this.emitFile({
          type: 'asset', fileName: 'formation/index.html',
          source: '<!doctype html><html lang="ja"><meta charset="utf-8"><title>選手一覧へ移動</title><meta http-equiv="refresh" content="0;url=/players/#formation"><link rel="canonical" href="/players/"><a href="/players/#formation">フォーメーションへ</a></html>',
        })
        this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap() })
      },
    },
  }
}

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
    appType: 'mpa',
    plugins: [
      staticPages(listId ? `https://x.com/i/lists/${listId}` : ''),
      command === 'build' && containerId?.trim() && tagManager(containerId.trim()),
    ],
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
