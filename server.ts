import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { getDb, UPLOADS_DIR, getPublicSettings, formatProductForClient, type ProductRow } from './server/db.ts';
import { createApiRouter } from './server/routes.ts';

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  // Initialize SQLite database & seed data on startup
  const db = getDb();

  app.set('trust proxy', true);
  app.use(express.json({ limit: '30mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Block direct access to private storage paths (files, sqlite db)
  app.use('/storage/files', (_req, res) => {
    res.status(403).json({ ok: false, error: 'Direct access to private storage is forbidden.' });
  });
  app.use('/storage/data', (_req, res) => {
    res.status(403).json({ ok: false, error: 'Direct access to database storage is forbidden.' });
  });

  // Serve safe uploaded cover images
  app.use(
    '/uploads',
    express.static(UPLOADS_DIR, {
      fallthrough: true,
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Cache-Control', 'public, max-age=86400');
      },
    })
  );

  // SEO robots.txt
  app.get('/robots.txt', (_req, res) => {
    res.type('text/plain').send(
      [
        'User-agent: *',
        'Disallow: /admin',
        'Disallow: /api/',
        'Disallow: /pro-app',
        'Disallow: /storage/',
        'Allow: /',
        'Sitemap: /sitemap.xml',
      ].join('\n')
    );
  });

  // Dynamic SEO sitemap.xml
  app.get('/sitemap.xml', (_req, res) => {
    const settings = getPublicSettings(db);
    const base = (settings.site_url || 'https://YOUR-DOMAIN.com').replace(/\/+$/, '');
    const products = db
      .prepare('SELECT id, created_at FROM products WHERE enabled = 1')
      .all() as Array<{ id: string; created_at: string }>;
    const staticRoutes = [
      '/',
      '/shop',
      '/pro',
      '/journal',
      '/calculators',
      '/learning',
      '/about',
      '/faq',
      '/contact',
      '/privacy',
      '/terms',
      '/refund',
    ];
    const urls = [
      ...staticRoutes.map((r) => `<url><loc>${base}${r}</loc><changefreq>weekly</changefreq></url>`),
      ...products.map(
        (p) => `<url><loc>${base}/product/${encodeURIComponent(p.id)}</loc><changefreq>weekly</changefreq></url>`
      ),
    ];
    res
      .type('application/xml')
      .send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`);
  });

  // PWA Manifest for NAYMUL TRADE PRO
  app.get('/manifest.json', (_req, res) => {
    res.json({
      name: 'NAYMUL TRADE PRO',
      short_name: 'NAYMUL PRO',
      description: 'Trading journal, analytics dashboard, calendar, and risk calculators.',
      start_url: '/pro-app',
      display: 'standalone',
      background_color: '#061015',
      theme_color: '#35d6a1',
      icons: [
        {
          src: '/api/pwa-icon.svg',
          sizes: 'any',
          type: 'image/svg+xml',
          purpose: 'any maskable',
        },
      ],
    });
  });

  app.get('/api/pwa-icon.svg', (_req, res) => {
    res.type('image/svg+xml').send(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
        <rect width="128" height="128" rx="28" fill="#061015"/>
        <rect x="6" y="6" width="116" height="116" rx="24" fill="none" stroke="#35d6a1" stroke-opacity="0.35" stroke-width="3"/>
        <text x="64" y="78" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="52" fill="#e6b65a">NT</text>
      </svg>`
    );
  });

  // Network-first Service Worker so revoked keys are noticed when online
  app.get('/sw.js', (_req, res) => {
    res.type('application/javascript').send(`
      const CACHE = 'naymul-pro-v1';
      self.addEventListener('install', () => self.skipWaiting());
      self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
      self.addEventListener('fetch', (e) => {
        if (e.request.method !== 'GET' || e.request.url.includes('/api/')) return;
        e.respondWith(
          fetch(e.request)
            .then((res) => {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
              return res;
            })
            .catch(() => caches.match(e.request))
        );
      });
    `);
  });

  // Mount API routes
  app.use('/api', createApiRouter());

  // Legacy catalog.js helper endpoint (in case requested)
  app.get('/api/catalog.js', (_req, res) => {
    const settings = getPublicSettings(db);
    const rows = db.prepare('SELECT * FROM products WHERE enabled = 1 ORDER BY sort_order ASC').all() as unknown as ProductRow[];
    const products = rows.map((r) => formatProductForClient(r, settings));
    res
      .type('application/javascript')
      .send(`window.NT_SETTINGS=${JSON.stringify(settings)};window.NT_PRODUCTS=${JSON.stringify(products)};`);
  });

  // Vite dev middleware or production static dist serving
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(process.cwd(), 'dist'));
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NAYMUL TRADE server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
