import type { OcrResult, Platform, TransactionType } from '../../types';

/**
 * Detect platform from OCR text.
 */
export function detectPlatform(text: string): Platform {
  const lower = text.toLowerCase();

  if (lower.includes('binance') || (lower.includes('btc') && lower.includes('thb'))) {
    return 'Binance TH';
  }
  if (
    lower.includes('goldnow') ||
    lower.includes('gold now') ||
    lower.includes('ทอง') ||
    lower.includes('ฮั่วเซ่งเฮง')
  ) {
    return 'GoldNow';
  }
  if (lower.includes('webull') || (lower.includes('filled') && lower.includes('symbol'))) {
    return 'Webull';
  }

  return 'Manual';
}

/**
 * Try to extract a date from text.
 */
function extractDate(text: string): string | undefined {
  // Match YYYY-MM-DD
  const isoMatch = text.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) return isoMatch[0];

  // Match DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = text.match(/(\d{2})[\/\-](\d{2})[\/\-](\d{4})/);
  if (dmyMatch) {
    const [, d, m, y] = dmyMatch;
    return `${y}-${m}-${d}`;
  }

  // Match MM/DD/YYYY
  const mdyMatch = text.match(/(\d{2})\/(\d{2})\/(\d{4})/);
  if (mdyMatch) {
    const [, m, d, y] = mdyMatch;
    return `${y}-${m}-${d}`;
  }

  return undefined;
}

/**
 * Try to detect transaction type from text.
 */
function extractTransactionType(text: string): TransactionType | undefined {
  const lower = text.toLowerCase();
  if (lower.includes('buy') || lower.includes('ซื้อ') || lower.includes('purchase')) {
    return 'BUY';
  }
  if (lower.includes('sell') || lower.includes('ขาย') || lower.includes('sold')) {
    return 'SELL';
  }
  return undefined;
}

/**
 * Try to extract numbers that might be quantities, prices, or amounts.
 * Returns array of extracted numbers sorted descending.
 */
function extractNumbers(text: string): number[] {
  // Match numbers with optional commas and decimals
  const matches = text.match(/[\d,]+\.?\d*/g) ?? [];
  return matches
    .map((m) => parseFloat(m.replace(/,/g, '')))
    .filter((n) => !isNaN(n) && n > 0)
    .sort((a, b) => b - a);
}

/**
 * Extract asset symbol from text.
 */
function extractAssetSymbol(text: string, platform: Platform): string | undefined {
  const upper = text.toUpperCase();

  if (platform === 'Binance TH') {
    if (upper.includes('BTC')) return 'BTC';
    if (upper.includes('ETH')) return 'ETH';
    if (upper.includes('USDT')) return 'USDT';
  }

  if (platform === 'GoldNow') {
    return 'GOLD';
  }

  if (platform === 'Webull') {
    // Try to find stock symbols (2-5 uppercase letters)
    const symbolMatch = upper.match(/\b([A-Z]{2,5})\b/g);
    if (symbolMatch) {
      const excluded = ['BUY', 'SELL', 'USD', 'THB', 'FEE', 'QTY', 'DATE', 'TIME', 'TOTAL'];
      const candidate = symbolMatch.find((s) => !excluded.includes(s));
      if (candidate) return candidate;
    }
  }

  return undefined;
}

/**
 * Parse OCR text and extract structured fields.
 * All extracted fields are suggestions — user must review.
 */
export function parseOcrText(text: string): OcrResult['extractedFields'] & { detectedPlatform: Platform } {
  const platform = detectPlatform(text);
  const date = extractDate(text);
  const transactionType = extractTransactionType(text);
  const assetSymbol = extractAssetSymbol(text, platform);
  const numbers = extractNumbers(text);

  let assetType: string | undefined;
  let currency: string | undefined;
  let quantity: number | undefined;
  let price: number | undefined;
  let grossAmount: number | undefined;
  let fee: number | undefined;

  // Platform-specific parsing
  switch (platform) {
    case 'Binance TH':
      assetType = 'Crypto';
      currency = 'THB';
      // For Binance TH: usually gross amount (largest), price, quantity (smallest BTC amount), fee
      if (numbers.length >= 3) {
        grossAmount = numbers[0]; // Largest number is usually the total THB amount
        price = numbers.length > 2 ? numbers[1] : undefined;
        // BTC quantity is usually a small decimal
        quantity = numbers.find((n) => n < 1);
      }
      break;

    case 'GoldNow':
      assetType = 'Gold';
      currency = 'THB';
      if (numbers.length >= 2) {
        grossAmount = numbers[0];
        price = numbers.length > 1 ? numbers[1] : undefined;
        quantity = numbers.length > 2 ? numbers[2] : undefined;
      }
      break;

    case 'Webull':
      assetType = 'ETF';
      currency = 'USD';
      if (numbers.length >= 2) {
        price = numbers.find((n) => n > 1 && n < 10000);
        quantity = numbers.find((n) => n >= 1 && n <= 1000 && n !== price);
        grossAmount = price && quantity ? price * quantity : numbers[0];
      }
      break;

    default:
      break;
  }

  // Try to find fee — usually a small number
  if (!fee && numbers.length > 0) {
    fee = numbers.find((n) => n < 100 && n !== quantity && n !== price && n !== grossAmount);
  }

  return {
    detectedPlatform: platform,
    date,
    platform,
    assetType,
    assetSymbol,
    transactionType,
    quantity,
    price,
    currency,
    grossAmount,
    fee: fee ?? 0,
  };
}
