import { format } from 'date-fns';

/**
 * Generate a unique ID using timestamp + random string.
 */
export function generateId(): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 10);
  return `${timestamp}-${random}`;
}

/**
 * Get today's date as YYYY-MM-DD.
 */
export function todayISO(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

/**
 * Format a number as THB currency.
 */
export function formatTHB(amount: number): string {
  return new Intl.NumberFormat('th-TH', {
    style: 'currency',
    currency: 'THB',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Format a number as USD currency.
 */
export function formatUSD(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Format a number with specified decimal places.
 */
export function formatNumber(num: number, decimals: number = 2): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(num);
}

/**
 * Format a quantity — use more decimal places for crypto.
 */
export function formatQuantity(quantity: number, assetType: string): string {
  const decimals = assetType === 'Crypto' ? 8 : assetType === 'Gold' ? 4 : 4;
  return formatNumber(quantity, decimals);
}

/**
 * Format a date string for display.
 */
export function formatDate(dateStr: string): string {
  try {
    const date = new Date(dateStr);
    return format(date, 'dd MMM yyyy');
  } catch {
    return dateStr;
  }
}

/**
 * Format a date string with time for display.
 */
export function formatDateTime(dateStr: string): string {
  try {
    const date = new Date(dateStr);
    return format(date, 'dd MMM yyyy HH:mm');
  } catch {
    return dateStr;
  }
}

/**
 * Calculate percentage change.
 */
export function percentChange(current: number, original: number): number {
  if (original === 0) return 0;
  return ((current - original) / original) * 100;
}

/**
 * Clamp a number between min and max.
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Parse a numeric string, returning 0 if invalid.
 */
export function safeParseNumber(value: string): number {
  const num = parseFloat(value);
  return isNaN(num) ? 0 : num;
}

/**
 * Get current year/month for filtering.
 */
export function getCurrentYearMonth(): { year: number; month: number } {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

/**
 * Get platform color for UI.
 */
export function getPlatformColor(platform: string): string {
  switch (platform) {
    case 'Webull': return '#00d09c';
    case 'Binance TH': return '#f0b90b';
    case 'GoldNow': return '#d4a843';
    case 'Manual': return '#8b8b8b';
    default: return '#6366f1';
  }
}

/**
 * Get asset type color for UI.
 */
export function getAssetTypeColor(assetType: string): string {
  switch (assetType) {
    case 'ETF': return '#6366f1';
    case 'Crypto': return '#f59e0b';
    case 'Gold': return '#d4a843';
    case 'Cash': return '#10b981';
    default: return '#8b8b8b';
  }
}

/**
 * Get asset type icon name for lucide-react.
 */
export function getAssetTypeIcon(assetType: string): string {
  switch (assetType) {
    case 'ETF': return 'TrendingUp';
    case 'Crypto': return 'Bitcoin';
    case 'Gold': return 'Gem';
    case 'Cash': return 'Banknote';
    default: return 'CircleDollarSign';
  }
}

/**
 * File size in human-readable format.
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
