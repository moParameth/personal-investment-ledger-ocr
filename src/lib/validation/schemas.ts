import { z } from 'zod';

// ============================================================
// Zod Validation Schemas
// ============================================================

// ----------------------------------------------------------
// Transaction Schema
// ----------------------------------------------------------
export const transactionSchema = z.object({
  id: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  platform: z.string().min(1, 'Platform is required'),
  assetType: z.string().min(1, 'Asset type is required'),
  assetSymbol: z.string().min(1, 'Asset symbol is required'),
  transactionType: z.enum(['BUY', 'SELL', 'FEE', 'DIVIDEND']),
  quantity: z.number().positive('Quantity must be positive'),
  price: z.number().nonnegative('Price must not be negative'),
  currency: z.string().min(1, 'Currency is required'),
  fxRateToTHB: z.number().positive('FX rate must be positive'),
  fee: z.number().nonnegative('Fee must not be negative'),
  feeCurrency: z.string().min(1, 'Fee currency is required'),
  grossAmount: z.number().nonnegative('Gross amount must not be negative'),
  netAmount: z.number(),
  source: z.enum(['MANUAL', 'OCR', 'IMPORT']),
  evidenceId: z.string().optional(),
  ocrConfidence: z.number().min(0).max(100).optional(),
  note: z.string().optional(),
  dcaPlanId: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type TransactionInput = z.infer<typeof transactionSchema>;

// ----------------------------------------------------------
// Evidence File Schema
// ----------------------------------------------------------
export const evidenceFileSchema = z.object({
  id: z.string().min(1),
  fileName: z.string().min(1),
  fileType: z.string().min(1),
  fileSize: z.number().nonnegative(),
  imageDataUrl: z.string().optional(),
  ocrText: z.string().optional(),
  linkedTransactionId: z.string().optional(),
  createdAt: z.string(),
});

// ----------------------------------------------------------
// DCA Plan Schema
// ----------------------------------------------------------
export const dcaPlanSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1, 'Plan name is required'),
  platform: z.string().min(1, 'Platform is required'),
  assetType: z.string().min(1, 'Asset type is required'),
  assetSymbol: z.string().min(1, 'Asset symbol is required'),
  amountPerRound: z.number().positive('Amount per round must be positive'),
  currency: z.string().min(1, 'Currency is required'),
  frequency: z.enum(['MONTHLY', 'TWICE_MONTHLY']),
  dayOfMonth1: z.number().min(1).max(31),
  dayOfMonth2: z.number().min(1).max(31).optional(),
  isActive: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

// ----------------------------------------------------------
// Manual Price Schema
// ----------------------------------------------------------
export const manualPriceSchema = z.object({
  assetSymbol: z.string().min(1),
  price: z.number().nonnegative(),
  currency: z.string().min(1),
  fxRateToTHB: z.number().positive(),
  updatedAt: z.string(),
});

// ----------------------------------------------------------
// App Settings Schema
// ----------------------------------------------------------
export const appSettingsSchema = z.object({
  id: z.string(),
  keepEvidenceImage: z.boolean(),
  manualPrices: z.array(manualPriceSchema),
  theme: z.enum(['light', 'dark', 'system']),
  createdAt: z.string(),
  updatedAt: z.string(),
});

// ----------------------------------------------------------
// Backup File Schema
// ----------------------------------------------------------
export const backupFileSchema = z.object({
  version: z.string().min(1),
  exportedAt: z.string(),
  transactions: z.array(transactionSchema),
  evidenceFiles: z.array(evidenceFileSchema),
  dcaPlans: z.array(dcaPlanSchema),
  appSettings: appSettingsSchema,
});

// ----------------------------------------------------------
// Transaction Form Validation (subset for user input)
// ----------------------------------------------------------
export const transactionFormSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Valid date is required'),
  platform: z.string().min(1, 'Platform is required'),
  assetType: z.string().min(1, 'Asset type is required'),
  assetSymbol: z.string().min(1, 'Asset symbol is required'),
  transactionType: z.enum(['BUY', 'SELL', 'FEE', 'DIVIDEND']),
  quantity: z.number().positive('Quantity must be greater than 0'),
  price: z.number().positive('Price must be greater than 0'),
  currency: z.string().min(1, 'Currency is required'),
  fxRateToTHB: z.number().positive('FX rate must be greater than 0'),
  fee: z.number().nonnegative('Fee cannot be negative'),
  feeCurrency: z.string().min(1, 'Fee currency is required'),
  note: z.string().optional(),
  dcaPlanId: z.string().optional(),
});

export type TransactionFormInput = z.infer<typeof transactionFormSchema>;
