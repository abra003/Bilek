export type StyleTag =
  | 'Günlük'
  | 'Spor'
  | 'Dalgıç'
  | 'Klasik'
  | 'Dijital'
  | 'Pilot'
  | 'Kronograf'
  | 'GMT'
  | 'Dress'
  | 'Arazi'
  | 'Lüks Spor'
  | 'Akıllı';

export type Complication =
  | 'Tarih'
  | 'Gün-Tarih'
  | 'Kronograf'
  | 'GMT'
  | 'Ay Fazı'
  | 'Güç Rezervi'
  | 'Takimetre'
  | 'Küçük Saniye'
  | 'Dünya Saati'
  | 'Alarm'
  | 'Yıllık Takvim'
  | 'Tourbillon';

export type SupportedLanguage = 'tr' | 'en';

export type StatsFilter = 'month' | 'year' | 'all';

export type WrappedFilter = StatsFilter | 'week' | 'prev_year';

export interface Watch {
  id: string;
  user_id: string;
  name: string;
  brand: string | null;
  nickname: string | null;
  reference_number: string | null;
  dial_color: string | null;
  style_tag: StyleTag;
  complications: Complication[];
  is_wishlist: boolean;
  last_service_date: string | null;
  service_interval_months: number | null;
  purchase_date: string | null;
  purchase_price: number | null;
  purchase_currency: string | null;
  photo_url: string | null;
  photos: string[];
  created_at: string;
}

export interface WatchInput {
  name: string;
  brand?: string | null;
  nickname?: string | null;
  reference_number?: string | null;
  dial_color: string | null;
  style_tag: StyleTag;
  complications?: Complication[];
  is_wishlist?: boolean;
  photo_uri?: string | null;
}

export interface WatchUpdateInput {
  name: string;
  brand: string | null;
  nickname: string | null;
  reference_number: string | null;
  dial_color: string | null;
  style_tag: StyleTag;
  complications: Complication[];
  is_wishlist?: boolean;
  last_service_date?: string | null;
  service_interval_months?: number | null;
  purchase_date?: string | null;
  purchase_price?: number | null;
  purchase_currency?: string | null;
  photo_url: string | null;
  photos: string[];
}

export interface WristLog {
  id: string;
  user_id: string;
  watch_id: string;
  logged_date: string; // YYYY-MM-DD (yerel tarih)
  is_backdated: boolean;
  note: string | null;
  created_at: string;
}

export interface PopularWatch {
  id: string;
  brand: string;
  name: string;
  reference_number?: string;
  dial_color: string;
  style_tag: StyleTag;
}

export interface WatchCountItem {
  watch: Watch;
  count: number;
  percentage: number;
}

export interface HeatmapDay {
  date: string; // YYYY-MM-DD
  count: number;
  primaryColor: string | null;
}

export interface StyleBreakdownItem {
  style: StyleTag;
  count: number;
  percentage: number;
}

export interface ColorBreakdownItem {
  hex: string;
  count: number;
  percentage: number;
}

export interface WrappedStats {
  periodLabel: string;
  totalLogs: number;
  totalUniqueDays: number;
  totalWatches: number;
  topWatch: WatchCountItem | null;
  boxKeeper: WatchCountItem | null;
  longestStreak: number;
  currentStreak: number;
  topStyles: StyleBreakdownItem[];
  topColors: ColorBreakdownItem[];
  topThree: WatchCountItem[];
}
