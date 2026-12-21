import i18n from '../i18n';

interface ErrorLike {
  message?: unknown;
  details?: unknown;
  hint?: unknown;
  code?: unknown;
  statusCode?: unknown;
}

export class AppError extends Error {
  code?: string;
  hint?: string;
  details?: string;

  constructor(
    message: string,
    meta?: { code?: string; hint?: string; details?: string }
  ) {
    super(message);
    this.name = 'AppError';
    this.code = meta?.code;
    this.hint = meta?.hint;
    this.details = meta?.details;
  }
}

export interface AppErrorInfo {
  title: string;
  userMessage: string;
  technicalDetail: string;
}

function extractMeta(error: unknown): {
  rawMessage: string;
  code?: string;
  hint?: string;
  details?: string;
} {
  if (error instanceof AppError) {
    return {
      rawMessage: error.message,
      code: error.code,
      hint: error.hint,
      details: error.details,
    };
  }

  if (error instanceof Error) {
    return {
      rawMessage: error.message || error.name || 'Unknown Error',
    };
  }

  if (typeof error === 'string') {
    return { rawMessage: error.trim() || 'Unknown Error' };
  }

  if (typeof error === 'object' && error !== null) {
    const err = error as ErrorLike;
    const rawMessage =
      typeof err.message === 'string' && err.message.trim()
        ? err.message.trim()
        : '';
    const code =
      typeof err.code === 'string' && err.code.trim()
        ? err.code.trim()
        : typeof err.statusCode === 'number'
          ? String(err.statusCode)
          : undefined;
    const hint =
      typeof err.hint === 'string' && err.hint.trim()
        ? err.hint.trim()
        : undefined;
    const details =
      typeof err.details === 'string' && err.details.trim()
        ? err.details.trim()
        : undefined;

    if (rawMessage) {
      return { rawMessage, code, hint, details };
    }

    try {
      const serialized = JSON.stringify(error, null, 2);
      return { rawMessage: serialized || 'Unknown Error', code, hint, details };
    } catch {
      return { rawMessage: 'Unserializable error object', code, hint, details };
    }
  }

  return { rawMessage: String(error) };
}

export function toAppError(error: unknown, fallback = 'Unknown Error'): AppError {
  if (error instanceof AppError) return error;
  const meta = extractMeta(error);
  return new AppError(meta.rawMessage || fallback, {
    code: meta.code,
    hint: meta.hint,
    details: meta.details,
  });
}

/**
 * Standart Error, Supabase PostgrestError (düz obje) veya string hataları
 * "[object Object]" olmadan okunabilir tek metne çevirir.
 */
export function getErrorMessage(error: unknown): string {
  const { rawMessage, code, hint, details } = extractMeta(error);
  const parts: string[] = [rawMessage];
  if (code) parts.push(`Kod: ${code}`);
  if (hint) parts.push(hint);
  else if (details) parts.push(details);
  return parts.join('\n');
}

/**
 * Teknik hataları kullanıcıya anlaşılır TR/EN açıklama + teknik detay
 * olarak ayırıp ErrorModal pop-up'ına hazırlar.
 */
export function parseAppError(error: unknown, customTitle?: string): AppErrorInfo {
  const { rawMessage, code, hint, details } = extractMeta(error);
  const lower = `${rawMessage} ${hint ?? ''} ${details ?? ''}`.toLowerCase();
  const title = customTitle ?? i18n.t('errors.title');

  let userMessage = i18n.t('errors.unknown');

  if (code === '42501' || lower.includes('permission denied')) {
    userMessage = lower.includes('row-level security')
      ? i18n.t('errors.rlsViolation')
      : i18n.t('errors.permissionDenied');
  } else if (lower.includes('row-level security')) {
    userMessage = i18n.t('errors.rlsViolation');
  } else if (code === '23505' || lower.includes('duplicate key')) {
    userMessage = i18n.t('errors.duplicate');
  } else if (code === '23514' || lower.includes('check constraint')) {
    userMessage = i18n.t('errors.checkConstraint');
  } else if (code === 'PGRST204' || lower.includes('schema cache')) {
    userMessage = i18n.t('errors.missingColumn');
  } else if (
    code === '42P01' ||
    code === 'PGRST205' ||
    lower.includes('does not exist') ||
    lower.includes('could not find the table')
  ) {
    userMessage = i18n.t('errors.missingTable');
  } else if (
    lower.includes('network request failed') ||
    lower.includes('failed to fetch') ||
    lower.includes('timeout')
  ) {
    userMessage = i18n.t('errors.network');
  } else if (
    lower.includes('jwt') ||
    lower.includes('not authenticated') ||
    lower.includes('session')
  ) {
    userMessage = i18n.t('errors.authExpired');
  } else if (lower.includes('invalid login credentials')) {
    userMessage = i18n.t('errors.invalidCredentials');
  } else if (lower.includes('bucket') || lower.includes('storage')) {
    userMessage = i18n.t('errors.storage');
  }

  const techLines: string[] = [];
  if (code) techLines.push(`Code: ${code}`);
  if (rawMessage) techLines.push(rawMessage);
  if (hint) techLines.push(`Hint: ${hint}`);
  if (details) techLines.push(`Details: ${details}`);

  return {
    title,
    userMessage,
    technicalDetail: techLines.join('\n') || rawMessage,
  };
}
