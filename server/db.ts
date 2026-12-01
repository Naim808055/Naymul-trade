import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

export const ROOT_DIR = process.cwd();
export const STORAGE_DIR = path.join(ROOT_DIR, 'storage');
export const DATA_DIR = path.join(STORAGE_DIR, 'data');
export const FILES_DIR = path.join(STORAGE_DIR, 'files');
export const UPLOADS_DIR = path.join(STORAGE_DIR, 'uploads');
export const DB_PATH = path.join(DATA_DIR, 'naymul_trade.sqlite');

export interface ProductRow {
  id: string;
  name: string;
  category: string;
  badge: string;
  tagline: string;
  short_text: string;
  long_description: string;
  bullets: string;
  chips: string;
  format: string;
  currency: string;
  list_price: number;
  sale_price: number;
  after_offer_price: number;
  cover_image: string;
  preview_images: string;
  included_ids: string;
  file_name: string;
  file_original_name: string;
  file_size: number;
  type: 'download' | 'pro';
  enabled: number;
  sort_order: number;
  created_at: string;
}

let dbInstance: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;

  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(FILES_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });

  const db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      k TEXT PRIMARY KEY,
      v TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      whatsapp TEXT DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      badge TEXT DEFAULT '',
      tagline TEXT DEFAULT '',
      short_text TEXT DEFAULT '',
      long_description TEXT DEFAULT '',
      bullets TEXT DEFAULT '[]',
      chips TEXT DEFAULT '[]',
      format TEXT DEFAULT '',
      currency TEXT NOT NULL DEFAULT 'BDT',
      list_price REAL NOT NULL DEFAULT 0,
      sale_price REAL NOT NULL DEFAULT 0,
      after_offer_price REAL NOT NULL DEFAULT 0,
      cover_image TEXT DEFAULT '',
      preview_images TEXT DEFAULT '[]',
      included_ids TEXT DEFAULT '[]',
      file_name TEXT DEFAULT '',
      file_original_name TEXT DEFAULT '',
      file_size INTEGER DEFAULT 0,
      type TEXT NOT NULL DEFAULT 'download',
      enabled INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 100,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      created_at TEXT NOT NULL,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT DEFAULT '',
      items TEXT NOT NULL,
      total_bdt REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'BDT',
      amount_text TEXT NOT NULL,
      method TEXT NOT NULL,
      trx TEXT NOT NULL,
      sender TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      key_id INTEGER,
      note TEXT DEFAULT '',
      ip TEXT DEFAULT '',
      decided_at TEXT
    );

    CREATE TABLE IF NOT EXISTS license_keys (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      license_key TEXT UNIQUE NOT NULL,
      status TEXT NOT NULL DEFAULT 'unused',
      order_id TEXT DEFAULT '',
      name TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      email TEXT DEFAULT '',
      products TEXT NOT NULL DEFAULT '[]',
      max_devices INTEGER NOT NULL DEFAULT 3,
      note TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      first_used TEXT,
      last_used TEXT,
      revoked_at TEXT
    );

    CREATE TABLE IF NOT EXISTS key_sessions (
      token_hash TEXT PRIMARY KEY,
      key_id INTEGER NOT NULL,
      ua TEXT DEFAULT '',
      ip TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      last_seen TEXT NOT NULL,
      FOREIGN KEY (key_id) REFERENCES license_keys(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS downloads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      key_id INTEGER NOT NULL,
      product_id TEXT NOT NULL,
      ip TEXT DEFAULT '',
      downloaded_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pro_workspace_data (
      key_id INTEGER PRIMARY KEY,
      trades_json TEXT NOT NULL DEFAULT '[]',
      notes_json TEXT NOT NULL DEFAULT '[]',
      settings_json TEXT NOT NULL DEFAULT '{}',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id TEXT NOT NULL,
      author_name TEXT NOT NULL,
      author_role TEXT DEFAULT 'Verified Trader',
      rating INTEGER NOT NULL DEFAULT 5,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      verified INTEGER NOT NULL DEFAULT 0,
      license_key_id INTEGER,
      featured INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'approved',
      helpful_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS attempts (
      kind TEXT NOT NULL,
      ip TEXT NOT NULL,
      attempted_at INTEGER NOT NULL
    );
  `);

  seedDefaults(db);
  dbInstance = db;
  return db;
}

function ensureSampleDownloadFile(filename: string, title: string, summary: string, bullets: string[]): number {
  const fullPath = path.join(FILES_DIR, filename);
  if (fs.existsSync(fullPath)) {
    return fs.statSync(fullPath).size;
  }

  const ext = path.extname(filename).toLowerCase();
  if (ext === '.csv') {
    const csv = [
      'Date,Pair,Direction,Session,Entry,Exit,Risk_USD,Net_PL_USD,Setup,Emotion,Plan_Followed,Lesson',
      '2026-11-24,XAUUSD,Buy,London,2634.50,2648.20,10.00,27.40,Liquidity Sweep + Retest,Calm,Yes,Waited for 15m candle close before entry',
      '2026-11-25,EURUSD,Sell,New York,1.0542,1.0512,10.00,18.00,Session High Sweep,Focused,Yes,Respected stop loss placement above swing high',
      '2026-11-26,BTCUSD,Buy,London,91800,91450,10.00,-10.00,Breakout Retest,Impatient,No,Entered early without waiting for confirmation',
    ].join('\n');
    fs.writeFileSync(fullPath, csv, 'utf8');
  } else {
    const content = [
      '====================================================================',
      `NAYMUL TRADE — ${title}`,
      '====================================================================',
      '',
      summary,
      '',
      'KEY TAKEAWAYS & STUDY CHECKLIST:',
      ...bullets.map((b, idx) => `  ${idx + 1}. ${b}`),
      '',
      '--------------------------------------------------------------------',
      'Educational resource only — not financial advice or a profit guarantee.',
      'Trading involves risk of capital loss. Licensed for single-buyer use.',
      'Support: naymul270@gmail.com | WhatsApp: +880 1715-740004',
      '====================================================================',
    ].join('\n');
    fs.writeFileSync(fullPath, content, 'utf8');
  }
  return fs.statSync(fullPath).size;
}

function seedDefaults(db: DatabaseSync): void {
  const offerEndsDefault = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  const defaultSettings: Record<string, string> = {
    store_name: 'NAYMUL TRADE',
    whatsapp: '8801715740004',
    email: 'naymul270@gmail.com',
    site_url: 'https://YOUR-DOMAIN.com',
    usd_bdt_rate: '122',
    offer_ends_at: offerEndsDefault,
    main_pro_product: 'pro',
    max_devices: '3',
    max_downloads: '10',
    pro_offline_days: '7',
    show_key_on_order_page: '1',
    bkash_number: '',
    nagad_number: '',
    rocket_number: '',
    bank_details: '',
    binance_pay_id: '',
    usdt_trc20_wallet: '',
    paypal_email: '',
    callmebot_phone: '',
    callmebot_key: '',
    meta_wa_token: '',
    meta_wa_phone_id: '',
    meta_wa_to: '',
    telegram_bot_token: '',
    telegram_chat_id: '',
    webhook_secret: '',
  };

  const insertSetting = db.prepare('INSERT OR IGNORE INTO settings (k, v) VALUES (?, ?)');
  for (const [k, v] of Object.entries(defaultSettings)) {
    insertSetting.run(k, v);
  }

  const countRow = db.prepare('SELECT COUNT(*) as cnt FROM products').get() as { cnt: number };
  if (countRow.cnt === 0) {
    const now = new Date().toISOString();

    const psySize = ensureSampleDownloadFile(
      'nt_trading_psychology_guide_bn_en.txt',
      'Trading Psychology — The Complete Guide (BN + EN)',
      'Master fear, greed, FOMO, revenge trading, and disciplined execution with practical bilingual exercises.',
      [
        'Identify emotional triggers before entering any setup',
        'Use the 5-point pre-trade checklist to eliminate impulsive entries',
        'Think in probabilities across a 30-trade sample rather than single outcomes',
        'Log mindset state alongside every trade entry',
      ]
    );
    const forexSize = ensureSampleDownloadFile(
      'nt_forex_trading_journal_pro.csv',
      'Forex Trading Journal Pro Template',
      'Structured 500-trade journal sheet ready for Excel/Google Sheets with risk, P/L, session, and lesson columns.',
      ['Log every trade with entry, exit, risk, and net result', 'Review monthly win-rate and profit factor']
    );
    const j2Size = ensureSampleDownloadFile(
      'nt_31_day_journal_strategy.csv',
      '31-Day Trading Journal — Strategy Edition',
      '31-day discipline challenge template tracking strategy compliance and emotional states.',
      ['Track 31 consecutive trading days', 'Score plan adherence separately from P/L']
    );
    const j3Size = ensureSampleDownloadFile(
      'nt_31_day_journal_screenshot.csv',
      '31-Day Trading Journal — Screenshot Edition',
      'Clean review template focused on chart markup notes and daily mistake analysis.',
      ['Save before-and-after chart context notes', 'Identify recurring execution errors']
    );
    const playbookSize = ensureSampleDownloadFile(
      'nt_intraday_trading_playbook.txt',
      'Intraday Trading Playbook (Gold, Nasdaq & Bitcoin)',
      'Step-by-step intraday execution framework with session timing, key levels, and invalidation rules.',
      [
        'Define higher-timeframe bias before London/NY open',
        'Wait for sweep + structure shift before triggering risk',
        'Fixed risk per trade with clear stop-loss invalidation',
      ]
    );
    const liqSize = ensureSampleDownloadFile(
      'nt_liquidity_sell_strategy_bn_en.txt',
      'NAYMUL Liquidity Sell Strategy (BN + EN)',
      'Bilingual breakdown of sweep, retest, and short entry execution illustrated on Gold (XAUUSD).',
      [
        'Spot equal highs and resting buy-side liquidity pools',
        'Wait for candle close back below swept level',
        'Place stop above sweep wick and target opposing liquidity',
      ]
    );
    const momSize = ensureSampleDownloadFile(
      'nt_market_momentum_liquidity_levels.txt',
      'Market Momentum & Liquidity Levels (BN + EN)',
      'Understand how price moves from liquidity level to liquidity level, distinguishing retracements from reversals.',
      [
        'Map clean internal vs external liquidity pools',
        'Avoid chasing extended momentum candles',
        'Align intraday entries with session liquidity sweeps',
      ]
    );

    const products = [
      {
        id: 'pro',
        name: 'NAYMUL TRADE PRO — Trading Journal & Analytics App',
        category: 'App',
        badge: 'BLACK FRIDAY 70% OFF',
        tagline: 'Web app · Android & desktop · Lifetime license',
        short_text: 'Complete trading journal, equity analytics, calendar, notebook and risk calculators — installable offline PWA.',
        long_description:
          'NAYMUL TRADE PRO is a private, fast trading journal and analytics workspace built for serious traders. Track trades with screenshots, review monthly P/L calendars, inspect profit factor and win-rate reports, maintain multiple journals, and use built-in risk and compounding calculators anywhere.',
        bullets: JSON.stringify([
          'Smart Dashboard with Net P/L, Win Rate, Profit Factor & Hourly Performance',
          'Monthly P/L Trading Calendar & deep Analytics Reports',
          'Trade Journal with strategy tags, emotion tracking & chart screenshots',
          'Multiple Journals, Trading Notebook, CSV Import & JSON Backup',
          'Dark & Light Themes · Works offline · Lifetime access with license key',
        ]),
        chips: JSON.stringify(['Web + PWA', 'Offline Ready', 'Lifetime Key']),
        format: 'Installable Web App · 3 Devices',
        currency: 'USD',
        list_price: 300,
        sale_price: 90,
        after_offer_price: 300,
        cover_image: '/src/assets/images/pro_dashboard_preview_1796142402937.jpg',
        preview_images: JSON.stringify(['/src/assets/images/pro_dashboard_preview_1796142402937.jpg']),
        included_ids: JSON.stringify([]),
        file_name: '',
        file_original_name: '',
        file_size: 0,
        type: 'pro',
        enabled: 1,
        sort_order: 10,
      },
      {
        id: 'complete',
        name: 'Complete Trader Library',
        category: 'Bundles',
        badge: 'BEST VALUE',
        tagline: 'All-in-one bundle',
        short_text: 'Every guide and journal template in the store — all 7 digital books, playbooks and Excel journals in one purchase.',
        long_description:
          'Get the entire NAYMUL TRADE digital learning library at a steep bundle discount. Includes Trading Psychology Complete Guide (BN+EN), Forex Trading Journal Pro, both 31-Day Journals, Intraday Playbook, Liquidity Sell Strategy, and Market Momentum & Liquidity Guide.',
        bullets: JSON.stringify([
          'All 7 PDF books, strategy guides & Excel trading journals included',
          'Instant library unlock for every included download upon approval',
          'Bilingual Bangla + English resources for deep understanding',
          'Save over 67% compared to buying each resource separately',
        ]),
        chips: JSON.stringify(['7 products', 'PDF + Excel', 'Lifetime access']),
        format: 'Bundle · 7 Digital Resources',
        currency: 'BDT',
        list_price: 6150,
        sale_price: 1999,
        after_offer_price: 6150,
        cover_image: '/src/assets/images/cover_complete_library_1796142402493.jpg',
        preview_images: JSON.stringify([
          '/src/assets/images/cover_complete_library_1796142402493.jpg',
          '/src/assets/images/cover_trading_psychology_1796142400324.jpg',
          '/src/assets/images/cover_forex_journal_1796142402838.jpg',
        ]),
        included_ids: JSON.stringify(['psychology', 'forex', 'j2', 'j3', 'playbook', 'liquidity', 'momentum']),
        file_name: '',
        file_original_name: '',
        file_size: 0,
        type: 'download',
        enabled: 1,
        sort_order: 20,
      },
      {
        id: 'starter',
        name: 'Trader Starter Bundle',
        category: 'Bundles',
        badge: 'BEGINNER PACK',
        tagline: 'Mindset + strategy + journal',
        short_text: 'The three essentials for a disciplined trader: Trading Psychology book, Intraday Playbook and Forex Journal Pro.',
        long_description:
          'Built for traders creating a structured foundation. Pair the bilingual Trading Psychology guide with our Intraday Trading Playbook and the 500-trade Forex Trading Journal Pro so you learn how to think, plan, and review every session.',
        bullets: JSON.stringify([
          'Trading Psychology — The Complete Guide (BN + EN)',
          'Intraday Trading Playbook (Gold, Nasdaq & Bitcoin)',
          'Forex Trading Journal Pro (500-trade Excel/CSV tracker)',
          '69% Black Friday bundle savings',
        ]),
        chips: JSON.stringify(['3 products', 'Best for beginners', 'PDF + Excel']),
        format: 'Bundle · 3 Core Resources',
        currency: 'BDT',
        list_price: 3250,
        sale_price: 999,
        after_offer_price: 3250,
        cover_image: '',
        preview_images: JSON.stringify([]),
        included_ids: JSON.stringify(['psychology', 'playbook', 'forex']),
        file_name: '',
        file_original_name: '',
        file_size: 0,
        type: 'download',
        enabled: 1,
        sort_order: 30,
      },
      {
        id: 'psychology',
        name: 'Trading Psychology — The Complete Guide',
        category: 'Books',
        badge: 'BEST SELLER',
        tagline: 'PDF book · Bangla + English',
        short_text: 'Master your mind: fear, greed, FOMO and discipline explained with exercises and checklists.',
        long_description:
          'Two traders can use the same strategy and get opposite results — the difference is psychology. This bilingual book helps you recognise the most common mental problems in trading, understand why they happen and fix them with practical tools. Every chapter has three layers: simple explanation, practical exercises and checklists, and deeper research-based insight.',
        bullets: JSON.stringify([
          'Bangla + English side by side — easy to read and study',
          'Fear, greed and FOMO: root causes and step-by-step fixes',
          'Practical exercises, journaling questions and pre-trade checklists',
          'Loss aversion, revenge trading and overconfidence explained simply',
          'Discipline, patience, risk management and emotional control framework',
        ]),
        chips: JSON.stringify(['21 pages', 'Bangla + English', 'PDF Book']),
        format: 'PDF · 21 pages (BN + EN)',
        currency: 'BDT',
        list_price: 1000,
        sale_price: 400,
        after_offer_price: 1000,
        cover_image: '/src/assets/images/cover_trading_psychology_1796142400324.jpg',
        preview_images: JSON.stringify(['/src/assets/images/cover_trading_psychology_1796142400324.jpg']),
        included_ids: JSON.stringify([]),
        file_name: 'nt_trading_psychology_guide_bn_en.txt',
        file_original_name: 'Trading_Psychology_Complete_Guide_BN_EN.txt',
        file_size: psySize,
        type: 'download',
        enabled: 1,
        sort_order: 40,
      },
      {
        id: 'forex',
        name: 'Forex Trading Journal Pro',
        category: 'Excel Journals & Tools',
        badge: 'PRO TOOL',
        tagline: 'Excel template · Dashboard + Calendar',
        short_text: 'A complete 500-trade Excel journal with dashboard, monthly report, calendar and risk calculator.',
        long_description:
          'Stop guessing whether your strategy works. Forex Trading Journal Pro gives you a clean, formula-driven spreadsheet workbook with automated P/L summaries, win-rate breakdowns, session tracking, and risk discipline metrics.',
        bullets: JSON.stringify([
          '500-trade structured log with automated P/L and R-multiple stats',
          'Monthly performance dashboard & calendar summary view',
          'Track pair, session, setup type, emotion and post-trade lesson',
          'Compatible with Microsoft Excel & Google Sheets',
        ]),
        chips: JSON.stringify(['8 sheets', '500 trades', 'Auto reports']),
        format: 'Excel / CSV · 8 sheets',
        currency: 'BDT',
        list_price: 1500,
        sale_price: 600,
        after_offer_price: 1500,
        cover_image: '/src/assets/images/cover_forex_journal_1796142402838.jpg',
        preview_images: JSON.stringify(['/src/assets/images/cover_forex_journal_1796142402838.jpg']),
        included_ids: JSON.stringify([]),
        file_name: 'nt_forex_trading_journal_pro.csv',
        file_original_name: 'Forex_Trading_Journal_Pro.csv',
        file_size: forexSize,
        type: 'download',
        enabled: 1,
        sort_order: 50,
      },
      {
        id: 'j2',
        name: '31-Day Trading Journal — Strategy Edition',
        category: 'Excel Journals & Tools',
        badge: '31 DAYS',
        tagline: 'Excel template · Psychology + Strategy tracker',
        short_text: 'A 31-day challenge journal with daily risk limit, psychology tracker and strategy performance.',
        long_description:
          'Build consistency in one focused 31-day sprint. Designed to separate execution quality from short-term P/L variance, helping you track strategy rules, daily drawdown caps, and emotional state.',
        bullets: JSON.stringify([
          '31-day structured challenge dashboard with daily risk guardrails',
          'Cumulative equity curve & win/loss streak monitoring',
          'Dedicated strategy compliance & emotional reflection fields',
        ]),
        chips: JSON.stringify(['6 charts', '31 days', 'Psychology tracker']),
        format: 'Excel / CSV · 31-day workbook',
        currency: 'BDT',
        list_price: 1000,
        sale_price: 400,
        after_offer_price: 1000,
        cover_image: '',
        preview_images: JSON.stringify([]),
        included_ids: JSON.stringify([]),
        file_name: 'nt_31_day_journal_strategy.csv',
        file_original_name: '31_Day_Journal_Strategy_Edition.csv',
        file_size: j2Size,
        type: 'download',
        enabled: 1,
        sort_order: 60,
      },
      {
        id: 'j3',
        name: '31-Day Trading Journal — Screenshot Edition',
        category: 'Excel Journals & Tools',
        badge: '31 DAYS',
        tagline: 'Excel template · Analysis + Psychology',
        short_text: 'A clean card-style journal with analysis sheet, charts and psychology tracker.',
        long_description:
          'Visual traders learn fastest from reviewing their own chart markups. This 31-day Screenshot Edition structures your before-and-after setup notes alongside risk and execution scores.',
        bullets: JSON.stringify([
          'Card-style visual review format for 31 trading days',
          'Tracks setup context, emotional triggers, and lessons learned',
          'Built-in summary metrics and mistake categorization',
        ]),
        chips: JSON.stringify(['6 charts', '31 days', 'Analysis sheet']),
        format: 'Excel / CSV · Visual review workbook',
        currency: 'BDT',
        list_price: 800,
        sale_price: 320,
        after_offer_price: 800,
        cover_image: '',
        preview_images: JSON.stringify([]),
        included_ids: JSON.stringify([]),
        file_name: 'nt_31_day_journal_screenshot.csv',
        file_original_name: '31_Day_Journal_Screenshot_Edition.csv',
        file_size: j3Size,
        type: 'download',
        enabled: 1,
        sort_order: 70,
      },
      {
        id: 'playbook',
        name: 'Intraday Trading Playbook',
        category: 'Strategy Guides',
        badge: 'CHARTS',
        tagline: 'PDF guide + infographic · English',
        short_text: 'Chart-based intraday setups for Gold, Nasdaq and Bitcoin, plus a one-page strategy infographic.',
        long_description:
          'A concise, visual playbook detailing session timing, key liquidity zones, entry confirmation triggers, and strict invalidation rules for intraday setups across XAUUSD, US100, and BTCUSD.',
        bullets: JSON.stringify([
          'Clear visual diagrams for Gold, Nasdaq & Bitcoin intraday setups',
          'Step-by-step confirmation checklist before risk entry',
          'Includes quick-reference strategy playbook summary',
        ]),
        chips: JSON.stringify(['5 pages', 'English', 'PDF + PNG']),
        format: 'PDF + Infographic · 5 pages',
        currency: 'BDT',
        list_price: 750,
        sale_price: 300,
        after_offer_price: 750,
        cover_image: '',
        preview_images: JSON.stringify([]),
        included_ids: JSON.stringify([]),
        file_name: 'nt_intraday_trading_playbook.txt',
        file_original_name: 'Intraday_Trading_Playbook.txt',
        file_size: playbookSize,
        type: 'download',
        enabled: 1,
        sort_order: 80,
      },
      {
        id: 'liquidity',
        name: 'NAYMUL Liquidity Sell Strategy',
        category: 'Strategy Guides',
        badge: 'BN + EN',
        tagline: 'PDF guide · English + Bangla',
        short_text: 'Sweep, retest and entry — a step-by-step intraday sell setup explained with a Gold example.',
        long_description:
          'Learn how stop-hunts and buy-side liquidity sweeps form high-probability short setups. Explained cleanly in both English and Bangla with an annotated XAUUSD sell walkthrough.',
        bullets: JSON.stringify([
          'How to mark resting buy-side liquidity zones accurately',
          'Waiting for the fake breakout candle close before shorting',
          'Exact stop-loss placement and target selection rules (BN + EN)',
        ]),
        chips: JSON.stringify(['BN + EN', 'Diagram', 'PDF']),
        format: 'PDF · Bilingual Strategy Guide',
        currency: 'BDT',
        list_price: 500,
        sale_price: 200,
        after_offer_price: 500,
        cover_image: '',
        preview_images: JSON.stringify([]),
        included_ids: JSON.stringify([]),
        file_name: 'nt_liquidity_sell_strategy_bn_en.txt',
        file_original_name: 'NAYMUL_Liquidity_Sell_Strategy_BN_EN.txt',
        file_size: liqSize,
        type: 'download',
        enabled: 1,
        sort_order: 90,
      },
      {
        id: 'momentum',
        name: 'Market Momentum & Liquidity Levels',
        category: 'Strategy Guides',
        badge: 'BN + EN',
        tagline: 'PDF guide · English + Bangla',
        short_text: 'Understand how price climbs from level to level, retracement vs reversal and run-ups.',
        long_description:
          'Stop getting trapped on late breakouts. This bilingual guide breaks down how institutional order flow steps from liquidity pool to liquidity pool and how to distinguish healthy pullbacks from true structural reversals.',
        bullets: JSON.stringify([
          'Level-to-level liquidity mapping framework (BN + EN)',
          'Distinguishing deep retracements from structural reversals',
          'Avoiding emotional chasing during rapid momentum spikes',
        ]),
        chips: JSON.stringify(['BN + EN', 'Diagram', 'PDF']),
        format: 'PDF · Bilingual Guide',
        currency: 'BDT',
        list_price: 600,
        sale_price: 240,
        after_offer_price: 600,
        cover_image: '',
        preview_images: JSON.stringify([]),
        included_ids: JSON.stringify([]),
        file_name: 'nt_market_momentum_liquidity_levels.txt',
        file_original_name: 'Market_Momentum_Liquidity_Levels_BN_EN.txt',
        file_size: momSize,
        type: 'download',
        enabled: 1,
        sort_order: 100,
      },
    ];

    const insertProd = db.prepare(`
      INSERT INTO products (
        id, name, category, badge, tagline, short_text, long_description, bullets, chips, format,
        currency, list_price, sale_price, after_offer_price, cover_image, preview_images, included_ids,
        file_name, file_original_name, file_size, type, enabled, sort_order, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const p of products) {
      insertProd.run(
        p.id,
        p.name,
        p.category,
        p.badge,
        p.tagline,
        p.short_text,
        p.long_description,
        p.bullets,
        p.chips,
        p.format,
        p.currency,
        p.list_price,
        p.sale_price,
        p.after_offer_price,
        p.cover_image,
        p.preview_images,
        p.included_ids,
        p.file_name,
        p.file_original_name,
        p.file_size,
        p.type,
        p.enabled,
        p.sort_order,
        now
      );
    }
  }

  const revCount = db.prepare('SELECT COUNT(*) as cnt FROM reviews').get() as { cnt: number };
  if (revCount.cnt === 0) {
    const now = new Date().toISOString();
    const seedReviews = [
      {
        product_id: 'pro',
        author_name: 'Tariqul Islam',
        author_role: 'XAUUSD Intraday Trader · Dhaka',
        rating: 5,
        title: 'PRO Calendar & Hourly Report exposed my overtrading',
        body: 'Before using NAYMUL TRADE PRO I had no idea I was losing 70% of my weekly gains during late NY hours. The calendar view and profit-factor analytics fixed my routine within two weeks.',
        verified: 1,
        featured: 1,
        helpful_count: 19,
      },
      {
        product_id: 'psychology',
        author_name: 'Mahmudul Hasan',
        author_role: 'Swing Trader · Chattogram',
        rating: 5,
        title: 'Best Bangla + English psychology breakdown I have read',
        body: 'Having Bangla and English side by side makes complex ideas like loss aversion and FOMO crystal clear. The 5-point pre-trade checklist sits right next to my monitor every morning.',
        verified: 1,
        featured: 1,
        helpful_count: 24,
      },
      {
        product_id: 'complete',
        author_name: 'Nusrat Jahan',
        author_role: 'Forex & Crypto Trader · Sylhet',
        rating: 5,
        title: 'Instant license unlock and clean structured library',
        body: 'Paid via bKash, received my NTP key shortly after verification, and downloaded all 7 guides and Excel sheets from Pro Access. Everything is practical without fake profit hype.',
        verified: 1,
        featured: 1,
        helpful_count: 15,
      },
      {
        product_id: 'forex',
        author_name: 'Sajjad Hossain',
        author_role: 'Prop Challenge Trader · Dhaka',
        rating: 5,
        title: 'Cleanest 500-trade Excel journal for risk control',
        body: 'The automated monthly stats and risk discipline columns forced me to stick to 1% risk per trade. No bloated macros that break on Mac or Google Sheets.',
        verified: 1,
        featured: 0,
        helpful_count: 11,
      },
      {
        product_id: 'liquidity',
        author_name: 'Arifur Rahman',
        author_role: 'Gold Scalper · Rajshahi',
        rating: 4,
        title: 'Clear sweep & retest visual explanation',
        body: 'Short, direct, and easy to study before London open. The annotated Gold sweep example helped me stop shorting too early before stop-hunts finish.',
        verified: 1,
        featured: 0,
        helpful_count: 8,
      },
      {
        product_id: 'pro',
        author_name: 'Farhan Ahmed',
        author_role: 'Index & FX Trader · Dhaka',
        rating: 5,
        title: 'Works smoothly offline and keeps my data private',
        body: 'I love that I do not have to pay a monthly subscription. Multiple journals let me separate my funded evaluation account from my personal account cleanly.',
        verified: 1,
        featured: 1,
        helpful_count: 14,
      },
    ];

    const insertRev = db.prepare(`
      INSERT INTO reviews (
        product_id, author_name, author_role, rating, title, body, verified, featured, status, helpful_count, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'approved', ?, ?)
    `);

    for (const r of seedReviews) {
      insertRev.run(
        r.product_id,
        r.author_name,
        r.author_role,
        r.rating,
        r.title,
        r.body,
        r.verified,
        r.featured,
        r.helpful_count,
        now
      );
    }
  }
}

export function getAllSettings(db: DatabaseSync): Record<string, string> {
  const rows = db.prepare('SELECT k, v FROM settings').all() as Array<{ k: string; v: string }>;
  const map: Record<string, string> = {};
  for (const r of rows) map[r.k] = r.v;
  return map;
}

export function getPublicSettings(db: DatabaseSync): Record<string, string> {
  const all = getAllSettings(db);
  return {
    store_name: all.store_name || 'NAYMUL TRADE',
    whatsapp: all.whatsapp || '',
    email: all.email || '',
    site_url: all.site_url || 'https://YOUR-DOMAIN.com',
    usd_bdt_rate: all.usd_bdt_rate || '122',
    offer_ends_at: all.offer_ends_at || '',
    main_pro_product: all.main_pro_product || 'pro',
    max_devices: all.max_devices || '3',
    max_downloads: all.max_downloads || '10',
    pro_offline_days: all.pro_offline_days || '7',
    show_key_on_order_page: all.show_key_on_order_page || '1',
    bkash_number: all.bkash_number || '',
    nagad_number: all.nagad_number || '',
    rocket_number: all.rocket_number || '',
    bank_details: all.bank_details || '',
    binance_pay_id: all.binance_pay_id || '',
    usdt_trc20_wallet: all.usdt_trc20_wallet || '',
    paypal_email: all.paypal_email || '',
  };
}

export function isOfferActive(settings: Record<string, string>): boolean {
  const ends = (settings.offer_ends_at || '').trim();
  if (!ends) return true; // cleared offer end keeps sale on forever per screenshot note
  const ts = Date.parse(ends);
  if (Number.isNaN(ts)) return true;
  return ts > Date.now();
}

export function computeEffectivePrice(p: ProductRow, offerActive: boolean): number {
  if (offerActive) return Number(p.sale_price);
  return p.after_offer_price > 0 ? Number(p.after_offer_price) : Number(p.list_price);
}

export function formatProductForClient(p: ProductRow, settings: Record<string, string>) {
  const offerActive = isOfferActive(settings);
  const rate = Math.max(1, Number(settings.usd_bdt_rate) || 122);
  const effectivePrice = computeEffectivePrice(p, offerActive);
  const effectiveBdt = p.currency === 'USD' ? Math.round(effectivePrice * rate) : Math.round(effectivePrice);
  const effectiveUsd = p.currency === 'USD' ? effectivePrice : Number((effectivePrice / rate).toFixed(2));
  const discountPct =
    p.list_price > effectivePrice && p.list_price > 0
      ? Math.round(((p.list_price - effectivePrice) / p.list_price) * 100)
      : 0;

  let bullets: string[] = [];
  let chips: string[] = [];
  let previewImages: string[] = [];
  let includedIds: string[] = [];
  try { bullets = JSON.parse(p.bullets || '[]'); } catch { bullets = []; }
  try { chips = JSON.parse(p.chips || '[]'); } catch { chips = []; }
  try { previewImages = JSON.parse(p.preview_images || '[]'); } catch { previewImages = []; }
  try { includedIds = JSON.parse(p.included_ids || '[]'); } catch { includedIds = []; }

  return {
    id: p.id,
    name: p.name,
    category: p.category,
    badge: p.badge,
    tagline: p.tagline,
    short_text: p.short_text,
    long_description: p.long_description,
    bullets,
    chips,
    format: p.format,
    currency: p.currency,
    list_price: p.list_price,
    sale_price: p.sale_price,
    after_offer_price: p.after_offer_price,
    effective_price: effectivePrice,
    effective_bdt: effectiveBdt,
    effective_usd: effectiveUsd,
    discount_pct: discountPct,
    cover_image: p.cover_image,
    preview_images: previewImages,
    included_ids: includedIds,
    has_file: Boolean(p.file_name),
    file_original_name: p.file_original_name,
    file_size: p.file_size,
    type: p.type,
    enabled: Boolean(p.enabled),
    sort_order: p.sort_order,
  };
}
