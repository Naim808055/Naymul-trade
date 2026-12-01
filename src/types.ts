export interface PublicSettings {
  store_name: string;
  whatsapp: string;
  email: string;
  site_url: string;
  usd_bdt_rate: string;
  offer_ends_at: string;
  main_pro_product: string;
  max_devices: string;
  max_downloads: string;
  pro_offline_days: string;
  show_key_on_order_page: string;
  bkash_number: string;
  nagad_number: string;
  rocket_number: string;
  bank_details: string;
  binance_pay_id: string;
  usdt_trc20_wallet: string;
  paypal_email: string;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  badge: string;
  tagline: string;
  short_text: string;
  long_description: string;
  bullets: string[];
  chips: string[];
  format: string;
  currency: 'BDT' | 'USD';
  list_price: number;
  sale_price: number;
  after_offer_price: number;
  effective_price: number;
  effective_bdt: number;
  effective_usd: number;
  discount_pct: number;
  cover_image: string;
  preview_images: string[];
  included_ids: string[];
  has_file: boolean;
  file_original_name: string;
  file_size: number;
  file_name?: string;
  type: 'download' | 'pro';
  enabled: boolean;
  sort_order: number;
}

export interface Review {
  id: number;
  product_id: string;
  author_name: string;
  author_role: string;
  rating: number;
  title: string;
  body: string;
  verified: number;
  featured: number;
  status?: string;
  helpful_count: number;
  created_at: string;
}

export interface LicenseSessionInfo {
  authenticated: boolean;
  customerName: string;
  licenseKey: string;
  hasPro: boolean;
  devicesUsed: number;
  maxDevices: number;
  maxDownloads?: number;
  downloadCounts?: Record<string, number>;
  library: Product[];
}

export interface ProTrade {
  id: string;
  journal: string;
  date: string;
  pair: string;
  direction: 'Buy' | 'Sell';
  session: 'Asia' | 'London' | 'New York';
  entry: number;
  exit: number;
  risk: number;
  netPl: number;
  setup: string;
  emotion: string;
  why: string;
  lesson: string;
  screenshot?: string;
}

export interface ProNote {
  id: string;
  title: string;
  category: string;
  content: string;
  updatedAt: string;
}
