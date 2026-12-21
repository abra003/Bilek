import type { Complication, StyleTag } from '../types';

export const STYLE_TAGS: readonly StyleTag[] = [
  'Günlük',
  'Spor',
  'Dalgıç',
  'Klasik',
  'Dijital',
  'Pilot',
  'Kronograf',
  'GMT',
  'Dress',
  'Arazi',
  'Lüks Spor',
  'Akıllı',
] as const;

export const STYLE_TAG_I18N_KEY: Record<StyleTag, string> = {
  Günlük: 'styles.daily',
  Spor: 'styles.sport',
  Dalgıç: 'styles.diver',
  Klasik: 'styles.classic',
  Dijital: 'styles.digital',
  Pilot: 'styles.pilot',
  Kronograf: 'styles.chronograph',
  GMT: 'styles.gmt',
  Dress: 'styles.dress',
  Arazi: 'styles.field',
  'Lüks Spor': 'styles.luxurySport',
  Akıllı: 'styles.smart',
};

export const COMPLICATIONS: readonly Complication[] = [
  'Tarih',
  'Gün-Tarih',
  'Kronograf',
  'GMT',
  'Ay Fazı',
  'Güç Rezervi',
  'Takimetre',
  'Küçük Saniye',
  'Dünya Saati',
  'Alarm',
  'Yıllık Takvim',
  'Tourbillon',
] as const;

export const COMPLICATION_I18N_KEY: Record<Complication, string> = {
  Tarih: 'complications.date',
  'Gün-Tarih': 'complications.dayDate',
  Kronograf: 'complications.chronograph',
  GMT: 'complications.gmt',
  'Ay Fazı': 'complications.moonphase',
  'Güç Rezervi': 'complications.powerReserve',
  Takimetre: 'complications.tachymeter',
  'Küçük Saniye': 'complications.smallSeconds',
  'Dünya Saati': 'complications.worldTime',
  Alarm: 'complications.alarm',
  'Yıllık Takvim': 'complications.annualCalendar',
  Tourbillon: 'complications.tourbillon',
};

export interface DialColorOption {
  hex: string;
  key: string;
}

export const DIAL_COLOR_PALETTE: readonly DialColorOption[] = [
  { hex: '#111111', key: 'dialColors.black' },
  { hex: '#1D3557', key: 'dialColors.navy' },
  { hex: '#F4EFE1', key: 'dialColors.cream' },
  { hex: '#E5E7EB', key: 'dialColors.silver' },
  { hex: '#1B4332', key: 'dialColors.green' },
  { hex: '#5B1A22', key: 'dialColors.burgundy' },
  { hex: '#D4AF37', key: 'dialColors.champagne' },
  { hex: '#89A4B8', key: 'dialColors.iceBlue' },
  { hex: '#4A4E54', key: 'dialColors.slate' },
  { hex: '#1D4E4F', key: 'dialColors.teal' },
  { hex: '#3E2723', key: 'dialColors.bronze' },
  { hex: '#FFFFFF', key: 'dialColors.white' },
] as const;
