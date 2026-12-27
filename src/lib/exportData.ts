import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import type { Watch, WristLog } from '../types';

function escapeCsv(val: unknown): string {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildCsvContent(watches: Watch[], logs: WristLog[]): string {
  const watchMap = new Map(watches.map((w) => [w.id, w]));
  const lines: string[] = [];

  lines.push(
    [
      'Type',
      'ID',
      'Brand',
      'Name',
      'Nickname',
      'Reference',
      'Style',
      'Complications',
      'DialColor',
      'Wishlist',
      'LastServiceDate',
      'ServiceIntervalMonths',
      'PurchaseDate',
      'PurchasePrice',
      'PurchaseCurrency',
      'LoggedDate',
      'Note',
    ].join(',')
  );

  for (const w of watches) {
    lines.push(
      [
        'WATCH',
        w.id,
        w.brand ?? '',
        w.name,
        w.nickname ?? '',
        w.reference_number ?? '',
        w.style_tag,
        (w.complications ?? []).join('; '),
        w.dial_color ?? '',
        w.is_wishlist ? 'true' : 'false',
        w.last_service_date ?? '',
        w.service_interval_months ?? '',
        w.purchase_date ?? '',
        w.purchase_price ?? '',
        w.purchase_currency ?? '',
        '',
        '',
      ]
        .map(escapeCsv)
        .join(',')
    );
  }

  for (const log of logs) {
    const w = watchMap.get(log.watch_id);
    lines.push(
      [
        'WRIST_LOG',
        log.id,
        w?.brand ?? '',
        w?.name ?? log.watch_id,
        w?.nickname ?? '',
        w?.reference_number ?? '',
        w?.style_tag ?? '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        log.logged_date,
        log.note ?? '',
      ]
        .map(escapeCsv)
        .join(',')
    );
  }

  return lines.join('\n');
}

export async function exportCollectionData(
  format: 'csv' | 'json',
  watches: Watch[],
  logs: WristLog[]
): Promise<void> {
  const dateTag = new Date().toISOString().slice(0, 10);
  const filename = `bilek_backup_${dateTag}.${format}`;
  const mimeType = format === 'json' ? 'application/json' : 'text/csv';

  const content =
    format === 'json'
      ? JSON.stringify(
          {
            exported_at: new Date().toISOString(),
            watches,
            wrist_logs: logs,
          },
          null,
          2
        )
      : buildCsvContent(watches, logs);

  if (Platform.OS === 'web') {
    const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return;
  }

  const file = new File(Paths.cache, filename);
  if (file.exists) {
    file.delete();
  }
  file.create();
  file.write(content);

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(file.uri, {
      mimeType,
      dialogTitle: filename,
    });
  }
}
