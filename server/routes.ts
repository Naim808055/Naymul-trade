import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  getDb,
  getAllSettings,
  getPublicSettings,
  formatProductForClient,
  FILES_DIR,
  UPLOADS_DIR,
  ROOT_DIR,
  type ProductRow,
} from './db.ts';
import {
  hashPassword,
  verifyPassword,
  timingSafeEqualStr,
  signAdminToken,
  verifyAdminToken,
  generateSessionToken,
  sha256Hex,
  generateLicenseKey,
  generateOrderId,
  resolveSafePath,
  checkRateLimit,
  sendOwnerAlert,
} from './security.ts';

function getClientIp(req: Request): string {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.length > 0) {
    return xff.split(',')[0].trim().slice(0, 64);
  }
  return (req.ip || 'unknown').slice(0, 64);
}

function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie;
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

function getLicenseToken(req: Request): string {
  const headerToken = req.headers['x-license-token'];
  if (typeof headerToken === 'string' && headerToken.trim().length > 10) {
    return headerToken.trim();
  }
  const cookies = parseCookies(req);
  return cookies.nt_license_session || '';
}

function setLicenseCookie(res: Response, token: string): void {
  res.setHeader(
    'Set-Cookie',
    `nt_license_session=${encodeURIComponent(token)}; Path=/; Max-Age=${60 * 60 * 24 * 60}; HttpOnly; Secure; SameSite=None; Partitioned`
  );
}

function clearLicenseCookie(res: Response): void {
  res.setHeader(
    'Set-Cookie',
    'nt_license_session=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None; Partitioned'
  );
}

function normalizePhone(phone: string): string {
  return phone.replace(/[^0-9]/g, '');
}

function phonesMatch(a: string, b: string): boolean {
  const na = normalizePhone(a);
  const nb = normalizePhone(b);
  if (na.length < 6 || nb.length < 6) return false;
  return na === nb || na.endsWith(nb.slice(-8)) || nb.endsWith(na.slice(-8));
}

interface LicenseContext {
  keyId: number;
  licenseKey: string;
  customerName: string;
  phone: string;
  email: string;
  maxDevices: number;
  entitledProductIds: string[];
  hasPro: boolean;
  tokenHash: string;
}

function resolveActiveLicense(req: Request): { ctx?: LicenseContext; error?: string; code?: number } {
  const rawToken = getLicenseToken(req);
  if (!rawToken) {
    return { error: 'No active license session. Enter your license key to unlock access.', code: 401 };
  }
  const tokenHash = sha256Hex(rawToken);
  const db = getDb();

  const session = db
    .prepare(
      `SELECT s.token_hash, s.key_id, k.license_key, k.status, k.name, k.phone, k.email, k.products, k.max_devices
       FROM key_sessions s
       JOIN license_keys k ON k.id = s.key_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash) as
    | {
        token_hash: string;
        key_id: number;
        license_key: string;
        status: string;
        name: string;
        phone: string;
        email: string;
        products: string;
        max_devices: number;
      }
    | undefined;

  if (!session) {
    return { error: 'Session expired or device reset by admin. Please enter your license key again.', code: 401 };
  }
  if (session.status !== 'active') {
    return { error: 'This license key has been revoked or deactivated. Contact support for help.', code: 403 };
  }

  db.prepare('UPDATE key_sessions SET last_seen = ? WHERE token_hash = ?').run(
    new Date().toISOString(),
    tokenHash
  );

  let directIds: string[] = [];
  try {
    directIds = JSON.parse(session.products || '[]');
  } catch {
    directIds = [];
  }

  const allProducts = db.prepare('SELECT * FROM products').all() as unknown as ProductRow[];
  const productMap = new Map<string, ProductRow>();
  for (const p of allProducts) productMap.set(p.id, p);

  const entitledSet = new Set<string>();
  for (const pid of directIds) {
    entitledSet.add(pid);
    const prod = productMap.get(pid);
    if (prod) {
      try {
        const inc = JSON.parse(prod.included_ids || '[]') as string[];
        for (const subId of inc) entitledSet.add(subId);
      } catch {
        // ignore invalid json
      }
    }
  }

  const entitledProductIds = Array.from(entitledSet);
  const hasPro = entitledProductIds.some((id) => productMap.get(id)?.type === 'pro');

  return {
    ctx: {
      keyId: session.key_id,
      licenseKey: session.license_key,
      customerName: session.name,
      phone: session.phone,
      email: session.email,
      maxDevices: session.max_devices,
      entitledProductIds,
      hasPro,
      tokenHash,
    },
  };
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ ok: false, error: 'Admin authentication required.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const payload = verifyAdminToken(token);
  if (!payload) {
    res.status(401).json({ ok: false, error: 'Invalid or expired admin session.' });
    return;
  }
  (req as Request & { adminUser?: { sub: string; username: string } }).adminUser = payload;
  next();
}

function issueKeyForOrder(
  orderId: string,
  name: string,
  phone: string,
  email: string,
  productIds: string[],
  maxDevices: number
): { keyId: number; licenseKey: string } {
  const db = getDb();
  const now = new Date().toISOString();
  const productsJson = JSON.stringify(productIds);

  // Use an unused imported key if available
  const unused = db
    .prepare("SELECT id, license_key FROM license_keys WHERE status = 'unused' AND (order_id IS NULL OR order_id = '') ORDER BY id ASC LIMIT 1")
    .get() as { id: number; license_key: string } | undefined;

  if (unused) {
    db.prepare(
      `UPDATE license_keys
       SET status = 'active', order_id = ?, name = ?, phone = ?, email = ?, products = ?, max_devices = ?, first_used = NULL
       WHERE id = ?`
    ).run(orderId, name, phone, email, productsJson, maxDevices, unused.id);
    // Keep as 'unused' until first activation OR active immediately? Prompt says:
    // "unused|active|revoked" -> if unused stock is assigned to order, mark 'unused' until customer activates OR 'active' so it works immediately!
    // Marking 'unused' lets first activation set first_used and flip to 'active', while also allowing immediate activation.
    db.prepare("UPDATE license_keys SET status = 'unused' WHERE id = ?").run(unused.id);
    return { keyId: unused.id, licenseKey: unused.license_key };
  }

  let licenseKey = generateLicenseKey();
  while (db.prepare('SELECT 1 FROM license_keys WHERE license_key = ?').get(licenseKey)) {
    licenseKey = generateLicenseKey();
  }

  const info = db
    .prepare(
      `INSERT INTO license_keys (
        license_key, status, order_id, name, phone, email, products, max_devices, note, created_at
      ) VALUES (?, 'unused', ?, ?, ?, ?, ?, ?, '', ?)`
    )
    .run(licenseKey, orderId, name, phone, email, productsJson, maxDevices, now);

  return { keyId: Number(info.lastInsertRowid), licenseKey };
}

export function createApiRouter(): express.Router {
  const router = express.Router();

  // ---------------- PUBLIC BOOTSTRAP & CATALOG ----------------
  router.get('/bootstrap', (_req, res) => {
    const db = getDb();
    const settings = getPublicSettings(db);
    const rows = db
      .prepare('SELECT * FROM products WHERE enabled = 1 ORDER BY sort_order ASC, created_at ASC')
      .all() as unknown as ProductRow[];
    const products = rows.map((r) => formatProductForClient(r, settings));

    const reviews = db
      .prepare(
        "SELECT id, product_id, author_name, author_role, rating, title, body, verified, featured, helpful_count, created_at FROM reviews WHERE status = 'approved' ORDER BY featured DESC, helpful_count DESC, id DESC LIMIT 20"
      )
      .all();

    const stats = db
      .prepare(
        "SELECT COUNT(*) as total, COALESCE(AVG(rating), 5) as avg_rating FROM reviews WHERE status = 'approved'"
      )
      .get() as { total: number; avg_rating: number };

    res.json({
      ok: true,
      settings,
      products,
      reviews,
      reviewStats: {
        total: stats.total,
        avgRating: Number((stats.avg_rating || 5).toFixed(2)),
      },
    });
  });

  router.get('/products/:id', (req, res) => {
    const db = getDb();
    const settings = getPublicSettings(db);
    const row = db
      .prepare('SELECT * FROM products WHERE id = ? AND enabled = 1')
      .get(req.params.id) as unknown as ProductRow | undefined;

    if (!row) {
      res.status(404).json({ ok: false, error: 'Product not found.' });
      return;
    }

    const product = formatProductForClient(row, settings);
    const includedProducts: ReturnType<typeof formatProductForClient>[] = [];
    if (product.included_ids.length > 0) {
      const allRows = db.prepare('SELECT * FROM products').all() as unknown as ProductRow[];
      const map = new Map(allRows.map((p) => [p.id, p]));
      for (const sid of product.included_ids) {
        const sub = map.get(sid);
        if (sub) includedProducts.push(formatProductForClient(sub, settings));
      }
    }

    const reviews = db
      .prepare(
        "SELECT id, product_id, author_name, author_role, rating, title, body, verified, featured, helpful_count, created_at FROM reviews WHERE status = 'approved' AND product_id = ? ORDER BY verified DESC, helpful_count DESC, id DESC"
      )
      .all(product.id);

    res.json({ ok: true, product, includedProducts, reviews });
  });

  // ---------------- ORDERS ----------------
  router.post('/orders', async (req, res) => {
    const db = getDb();
    const ip = getClientIp(req);
    if (!checkRateLimit(db, 'order_create', ip, 15, 600)) {
      res.status(429).json({ ok: false, error: 'Too many order submissions. Please wait a few minutes.' });
      return;
    }

    const { name, phone, email, items, currency, method, trx, sender, acceptedTerms } = req.body || {};
    const cleanName = String(name || '').trim();
    const cleanPhone = String(phone || '').trim();
    const cleanEmail = String(email || '').trim();
    const cleanMethod = String(method || '').trim();
    const cleanTrx = String(trx || '').trim().toUpperCase();
    const cleanSender = String(sender || '').trim();
    const cleanCurrency = currency === 'USD' ? 'USD' : 'BDT';

    if (cleanName.length < 2 || cleanPhone.length < 6) {
      res.status(400).json({ ok: false, error: 'Please provide your full name and valid WhatsApp/phone number.' });
      return;
    }
    if (!cleanMethod) {
      res.status(400).json({ ok: false, error: 'Please select a payment method.' });
      return;
    }
    if (!cleanTrx || cleanTrx.length < 4) {
      res.status(400).json({ ok: false, error: 'Please enter a valid Transaction ID (TrxID).' });
      return;
    }
    if (!acceptedTerms) {
      res.status(400).json({ ok: false, error: 'Please confirm that these are educational digital materials.' });
      return;
    }
    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ ok: false, error: 'Your cart is empty.' });
      return;
    }

    // Reject duplicate TrxID
    const dup = db.prepare('SELECT id FROM orders WHERE UPPER(trx) = ?').get(cleanTrx);
    if (dup) {
      res.status(409).json({
        ok: false,
        error: 'This Transaction ID has already been submitted. Check your order status or contact support.',
      });
      return;
    }

    const settings = getAllSettings(db);
    const rate = Math.max(1, Number(settings.usd_bdt_rate) || 122);
    const uniqueIds = Array.from(new Set(items.map((x: unknown) => String(x))));

    const validProducts: ReturnType<typeof formatProductForClient>[] = [];
    for (const pid of uniqueIds) {
      const row = db
        .prepare('SELECT * FROM products WHERE id = ? AND enabled = 1')
        .get(pid) as unknown as ProductRow | undefined;
      if (!row) {
        res.status(400).json({ ok: false, error: `Invalid or unavailable product: ${pid}` });
        return;
      }
      validProducts.push(formatProductForClient(row, settings));
    }

    // Server-side authoritative total calculation
    const totalBdt = validProducts.reduce((sum, p) => sum + p.effective_bdt, 0);
    const totalUsd = Number((totalBdt / rate).toFixed(2));
    const amountText =
      cleanCurrency === 'USD'
        ? `$${totalUsd.toFixed(2)} (৳${totalBdt.toLocaleString('en-US')})`
        : `৳${totalBdt.toLocaleString('en-US')}`;

    let orderId = generateOrderId();
    while (db.prepare('SELECT 1 FROM orders WHERE id = ?').get(orderId)) {
      orderId = generateOrderId();
    }

    const now = new Date().toISOString();
    const itemsSummary = validProducts.map((p) => ({
      id: p.id,
      name: p.name,
      price_bdt: p.effective_bdt,
    }));

    db.prepare(
      `INSERT INTO orders (
        id, created_at, name, phone, email, items, total_bdt, currency, amount_text, method, trx, sender, status, ip
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`
    ).run(
      orderId,
      now,
      cleanName,
      cleanPhone,
      cleanEmail,
      JSON.stringify(itemsSummary),
      totalBdt,
      cleanCurrency,
      amountText,
      cleanMethod,
      cleanTrx,
      cleanSender,
      ip
    );

    const itemNames = validProducts.map((p) => p.name).join(', ');
    const alertMsg = `New Order ${orderId}\nCustomer: ${cleanName} (${cleanPhone})\nItems: ${itemNames}\nAmount: ${amountText}\nMethod: ${cleanMethod} | TrxID: ${cleanTrx}`;
    void sendOwnerAlert(settings, alertMsg);

    res.status(201).json({
      ok: true,
      order: {
        id: orderId,
        status: 'pending',
        amount_text: amountText,
        total_bdt: totalBdt,
        method: cleanMethod,
        trx: cleanTrx,
        items: itemsSummary,
        created_at: now,
      },
    });
  });

  router.get('/orders/status', (req, res) => {
    const db = getDb();
    const ip = getClientIp(req);
    if (!checkRateLimit(db, 'order_lookup', ip, 30, 600)) {
      res.status(429).json({ ok: false, error: 'Too many status checks. Please try again in a few minutes.' });
      return;
    }

    const id = String(req.query.id || '').trim().toUpperCase();
    const phone = String(req.query.phone || '').trim();
    if (!id || !phone) {
      res.status(400).json({ ok: false, error: 'Order ID and phone number are required.' });
      return;
    }

    const order = db.prepare('SELECT * FROM orders WHERE UPPER(id) = ?').get(id) as
      | {
          id: string;
          created_at: string;
          name: string;
          phone: string;
          items: string;
          total_bdt: number;
          amount_text: string;
          method: string;
          trx: string;
          status: string;
          key_id: number | null;
          note: string;
          decided_at: string | null;
        }
      | undefined;

    if (!order || !phonesMatch(order.phone, phone)) {
      res.status(404).json({ ok: false, error: 'No matching order found for that Order ID and phone number.' });
      return;
    }

    const settings = getAllSettings(db);
    let licenseKey: string | null = null;
    if (order.status === 'approved' && order.key_id && settings.show_key_on_order_page === '1') {
      const keyRow = db.prepare('SELECT license_key, status FROM license_keys WHERE id = ?').get(order.key_id) as
        | { license_key: string; status: string }
        | undefined;
      if (keyRow && keyRow.status !== 'revoked') {
        licenseKey = keyRow.license_key;
      }
    }

    let items: unknown[] = [];
    try { items = JSON.parse(order.items || '[]'); } catch { items = []; }

    res.json({
      ok: true,
      order: {
        id: order.id,
        created_at: order.created_at,
        name: order.name,
        items,
        total_bdt: order.total_bdt,
        amount_text: order.amount_text,
        method: order.method,
        trx: order.trx,
        status: order.status,
        note: order.note,
        decided_at: order.decided_at,
        license_key: licenseKey,
      },
    });
  });

  // ---------------- LICENSE ACTIVATION & LIBRARY ----------------
  router.post('/license/activate', (req, res) => {
    const db = getDb();
    const ip = getClientIp(req);
    if (!checkRateLimit(db, 'key_redeem', ip, 15, 600)) {
      res.status(429).json({ ok: false, error: 'Too many activation attempts. Please wait a few minutes.' });
      return;
    }

    const rawKey = String(req.body?.key || '').trim().toUpperCase();
    if (!/^NTP-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(rawKey)) {
      res.status(400).json({ ok: false, error: 'Invalid key format. Keys look like NTP-XXXX-XXXX-XXXX.' });
      return;
    }

    const keyRow = db.prepare('SELECT * FROM license_keys WHERE license_key = ?').get(rawKey) as
      | {
          id: number;
          license_key: string;
          status: string;
          name: string;
          phone: string;
          email: string;
          products: string;
          max_devices: number;
          first_used: string | null;
        }
      | undefined;

    if (!keyRow) {
      res.status(404).json({ ok: false, error: 'License key not found. Please verify the characters carefully.' });
      return;
    }

    if (keyRow.status === 'revoked') {
      res.status(403).json({
        ok: false,
        error: 'This license key has been revoked. Contact support on WhatsApp if you need assistance.',
      });
      return;
    }

    const now = new Date().toISOString();
    const ua = String(req.headers['user-agent'] || '').slice(0, 220);

    // Check if current client already has a valid session for this key
    const existingRaw = getLicenseToken(req);
    let activeTokenRaw = '';
    if (existingRaw) {
      const existingHash = sha256Hex(existingRaw);
      const existingSess = db
        .prepare('SELECT token_hash FROM key_sessions WHERE token_hash = ? AND key_id = ?')
        .get(existingHash, keyRow.id);
      if (existingSess) {
        activeTokenRaw = existingRaw;
        db.prepare('UPDATE key_sessions SET last_seen = ?, ip = ?, ua = ? WHERE token_hash = ?').run(
          now,
          ip,
          ua,
          existingHash
        );
      }
    }

    if (!activeTokenRaw) {
      const countRow = db
        .prepare('SELECT COUNT(*) as cnt FROM key_sessions WHERE key_id = ?')
        .get(keyRow.id) as { cnt: number };

      if (countRow.cnt >= keyRow.max_devices) {
        res.status(403).json({
          ok: false,
          error: `Device limit reached (${countRow.cnt}/${keyRow.max_devices} devices active). Sign out on another device or request a device reset from support.`,
        });
        return;
      }

      const { raw, hash } = generateSessionToken();
      activeTokenRaw = raw;
      db.prepare(
        'INSERT INTO key_sessions (token_hash, key_id, ua, ip, created_at, last_seen) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(hash, keyRow.id, ua, ip, now, now);
    }

    if (keyRow.status === 'unused') {
      db.prepare("UPDATE license_keys SET status = 'active', first_used = ?, last_used = ? WHERE id = ?").run(
        now,
        now,
        keyRow.id
      );
      const settings = getAllSettings(db);
      void sendOwnerAlert(
        settings,
        `License Key Activated: ${keyRow.license_key} (${keyRow.name || keyRow.phone || 'Customer'})`
      );
    } else {
      db.prepare('UPDATE license_keys SET last_used = ? WHERE id = ?').run(now, keyRow.id);
    }

    setLicenseCookie(res, activeTokenRaw);

    // Build response using same resolution logic
    let directIds: string[] = [];
    try { directIds = JSON.parse(keyRow.products || '[]'); } catch { directIds = []; }

    const settings = getPublicSettings(db);
    const allProducts = db.prepare('SELECT * FROM products ORDER BY sort_order ASC').all() as unknown as ProductRow[];
    const map = new Map(allProducts.map((p) => [p.id, p]));
    const entitledSet = new Set<string>();
    for (const pid of directIds) {
      entitledSet.add(pid);
      const p = map.get(pid);
      if (p) {
        try {
          for (const sub of JSON.parse(p.included_ids || '[]') as string[]) entitledSet.add(sub);
        } catch {
          // ignore
        }
      }
    }

    const library = Array.from(entitledSet)
      .map((id) => map.get(id))
      .filter((p): p is ProductRow => Boolean(p))
      .map((p) => formatProductForClient(p, settings));

    const hasPro = library.some((p) => p.type === 'pro');
    const devicesUsed = (
      db.prepare('SELECT COUNT(*) as cnt FROM key_sessions WHERE key_id = ?').get(keyRow.id) as { cnt: number }
    ).cnt;

    res.json({
      ok: true,
      sessionToken: activeTokenRaw,
      customerName: keyRow.name || 'Premium Trader',
      licenseKey: keyRow.license_key,
      hasPro,
      devicesUsed,
      maxDevices: keyRow.max_devices,
      library,
    });
  });

  router.get('/license/me', (req, res) => {
    const resolved = resolveActiveLicense(req);
    if (!resolved.ctx) {
      if (resolved.code === 403 || resolved.code === 401) {
        clearLicenseCookie(res);
      }
      res.status(resolved.code || 401).json({ ok: false, authenticated: false, error: resolved.error });
      return;
    }

    const db = getDb();
    const settings = getPublicSettings(db);
    const allProducts = db.prepare('SELECT * FROM products ORDER BY sort_order ASC').all() as unknown as ProductRow[];
    const map = new Map(allProducts.map((p) => [p.id, p]));

    const library = resolved.ctx.entitledProductIds
      .map((id) => map.get(id))
      .filter((p): p is ProductRow => Boolean(p))
      .map((p) => formatProductForClient(p, settings));

    const devicesUsed = (
      db.prepare('SELECT COUNT(*) as cnt FROM key_sessions WHERE key_id = ?').get(resolved.ctx.keyId) as { cnt: number }
    ).cnt;

    const dlRows = db
      .prepare('SELECT product_id, COUNT(*) as cnt FROM downloads WHERE key_id = ? GROUP BY product_id')
      .all(resolved.ctx.keyId) as Array<{ product_id: string; cnt: number }>;
    const downloadCounts: Record<string, number> = {};
    for (const r of dlRows) downloadCounts[r.product_id] = r.cnt;

    res.json({
      ok: true,
      authenticated: true,
      customerName: resolved.ctx.customerName || 'Premium Trader',
      licenseKey: resolved.ctx.licenseKey,
      hasPro: resolved.ctx.hasPro,
      devicesUsed,
      maxDevices: resolved.ctx.maxDevices,
      maxDownloads: Number(settings.max_downloads || 10),
      downloadCounts,
      library,
    });
  });

  router.post('/license/signout', (req, res) => {
    const rawToken = getLicenseToken(req);
    if (rawToken) {
      const db = getDb();
      db.prepare('DELETE FROM key_sessions WHERE token_hash = ?').run(sha256Hex(rawToken));
    }
    clearLicenseCookie(res);
    res.json({ ok: true });
  });

  // ---------------- SECURE FILE DOWNLOAD WITH RANGE SUPPORT ----------------
  router.get('/download/:productId', (req, res) => {
    const resolved = resolveActiveLicense(req);
    if (!resolved.ctx) {
      res.status(resolved.code || 401).json({ ok: false, error: resolved.error });
      return;
    }

    const productId = String(req.params.productId || '');
    if (!resolved.ctx.entitledProductIds.includes(productId)) {
      res.status(403).json({ ok: false, error: 'Your license key does not include access to this product.' });
      return;
    }

    const db = getDb();
    const prod = db.prepare('SELECT * FROM products WHERE id = ?').get(productId) as unknown as ProductRow | undefined;
    if (!prod || !prod.file_name) {
      res.status(404).json({ ok: false, error: 'No downloadable file is attached to this product.' });
      return;
    }

    const settings = getAllSettings(db);
    const maxDl = Number(settings.max_downloads || 0);
    if (maxDl > 0) {
      const cntRow = db
        .prepare('SELECT COUNT(*) as cnt FROM downloads WHERE key_id = ? AND product_id = ?')
        .get(resolved.ctx.keyId, productId) as { cnt: number };
      if (cntRow.cnt >= maxDl && !req.headers.range) {
        res.status(403).json({
          ok: false,
          error: `Download limit (${maxDl}) reached for this file. Contact support if you need additional downloads.`,
        });
        return;
      }
    }

    const safeFilePath = resolveSafePath(FILES_DIR, prod.file_name);
    if (!safeFilePath || !fs.existsSync(safeFilePath)) {
      res.status(404).json({ ok: false, error: 'Protected file missing from private storage.' });
      return;
    }

    const stat = fs.statSync(safeFilePath);
    const totalSize = stat.size;
    const downloadName = (prod.file_original_name || prod.file_name).replace(/[^a-zA-Z0-9._-]/g, '_');

    // Only log initial download (or non-subsequent range)
    const rangeHeader = req.headers.range;
    if (!rangeHeader || rangeHeader.startsWith('bytes=0-')) {
      db.prepare('INSERT INTO downloads (key_id, product_id, ip, downloaded_at) VALUES (?, ?, ?, ?)').run(
        resolved.ctx.keyId,
        productId,
        getClientIp(req),
        new Date().toISOString()
      );
    }

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'no-store');

    if (rangeHeader) {
      const match = /bytes=(\d+)-(\d*)/.exec(rangeHeader);
      if (!match) {
        res.status(416).setHeader('Content-Range', `bytes */${totalSize}`).end();
        return;
      }
      const start = parseInt(match[1], 10);
      const end = match[2] ? Math.min(parseInt(match[2], 10), totalSize - 1) : totalSize - 1;
      if (start >= totalSize || end < start) {
        res.status(416).setHeader('Content-Range', `bytes */${totalSize}`).end();
        return;
      }
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${totalSize}`);
      res.setHeader('Content-Length', String(end - start + 1));
      fs.createReadStream(safeFilePath, { start, end }).pipe(res);
      return;
    }

    res.setHeader('Content-Length', String(totalSize));
    fs.createReadStream(safeFilePath).pipe(res);
  });

  // ---------------- GATED PRO APP WORKSPACE ----------------
  router.get('/pro/workspace', (req, res) => {
    const resolved = resolveActiveLicense(req);
    if (!resolved.ctx) {
      res.status(resolved.code || 401).json({ ok: false, error: resolved.error });
      return;
    }
    if (!resolved.ctx.hasPro) {
      res.status(403).json({
        ok: false,
        error: 'Your active license key does not include NAYMUL TRADE PRO.',
      });
      return;
    }

    const db = getDb();
    const row = db
      .prepare('SELECT trades_json, notes_json, settings_json, updated_at FROM pro_workspace_data WHERE key_id = ?')
      .get(resolved.ctx.keyId) as
      | { trades_json: string; notes_json: string; settings_json: string; updated_at: string }
      | undefined;

    let trades = [];
    let notes = [];
    let workspaceSettings = { startingBalance: 10000, activeJournal: 'Main Account', theme: 'dark' };
    if (row) {
      try { trades = JSON.parse(row.trades_json); } catch { trades = []; }
      try { notes = JSON.parse(row.notes_json); } catch { notes = []; }
      try { workspaceSettings = { ...workspaceSettings, ...JSON.parse(row.settings_json) }; } catch { /* ignore */ }
    }

    res.json({
      ok: true,
      customerName: resolved.ctx.customerName,
      licenseKey: resolved.ctx.licenseKey,
      trades,
      notes,
      workspaceSettings,
      updatedAt: row?.updated_at || null,
    });
  });

  router.put('/pro/workspace', (req, res) => {
    const resolved = resolveActiveLicense(req);
    if (!resolved.ctx) {
      res.status(resolved.code || 401).json({ ok: false, error: resolved.error });
      return;
    }
    if (!resolved.ctx.hasPro) {
      res.status(403).json({ ok: false, error: 'PRO license required to save workspace.' });
      return;
    }

    const { trades, notes, workspaceSettings } = req.body || {};
    const db = getDb();
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO pro_workspace_data (key_id, trades_json, notes_json, settings_json, updated_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(key_id) DO UPDATE SET
         trades_json = excluded.trades_json,
         notes_json = excluded.notes_json,
         settings_json = excluded.settings_json,
         updated_at = excluded.updated_at`
    ).run(
      resolved.ctx.keyId,
      JSON.stringify(Array.isArray(trades) ? trades.slice(0, 2000) : []),
      JSON.stringify(Array.isArray(notes) ? notes.slice(0, 500) : []),
      JSON.stringify(workspaceSettings && typeof workspaceSettings === 'object' ? workspaceSettings : {}),
      now
    );

    res.json({ ok: true, updatedAt: now });
  });

  // ---------------- CUSTOMER REVIEWS ----------------
  router.get('/reviews', (req, res) => {
    const db = getDb();
    const productId = String(req.query.product_id || '').trim();
    const rows = productId
      ? db
          .prepare(
            "SELECT id, product_id, author_name, author_role, rating, title, body, verified, featured, helpful_count, created_at FROM reviews WHERE status = 'approved' AND product_id = ? ORDER BY verified DESC, featured DESC, helpful_count DESC, id DESC"
          )
          .all(productId)
      : db
          .prepare(
            "SELECT id, product_id, author_name, author_role, rating, title, body, verified, featured, helpful_count, created_at FROM reviews WHERE status = 'approved' ORDER BY featured DESC, verified DESC, helpful_count DESC, id DESC LIMIT 50"
          )
          .all();
    res.json({ ok: true, reviews: rows });
  });

  router.post('/reviews', (req, res) => {
    const db = getDb();
    const ip = getClientIp(req);
    if (!checkRateLimit(db, 'review_submit', ip, 10, 3600)) {
      res.status(429).json({ ok: false, error: 'Too many review submissions. Please try again later.' });
      return;
    }

    const { productId, authorName, authorRole, rating, title, body } = req.body || {};
    const cleanProductId = String(productId || 'pro').trim();
    const cleanName = String(authorName || '').trim();
    const cleanRole = String(authorRole || 'Trader').trim().slice(0, 80);
    const cleanTitle = String(title || '').trim().slice(0, 120);
    const cleanBody = String(body || '').trim().slice(0, 1000);
    const numRating = Math.min(5, Math.max(1, Math.round(Number(rating) || 5)));

    if (cleanName.length < 2 || cleanTitle.length < 3 || cleanBody.length < 10) {
      res.status(400).json({ ok: false, error: 'Please fill in your name, review headline, and at least 10 characters.' });
      return;
    }

    const resolved = resolveActiveLicense(req);
    const isVerified = Boolean(resolved.ctx && resolved.ctx.entitledProductIds.includes(cleanProductId));
    const status = isVerified ? 'approved' : 'pending';
    const now = new Date().toISOString();

    const info = db
      .prepare(
        `INSERT INTO reviews (
          product_id, author_name, author_role, rating, title, body, verified, license_key_id, featured, status, helpful_count, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 0, ?)`
      )
      .run(
        cleanProductId,
        cleanName,
        cleanRole,
        numRating,
        cleanTitle,
        cleanBody,
        isVerified ? 1 : 0,
        resolved.ctx?.keyId || null,
        status,
        now
      );

    res.status(201).json({
      ok: true,
      verified: isVerified,
      status,
      id: Number(info.lastInsertRowid),
      message: isVerified
        ? 'Verified review published immediately!'
        : 'Thank you! Your review has been submitted for approval.',
    });
  });

  router.post('/reviews/:id/helpful', (req, res) => {
    const db = getDb();
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      res.status(400).json({ ok: false, error: 'Invalid review ID.' });
      return;
    }
    db.prepare("UPDATE reviews SET helpful_count = helpful_count + 1 WHERE id = ? AND status = 'approved'").run(id);
    const updated = db.prepare('SELECT helpful_count FROM reviews WHERE id = ?').get(id) as
      | { helpful_count: number }
      | undefined;
    res.json({ ok: true, helpful_count: updated?.helpful_count ?? 0 });
  });

  // ---------------- OPTIONAL PAYMENT GATEWAY WEBHOOK ----------------
  router.post('/webhook/gateway', (req, res) => {
    const db = getDb();
    const settings = getAllSettings(db);
    const configuredSecret = (settings.webhook_secret || '').trim();
    const suppliedSecret = String(req.body?.secret || req.headers['x-webhook-secret'] || '').trim();

    if (!configuredSecret || !suppliedSecret || !timingSafeEqualStr(configuredSecret, suppliedSecret)) {
      res.status(401).json({ ok: false, error: 'Invalid webhook secret.' });
      return;
    }

    const orderId = String(req.body?.order_id || '').trim().toUpperCase();
    const order = db.prepare('SELECT * FROM orders WHERE UPPER(id) = ?').get(orderId) as
      | {
          id: string;
          name: string;
          phone: string;
          email: string;
          items: string;
          status: string;
        }
      | undefined;

    if (!order) {
      res.status(404).json({ ok: false, error: 'Order not found.' });
      return;
    }
    if (order.status === 'approved') {
      res.json({ ok: true, alreadyApproved: true });
      return;
    }

    let items: Array<{ id: string }> = [];
    try { items = JSON.parse(order.items || '[]'); } catch { items = []; }
    const productIds = items.map((i) => i.id);
    const maxDevices = Math.max(1, Number(settings.max_devices) || 3);
    const { keyId, licenseKey } = issueKeyForOrder(order.id, order.name, order.phone, order.email, productIds, maxDevices);

    db.prepare("UPDATE orders SET status = 'approved', key_id = ?, decided_at = ? WHERE id = ?").run(
      keyId,
      new Date().toISOString(),
      order.id
    );

    res.json({ ok: true, orderId: order.id, licenseKey });
  });

  // ---------------- ADMIN AUTH & SETUP ----------------
  router.get('/admin/auth-state', (req, res) => {
    const db = getDb();
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    const adminCount = (db.prepare('SELECT COUNT(*) as cnt FROM admin_users').get() as { cnt: number }).cnt;

    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const verified = token ? verifyAdminToken(token) : null;

    res.json({
      ok: true,
      needsSetup: !envPasscode && adminCount === 0,
      envOverride: Boolean(envPasscode),
      authenticated: Boolean(verified),
      username: verified?.username || null,
    });
  });

  router.post('/admin/setup', (req, res) => {
    const db = getDb();
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPasscode) {
      res.status(403).json({ ok: false, error: 'Admin passcode is configured via server environment.' });
      return;
    }

    const adminCount = (db.prepare('SELECT COUNT(*) as cnt FROM admin_users').get() as { cnt: number }).cnt;
    if (adminCount > 0) {
      res.status(409).json({ ok: false, error: 'Admin account is already set up. Please log in.' });
      return;
    }

    const username = String(req.body?.username || '').trim();
    const password = String(req.body?.password || '');
    const whatsapp = String(req.body?.whatsapp || '').trim();

    if (username.length < 3) {
      res.status(400).json({ ok: false, error: 'Username must be at least 3 characters.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ ok: false, error: 'Choose a strong password (at least 8 characters).' });
      return;
    }

    const passHash = hashPassword(password);
    const now = new Date().toISOString();
    db.prepare('INSERT INTO admin_users (username, password_hash, whatsapp, created_at) VALUES (?, ?, ?, ?)').run(
      username,
      passHash,
      whatsapp,
      now
    );

    if (whatsapp) {
      db.prepare("INSERT OR REPLACE INTO settings (k, v) VALUES ('whatsapp', ?)").run(whatsapp.replace(/[^0-9]/g, ''));
    }

    const token = signAdminToken({ sub: '1', username, exp: Date.now() + 1000 * 60 * 60 * 12 });
    res.status(201).json({ ok: true, token, username });
  });

  router.post('/admin/login', (req, res) => {
    const db = getDb();
    const ip = getClientIp(req);
    if (!checkRateLimit(db, 'admin_login', ip, 10, 900)) {
      res.status(429).json({ ok: false, error: 'Too many failed login attempts. Try again in 15 minutes.' });
      return;
    }

    const username = String(req.body?.username || '').trim();
    const password = String(req.body?.password || '');
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();

    if (envPasscode) {
      if (!timingSafeEqualStr(password, envPasscode)) {
        res.status(401).json({ ok: false, error: 'Invalid admin credentials.' });
        return;
      }
      const token = signAdminToken({
        sub: 'env-admin',
        username: username || 'admin',
        exp: Date.now() + 1000 * 60 * 60 * 12,
      });
      res.json({ ok: true, token, username: username || 'admin' });
      return;
    }

    const user = db
      .prepare('SELECT id, username, password_hash FROM admin_users WHERE LOWER(username) = LOWER(?)')
      .get(username) as { id: number; username: string; password_hash: string } | undefined;

    if (!user || !verifyPassword(password, user.password_hash)) {
      res.status(401).json({ ok: false, error: 'Invalid username or password.' });
      return;
    }

    const token = signAdminToken({
      sub: String(user.id),
      username: user.username,
      exp: Date.now() + 1000 * 60 * 60 * 12,
    });
    res.json({ ok: true, token, username: user.username });
  });

  // ---------------- PROTECTED ADMIN ENDPOINTS ----------------
  router.get('/admin/dashboard', requireAdmin, (_req, res) => {
    const db = getDb();
    const settings = getAllSettings(db);
    const rate = Math.max(1, Number(settings.usd_bdt_rate) || 122);

    const allProducts = db.prepare('SELECT * FROM products ORDER BY sort_order ASC').all() as unknown as ProductRow[];
    const formattedProducts = allProducts.map((p) => formatProductForClient(p, settings));

    const downloadCount = allProducts.filter((p) => p.type === 'download').length;
    const proCount = allProducts.filter((p) => p.type === 'pro').length;
    const noFileCount = allProducts.filter((p) => p.type === 'download' && !p.file_name && JSON.parse(p.included_ids || '[]').length === 0).length;

    const orders = db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all() as Array<{
      id: string;
      created_at: string;
      name: string;
      phone: string;
      items: string;
      total_bdt: number;
      amount_text: string;
      method: string;
      trx: string;
      status: string;
    }>;

    const pendingOrders = orders.filter((o) => o.status === 'pending').length;
    const approvedOrdersList = orders.filter((o) => o.status === 'approved');
    const revenueBdt = approvedOrdersList.reduce((s, o) => s + Number(o.total_bdt || 0), 0);

    const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const revenue30dBdt = approvedOrdersList
      .filter((o) => Date.parse(o.created_at) >= thirtyDaysAgo)
      .reduce((s, o) => s + Number(o.total_bdt || 0), 0);

    const keys = db.prepare('SELECT status FROM license_keys').all() as Array<{ status: string }>;
    const activeKeys = keys.filter((k) => k.status === 'active').length;
    const unusedKeys = keys.filter((k) => k.status === 'unused').length;
    const revokedKeys = keys.filter((k) => k.status === 'revoked').length;

    const sessionsCount = (db.prepare('SELECT COUNT(*) as cnt FROM key_sessions').get() as { cnt: number }).cnt;
    const downloadsCount = (db.prepare('SELECT COUNT(*) as cnt FROM downloads').get() as { cnt: number }).cnt;
    const pendingReviewsCount = (
      db.prepare("SELECT COUNT(*) as cnt FROM reviews WHERE status = 'pending'").get() as { cnt: number }
    ).cnt;

    // Product sales stats from approved orders
    const soldMap: Record<string, { sold: number; earnedBdt: number }> = {};
    for (const o of approvedOrdersList) {
      try {
        const items = JSON.parse(o.items || '[]') as Array<{ id: string; price_bdt: number }>;
        for (const item of items) {
          if (!soldMap[item.id]) soldMap[item.id] = { sold: 0, earnedBdt: 0 };
          soldMap[item.id].sold += 1;
          soldMap[item.id].earnedBdt += Number(item.price_bdt || 0);
        }
      } catch {
        // ignore
      }
    }

    const productSales = formattedProducts.map((p) => ({
      ...p,
      sold: soldMap[p.id]?.sold || 0,
      earned_bdt: soldMap[p.id]?.earnedBdt || 0,
    }));

    const warnings: string[] = [];
    const hasPaymentNumber = Boolean(
      settings.bkash_number ||
        settings.nagad_number ||
        settings.rocket_number ||
        settings.bank_details ||
        settings.binance_pay_id ||
        settings.usdt_trc20_wallet ||
        settings.paypal_email
    );
    if (!hasPaymentNumber) {
      warnings.push('No payment account numbers set yet. Go to Settings → Where customers send money.');
    }
    const hasAlerts = Boolean(
      (settings.callmebot_phone && settings.callmebot_key) ||
        (settings.telegram_bot_token && settings.telegram_chat_id) ||
        (settings.meta_wa_token && settings.meta_wa_phone_id)
    );
    if (!hasAlerts) {
      warnings.push('Order alerts are not set up yet. Go to Settings → Order alerts to receive automatic WhatsApp or Telegram messages.');
    }

    res.json({
      ok: true,
      kpis: {
        totalProducts: allProducts.length,
        downloadCount,
        proCount,
        noFileCount,
        pendingOrders,
        approvedOrders: approvedOrdersList.length,
        totalOrders: orders.length,
        revenueBdt,
        revenueUsd: Number((revenueBdt / rate).toFixed(2)),
        revenue30dBdt,
        activeKeys,
        unusedKeys,
        revokedKeys,
        devicesUnlocked: sessionsCount,
        downloadsServed: downloadsCount,
        pendingReviews: pendingReviewsCount,
      },
      warnings,
      productSales,
      recentOrders: orders.slice(0, 8).map((o) => ({
        ...o,
        items: (() => {
          try { return JSON.parse(o.items || '[]'); } catch { return []; }
        })(),
      })),
    });
  });

  // ---------------- ADMIN ORDERS ----------------
  router.get('/admin/orders', requireAdmin, (_req, res) => {
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT o.*, k.license_key, k.status as key_status
         FROM orders o
         LEFT JOIN license_keys k ON k.id = o.key_id
         ORDER BY o.created_at DESC`
      )
      .all() as Array<Record<string, unknown>>;

    const orders = rows.map((r) => ({
      ...r,
      items: (() => {
        try { return JSON.parse(String(r.items || '[]')); } catch { return []; }
      })(),
    }));
    res.json({ ok: true, orders });
  });

  router.post('/admin/orders/:id/approve', requireAdmin, (req, res) => {
    const db = getDb();
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id) as
      | {
          id: string;
          name: string;
          phone: string;
          email: string;
          items: string;
          status: string;
          key_id: number | null;
        }
      | undefined;

    if (!order) {
      res.status(404).json({ ok: false, error: 'Order not found.' });
      return;
    }
    if (order.status === 'approved' && order.key_id) {
      const existingKey = db.prepare('SELECT license_key FROM license_keys WHERE id = ?').get(order.key_id) as
        | { license_key: string }
        | undefined;
      res.json({ ok: true, licenseKey: existingKey?.license_key || '' });
      return;
    }

    let items: Array<{ id: string }> = [];
    try { items = JSON.parse(order.items || '[]'); } catch { items = []; }
    const productIds = items.map((i) => i.id);
    const settings = getAllSettings(db);
    const maxDevices = Math.max(1, Number(settings.max_devices) || 3);

    const { keyId, licenseKey } = issueKeyForOrder(order.id, order.name, order.phone, order.email, productIds, maxDevices);
    db.prepare("UPDATE orders SET status = 'approved', key_id = ?, decided_at = ? WHERE id = ?").run(
      keyId,
      new Date().toISOString(),
      order.id
    );

    res.json({ ok: true, licenseKey, keyId });
  });

  router.post('/admin/orders/:id/reject', requireAdmin, (req, res) => {
    const db = getDb();
    const reason = String(req.body?.reason || 'Payment could not be verified.').trim();
    db.prepare("UPDATE orders SET status = 'rejected', note = ?, decided_at = ? WHERE id = ?").run(
      reason,
      new Date().toISOString(),
      req.params.id
    );
    res.json({ ok: true });
  });

  router.delete('/admin/orders/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const order = db.prepare('SELECT status FROM orders WHERE id = ?').get(req.params.id) as { status: string } | undefined;
    if (!order) {
      res.status(404).json({ ok: false, error: 'Order not found.' });
      return;
    }
    if (order.status === 'approved') {
      res.status(400).json({ ok: false, error: 'Approved orders cannot be deleted directly. Revoke the license instead.' });
      return;
    }
    db.prepare('DELETE FROM orders WHERE id = ?').run(req.params.id);
    res.json({ ok: true });
  });

  // ---------------- ADMIN PRODUCTS & UPLOADS ----------------
  router.get('/admin/products', requireAdmin, (_req, res) => {
    const db = getDb();
    const settings = getAllSettings(db);
    const rows = db.prepare('SELECT * FROM products ORDER BY sort_order ASC, created_at ASC').all() as unknown as ProductRow[];
    const privateFiles = fs.existsSync(FILES_DIR)
      ? fs.readdirSync(FILES_DIR).filter((f) => !f.startsWith('.'))
      : [];

    res.json({
      ok: true,
      products: rows.map((r) => ({
        ...formatProductForClient(r, settings),
        file_name: r.file_name,
      })),
      privateFiles,
    });
  });

  router.post('/admin/upload', requireAdmin, (req, res) => {
    const { kind, filename, dataBase64 } = req.body || {};
    if (typeof filename !== 'string' || typeof dataBase64 !== 'string') {
      res.status(400).json({ ok: false, error: 'Missing file payload.' });
      return;
    }

    const base64Clean = dataBase64.includes(',') ? dataBase64.split(',')[1] : dataBase64;
    const buffer = Buffer.from(base64Clean, 'base64');
    if (buffer.length === 0 || buffer.length > 25 * 1024 * 1024) {
      res.status(400).json({ ok: false, error: 'File size must be between 1 byte and 25 MB.' });
      return;
    }

    const ext = path.extname(filename).toLowerCase();
    const uuid = crypto.randomUUID();

    if (kind === 'image') {
      const allowedImg = ['.png', '.jpg', '.jpeg', '.webp'];
      if (!allowedImg.includes(ext)) {
        res.status(400).json({ ok: false, error: 'Only PNG, JPG, JPEG, or WEBP images are allowed.' });
        return;
      }
      // Basic magic-byte check
      const isPng = buffer.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
      const isJpg = buffer[0] === 0xff && buffer[1] === 0xd8;
      const isWebp = buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP';
      if (!isPng && !isJpg && !isWebp) {
        res.status(400).json({ ok: false, error: 'Invalid image file signature.' });
        return;
      }

      const storedName = `${uuid}${ext}`;
      const target = resolveSafePath(UPLOADS_DIR, storedName);
      if (!target) {
        res.status(400).json({ ok: false, error: 'Invalid upload path.' });
        return;
      }
      fs.writeFileSync(target, buffer);
      res.json({ ok: true, url: `/uploads/${storedName}`, size: buffer.length });
      return;
    }

    const allowedFiles = ['.pdf', '.xlsx', '.xls', '.csv', '.zip', '.txt', '.png', '.jpg', '.jpeg'];
    if (!allowedFiles.includes(ext)) {
      res.status(400).json({
        ok: false,
        error: 'Allowed private file types: PDF, XLSX, XLS, CSV, ZIP, TXT, PNG, JPG.',
      });
      return;
    }

    const storedName = `${uuid}${ext}`;
    const target = resolveSafePath(FILES_DIR, storedName);
    if (!target) {
      res.status(400).json({ ok: false, error: 'Invalid private storage path.' });
      return;
    }
    fs.writeFileSync(target, buffer);
    res.json({
      ok: true,
      fileName: storedName,
      originalName: path.basename(filename),
      size: buffer.length,
    });
  });

  router.post('/admin/products', requireAdmin, (req, res) => {
    const db = getDb();
    const b = req.body || {};
    const id = String(b.id || b.name || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40) || `prod-${Date.now()}`;

    const exists = db.prepare('SELECT 1 FROM products WHERE id = ?').get(id);
    const finalId = exists ? `${id}-${crypto.randomBytes(2).toString('hex')}` : id;
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO products (
        id, name, category, badge, tagline, short_text, long_description, bullets, chips, format,
        currency, list_price, sale_price, after_offer_price, cover_image, preview_images, included_ids,
        file_name, file_original_name, file_size, type, enabled, sort_order, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      finalId,
      String(b.name || 'Untitled Product').trim(),
      String(b.category || 'Books').trim(),
      String(b.badge || '').trim(),
      String(b.tagline || '').trim(),
      String(b.short_text || '').trim(),
      String(b.long_description || '').trim(),
      JSON.stringify(Array.isArray(b.bullets) ? b.bullets : []),
      JSON.stringify(Array.isArray(b.chips) ? b.chips : []),
      String(b.format || '').trim(),
      b.currency === 'USD' ? 'USD' : 'BDT',
      Number(b.list_price) || 0,
      Number(b.sale_price) || 0,
      Number(b.after_offer_price) || Number(b.list_price) || 0,
      String(b.cover_image || '').trim(),
      JSON.stringify(Array.isArray(b.preview_images) ? b.preview_images : []),
      JSON.stringify(Array.isArray(b.included_ids) ? b.included_ids : []),
      String(b.file_name || '').trim(),
      String(b.file_original_name || '').trim(),
      Number(b.file_size) || 0,
      b.type === 'pro' ? 'pro' : 'download',
      b.enabled === false ? 0 : 1,
      Number(b.sort_order) || 100,
      now
    );

    res.status(201).json({ ok: true, id: finalId });
  });

  router.put('/admin/products/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id) as unknown as ProductRow | undefined;
    if (!existing) {
      res.status(404).json({ ok: false, error: 'Product not found.' });
      return;
    }

    const b = req.body || {};
    db.prepare(
      `UPDATE products SET
        name = ?, category = ?, badge = ?, tagline = ?, short_text = ?, long_description = ?,
        bullets = ?, chips = ?, format = ?, currency = ?, list_price = ?, sale_price = ?,
        after_offer_price = ?, cover_image = ?, preview_images = ?, included_ids = ?,
        file_name = ?, file_original_name = ?, file_size = ?, type = ?, enabled = ?, sort_order = ?
       WHERE id = ?`
    ).run(
      b.name !== undefined ? String(b.name).trim() : existing.name,
      b.category !== undefined ? String(b.category).trim() : existing.category,
      b.badge !== undefined ? String(b.badge).trim() : existing.badge,
      b.tagline !== undefined ? String(b.tagline).trim() : existing.tagline,
      b.short_text !== undefined ? String(b.short_text).trim() : existing.short_text,
      b.long_description !== undefined ? String(b.long_description).trim() : existing.long_description,
      b.bullets !== undefined ? JSON.stringify(b.bullets) : existing.bullets,
      b.chips !== undefined ? JSON.stringify(b.chips) : existing.chips,
      b.format !== undefined ? String(b.format).trim() : existing.format,
      b.currency !== undefined ? (b.currency === 'USD' ? 'USD' : 'BDT') : existing.currency,
      b.list_price !== undefined ? Number(b.list_price) : existing.list_price,
      b.sale_price !== undefined ? Number(b.sale_price) : existing.sale_price,
      b.after_offer_price !== undefined ? Number(b.after_offer_price) : existing.after_offer_price,
      b.cover_image !== undefined ? String(b.cover_image).trim() : existing.cover_image,
      b.preview_images !== undefined ? JSON.stringify(b.preview_images) : existing.preview_images,
      b.included_ids !== undefined ? JSON.stringify(b.included_ids) : existing.included_ids,
      b.file_name !== undefined ? String(b.file_name).trim() : existing.file_name,
      b.file_original_name !== undefined ? String(b.file_original_name).trim() : existing.file_original_name,
      b.file_size !== undefined ? Number(b.file_size) : existing.file_size,
      b.type !== undefined ? (b.type === 'pro' ? 'pro' : 'download') : existing.type,
      b.enabled !== undefined ? (b.enabled ? 1 : 0) : existing.enabled,
      b.sort_order !== undefined ? Number(b.sort_order) : existing.sort_order,
      req.params.id
    );

    res.json({ ok: true });
  });

  router.delete('/admin/products/:id', requireAdmin, (req, res) => {
    const db = getDb();
    db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
    res.json({ ok: true });
  });

  // ---------------- ADMIN LICENSES ----------------
  router.get('/admin/licenses', requireAdmin, (_req, res) => {
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT k.*,
                (SELECT COUNT(*) FROM key_sessions s WHERE s.key_id = k.id) as devices_used,
                (SELECT COUNT(*) FROM downloads d WHERE d.key_id = k.id) as download_count
         FROM license_keys k
         ORDER BY k.id DESC`
      )
      .all() as Array<Record<string, unknown>>;

    const licenses = rows.map((r) => ({
      ...r,
      products: (() => {
        try { return JSON.parse(String(r.products || '[]')); } catch { return []; }
      })(),
    }));
    res.json({ ok: true, licenses });
  });

  router.post('/admin/licenses/create', requireAdmin, (req, res) => {
    const db = getDb();
    const { name, phone, email, products, maxDevices, note } = req.body || {};
    if (!Array.isArray(products) || products.length === 0) {
      res.status(400).json({ ok: false, error: 'Select at least one product for this license key.' });
      return;
    }
    let key = generateLicenseKey();
    while (db.prepare('SELECT 1 FROM license_keys WHERE license_key = ?').get(key)) {
      key = generateLicenseKey();
    }
    const now = new Date().toISOString();
    const info = db
      .prepare(
        `INSERT INTO license_keys (
          license_key, status, order_id, name, phone, email, products, max_devices, note, created_at
        ) VALUES (?, 'unused', '', ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        key,
        String(name || '').trim(),
        String(phone || '').trim(),
        String(email || '').trim(),
        JSON.stringify(products),
        Math.max(1, Number(maxDevices) || 3),
        String(note || '').trim(),
        now
      );

    res.status(201).json({ ok: true, licenseKey: key, id: Number(info.lastInsertRowid) });
  });

  router.post('/admin/licenses/import', requireAdmin, (req, res) => {
    const db = getDb();
    const rawText = String(req.body?.text || '').toUpperCase();
    const matches = rawText.match(/NTP-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}/g) || [];
    const unique = Array.from(new Set(matches));
    if (unique.length === 0) {
      res.status(400).json({ ok: false, error: 'No valid NTP-XXXX-XXXX-XXXX keys found in pasted text.' });
      return;
    }

    const now = new Date().toISOString();
    const settings = getAllSettings(db);
    const maxDevices = Math.max(1, Number(settings.max_devices) || 3);
    let imported = 0;

    const stmt = db.prepare(
      `INSERT OR IGNORE INTO license_keys (
        license_key, status, products, max_devices, note, created_at
      ) VALUES (?, 'unused', '[]', ?, 'Imported stock', ?)`
    );

    for (const k of unique) {
      const r = stmt.run(k, maxDevices, now);
      if (r.changes > 0) imported += 1;
    }

    res.json({ ok: true, imported, totalFound: unique.length });
  });

  router.post('/admin/licenses/:id/revoke', requireAdmin, (req, res) => {
    const db = getDb();
    const id = Number(req.params.id);
    db.prepare("UPDATE license_keys SET status = 'revoked', revoked_at = ? WHERE id = ?").run(
      new Date().toISOString(),
      id
    );
    db.prepare('DELETE FROM key_sessions WHERE key_id = ?').run(id);
    res.json({ ok: true });
  });

  router.post('/admin/licenses/:id/restore', requireAdmin, (req, res) => {
    const db = getDb();
    const id = Number(req.params.id);
    const row = db.prepare('SELECT first_used FROM license_keys WHERE id = ?').get(id) as
      | { first_used: string | null }
      | undefined;
    if (!row) {
      res.status(404).json({ ok: false, error: 'License not found.' });
      return;
    }
    const nextStatus = row.first_used ? 'active' : 'unused';
    db.prepare('UPDATE license_keys SET status = ?, revoked_at = NULL WHERE id = ?').run(nextStatus, id);
    res.json({ ok: true, status: nextStatus });
  });

  router.post('/admin/licenses/:id/reset-devices', requireAdmin, (req, res) => {
    const db = getDb();
    db.prepare('DELETE FROM key_sessions WHERE key_id = ?').run(Number(req.params.id));
    res.json({ ok: true });
  });

  router.put('/admin/licenses/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const id = Number(req.params.id);
    const { products, maxDevices, note } = req.body || {};
    const existing = db.prepare('SELECT * FROM license_keys WHERE id = ?').get(id) as
      | { products: string; max_devices: number; note: string }
      | undefined;
    if (!existing) {
      res.status(404).json({ ok: false, error: 'License not found.' });
      return;
    }

    db.prepare('UPDATE license_keys SET products = ?, max_devices = ?, note = ? WHERE id = ?').run(
      Array.isArray(products) ? JSON.stringify(products) : existing.products,
      maxDevices !== undefined ? Math.max(1, Number(maxDevices)) : existing.max_devices,
      note !== undefined ? String(note).trim() : existing.note,
      id
    );
    res.json({ ok: true });
  });

  router.delete('/admin/licenses/:id', requireAdmin, (req, res) => {
    const db = getDb();
    db.prepare('DELETE FROM license_keys WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true });
  });

  // ---------------- ADMIN REVIEWS MODERATION ----------------
  router.get('/admin/reviews', requireAdmin, (_req, res) => {
    const db = getDb();
    const reviews = db.prepare('SELECT * FROM reviews ORDER BY id DESC').all();
    res.json({ ok: true, reviews });
  });

  router.put('/admin/reviews/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const id = Number(req.params.id);
    const { status, featured, verified } = req.body || {};
    const existing = db.prepare('SELECT * FROM reviews WHERE id = ?').get(id) as
      | { status: string; featured: number; verified: number }
      | undefined;
    if (!existing) {
      res.status(404).json({ ok: false, error: 'Review not found.' });
      return;
    }
    db.prepare('UPDATE reviews SET status = ?, featured = ?, verified = ? WHERE id = ?').run(
      status === 'approved' || status === 'pending' || status === 'hidden' ? status : existing.status,
      featured !== undefined ? (featured ? 1 : 0) : existing.featured,
      verified !== undefined ? (verified ? 1 : 0) : existing.verified,
      id
    );
    res.json({ ok: true });
  });

  router.delete('/admin/reviews/:id', requireAdmin, (req, res) => {
    const db = getDb();
    db.prepare('DELETE FROM reviews WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true });
  });

  // ---------------- ADMIN SETTINGS & TEST ALERT ----------------
  router.get('/admin/settings', requireAdmin, (_req, res) => {
    const db = getDb();
    const settings = getAllSettings(db);
    res.json({ ok: true, settings });
  });

  router.put('/admin/settings', requireAdmin, (req, res) => {
    const db = getDb();
    const { settings, newPassword } = req.body || {};
    const allowedKeys = [
      'store_name',
      'whatsapp',
      'email',
      'site_url',
      'usd_bdt_rate',
      'offer_ends_at',
      'main_pro_product',
      'max_devices',
      'max_downloads',
      'pro_offline_days',
      'show_key_on_order_page',
      'bkash_number',
      'nagad_number',
      'rocket_number',
      'bank_details',
      'binance_pay_id',
      'usdt_trc20_wallet',
      'paypal_email',
      'callmebot_phone',
      'callmebot_key',
      'meta_wa_token',
      'meta_wa_phone_id',
      'meta_wa_to',
      'telegram_bot_token',
      'telegram_chat_id',
      'webhook_secret',
    ];

    if (settings && typeof settings === 'object') {
      const stmt = db.prepare('INSERT OR REPLACE INTO settings (k, v) VALUES (?, ?)');
      for (const k of allowedKeys) {
        if (k in settings) {
          stmt.run(k, String(settings[k] ?? '').trim());
        }
      }
    }

    if (typeof newPassword === 'string' && newPassword.trim().length > 0) {
      if (newPassword.trim().length < 8) {
        res.status(400).json({ ok: false, error: 'New admin password must be at least 8 characters.' });
        return;
      }
      const adminUser = (req as Request & { adminUser?: { sub: string; username: string } }).adminUser;
      const hash = hashPassword(newPassword.trim());
      if (adminUser?.username) {
        db.prepare('UPDATE admin_users SET password_hash = ? WHERE username = ?').run(hash, adminUser.username);
      }
    }

    res.json({ ok: true, settings: getAllSettings(db) });
  });

  router.post('/admin/settings/test-alert', requireAdmin, async (_req, res) => {
    const db = getDb();
    const settings = getAllSettings(db);
    const result = await sendOwnerAlert(
      settings,
      `NAYMUL TRADE Test Alert — Your automated order notifications are connected (${new Date().toLocaleTimeString()}).`
    );
    if (!result.sent) {
      res.status(400).json({ ok: false, error: result.detail || 'Alert failed to send.' });
      return;
    }
    res.json({ ok: true, channel: result.channel });
  });

  router.get('/admin/readme-bn', requireAdmin, (_req, res) => {
    const readmePath = path.join(ROOT_DIR, 'README-BN.txt');
    if (!fs.existsSync(readmePath)) {
      res.status(404).send('README-BN.txt not found.');
      return;
    }
    res.setHeader('Content-Disposition', 'attachment; filename="README-BN.txt"');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    fs.createReadStream(readmePath).pipe(res);
  });

  return router;
}
