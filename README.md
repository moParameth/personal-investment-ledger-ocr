# Personal Investment Ledger OCR

A mobile-first, local-first, OCR-assisted personal investment ledger for tracking ETF, Crypto, and Gold DCA investments. All data stays in your browser — no backend, no accounts, no data uploads.

## 🎯 What It Does

- **Record BUY and SELL transactions** for ETF (Webull), BTC (Binance TH), and Gold (GoldNow)
- **Upload slips/receipts/screenshots** and extract transaction details with browser-based OCR
- **Review OCR results** before saving — you're always in control
- **Track holdings** with average cost calculation
- **Calculate realized gains** when selling
- **DCA plans** with monthly completion tracking
- **Export Excel reports** with multiple sheets
- **JSON backup/restore** for data portability
- **PWA installable** — works like a native app on mobile

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React 19 + TypeScript |
| Build | Vite |
| Styling | Tailwind CSS v4 |
| Routing | React Router v7 |
| Database | Dexie.js (IndexedDB) |
| OCR | Tesseract.js (client-side) |
| Charts | Recharts |
| Excel | SheetJS (xlsx) |
| Validation | Zod |
| State | Zustand |
| Dates | date-fns |
| Icons | lucide-react |
| PWA | vite-plugin-pwa |

## 🖥 Windows Setup

### Prerequisites
- [Node.js](https://nodejs.org/) v18+ installed
- Windows PowerShell

### Install & Run

```powershell
# Clone or download the project
cd invest-journal

# Install dependencies
npm install

# Start development server
npm run dev
```

Open `http://localhost:5173` in your browser (or scan QR code on mobile).

### Build for Production

```powershell
npm run build
npm run preview
```

## 📱 How to Use

1. **Dashboard** — View portfolio summary, allocation chart, recent transactions
2. **Add Transaction** — Tap the + button to manually add BUY/SELL transactions
3. **OCR Import** — Upload a slip or receipt, review extracted data, then save
4. **Ledger** — View, search, filter, edit, and delete transactions
5. **Holdings** — See current positions with average cost and unrealized gain
6. **Realized Gain** — View profit/loss from SELL transactions
7. **DCA Plans** — Create plans and track monthly completion
8. **Reports** — Export Excel workbook or JSON backup
9. **Settings** — Set current prices, manage evidence storage, backup data

### Setting Current Prices

Since there's no price API, go to **Settings** and manually enter current market prices for each held asset. This enables unrealized gain calculation on the dashboard.

### DCA Tracking

1. Create a DCA plan in the **DCA Plans** page
2. When adding a transaction, it can be linked to a DCA plan
3. The dashboard shows monthly completion status

## 🔒 Privacy

- **All data stays in your browser** using IndexedDB
- **OCR runs entirely client-side** using Tesseract.js — no images are uploaded
- **No backend, no accounts, no tracking**
- **No API keys required**

## ⚠️ Backup Warning

> **Your data is stored locally in this browser.** If you clear browser data, use incognito mode, or change devices without a backup, your records will be lost.
>
> **Export a JSON backup regularly** from the Reports page.

## 🚀 Deployment

### Vercel (Hobby Tier)

1. Push to GitHub
2. Import project on [vercel.com](https://vercel.com)
3. Framework preset: **Vite**
4. Build command: `npm run build`
5. Output directory: `dist`
6. Deploy

### Netlify (Free Tier)

1. Push to GitHub
2. Import on [netlify.com](https://netlify.com)
3. Build command: `npm run build`
4. Publish directory: `dist`
5. Add `_redirects` file in `public/` with: `/* /index.html 200`
6. Deploy

## 📋 Known Limitations

- No real-time price feeds — manual price entry only
- No FIFO/LIFO lot matching — average cost method only
- No multi-device sync — data is browser-local
- OCR accuracy depends on image quality and language
- Base64 evidence images consume IndexedDB storage
- No backend or authentication
- No push notifications for DCA reminders
- No tax rule engine — basic gain/loss only

## 📁 Project Structure

```
src/
  app/            # App root and router
  components/     # UI components by feature
    layout/       # AppShell, BottomNav
    common/       # Toast, ConfirmDialog, StatCard, etc.
    dashboard/    # Dashboard page
    transaction/  # Add, Ledger, Holdings, Realized Gain
    ocr/          # OCR upload and review
    dca/          # DCA plans
    reports/      # Export and backup
    settings/     # Settings page
  db/             # Dexie database and repositories
  hooks/          # React hooks and Zustand store
  lib/            # Business logic
    calculations/ # Cost basis and portfolio calculations
    ocr/          # OCR engine and parsers
    export/       # Excel and JSON backup
    validation/   # Zod schemas
    utils/        # Formatting, ID generation, etc.
  types/          # TypeScript interfaces
  styles/         # Global CSS
```

## License

Private personal project. Not for commercial use.
