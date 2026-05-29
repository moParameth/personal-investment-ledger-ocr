// ============================================================
// Core Data Types for Personal Investment Ledger
// ============================================================

export type Platform = 'Webull' | 'Binance TH' | 'GoldNow' | 'Manual' | string;
export type AssetType = 'ETF' | 'Crypto' | 'Gold' | 'Cash' | string;
export type TransactionType = 'BUY' | 'SELL' | 'FEE' | 'DIVIDEND';
export type Currency = 'THB' | 'USD' | 'USDT' | string;
export type TransactionSource = 'MANUAL' | 'OCR' | 'IMPORT';
export type DcaFrequency = 'MONTHLY' | 'TWICE_MONTHLY';

// ----------------------------------------------------------
// Transaction
// ----------------------------------------------------------
export interface Transaction {
  id: string;
  date: string; // ISO date string YYYY-MM-DD
  platform: Platform;
  assetType: AssetType;
  assetSymbol: string;
  transactionType: TransactionType;
  quantity: number;
  price: number;
  currency: Currency;
  fxRateToTHB: number;
  fee: number;
  feeCurrency: Currency;
  grossAmount: number; // quantity * price
  netAmount: number; // grossAmount +/- fee
  source: TransactionSource;
  evidenceId?: string;
  ocrConfidence?: number;
  note?: string;
  dcaPlanId?: string;
  createdAt: string;
  updatedAt: string;
}

// ----------------------------------------------------------
// Evidence File (uploaded slips / receipts / screenshots)
// ----------------------------------------------------------
export interface EvidenceFile {
  id: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  imageDataUrl?: string; // base64 data URL
  ocrText?: string;
  linkedTransactionId?: string;
  createdAt: string;
}

// ----------------------------------------------------------
// DCA Plan
// ----------------------------------------------------------
export interface DcaPlan {
  id: string;
  name: string;
  platform: Platform;
  assetType: AssetType;
  assetSymbol: string;
  amountPerRound: number;
  currency: Currency;
  frequency: DcaFrequency;
  dayOfMonth1: number;
  dayOfMonth2?: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// ----------------------------------------------------------
// Position (derived from transactions — not stored directly)
// ----------------------------------------------------------
export interface Position {
  assetSymbol: string;
  assetType: AssetType;
  quantity: number;
  totalCostTHB: number;
  averageCostTHB: number;
  realizedGainTHB: number;
  lastUpdated: string;
}

// ----------------------------------------------------------
// Manual Price Entry (for dashboard unrealized gain)
// ----------------------------------------------------------
export interface ManualPrice {
  assetSymbol: string;
  price: number;
  currency: Currency;
  fxRateToTHB: number;
  updatedAt: string;
}

// ----------------------------------------------------------
// App Settings
// ----------------------------------------------------------
export interface AppSettings {
  id: string; // always "default"
  keepEvidenceImage: boolean;
  manualPrices: ManualPrice[];
  theme: 'light' | 'dark' | 'system';
  createdAt: string;
  updatedAt: string;
}

// ----------------------------------------------------------
// Backup File Structure
// ----------------------------------------------------------
export interface BackupFile {
  version: string;
  exportedAt: string;
  transactions: Transaction[];
  evidenceFiles: EvidenceFile[];
  dcaPlans: DcaPlan[];
  appSettings: AppSettings;
}

// ----------------------------------------------------------
// Dashboard Summary (computed)
// ----------------------------------------------------------
export interface DashboardSummary {
  totalCostTHB: number;
  estimatedValueTHB: number;
  unrealizedGainTHB: number;
  realizedGainTHB: number;
  positions: Position[];
  allocationByType: { assetType: string; valueTHB: number; percentage: number }[];
}

// ----------------------------------------------------------
// Realized Gain Row (computed for display)
// ----------------------------------------------------------
export interface RealizedGainRow {
  transactionId: string;
  date: string;
  platform: Platform;
  assetSymbol: string;
  assetType: AssetType;
  quantitySold: number;
  sellProceedsTHB: number;
  costBasisTHB: number;
  feeTHB: number;
  realizedGainTHB: number;
  gainPercentage: number;
}

// ----------------------------------------------------------
// OCR Result (intermediate before user review)
// ----------------------------------------------------------
export interface OcrResult {
  rawText: string;
  confidence: number;
  detectedPlatform: Platform;
  extractedFields: Partial<{
    date: string;
    platform: Platform;
    assetType: AssetType;
    assetSymbol: string;
    transactionType: TransactionType;
    quantity: number;
    price: number;
    currency: Currency;
    fee: number;
    grossAmount: number;
    netAmount: number;
  }>;
}
