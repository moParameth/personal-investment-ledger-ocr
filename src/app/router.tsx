import React from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { DashboardPage } from '../components/dashboard/DashboardPage';
import { AddTransactionPage } from '../components/transaction/AddTransactionPage';
import { LedgerPage } from '../components/transaction/LedgerPage';
import { HoldingsPage } from '../components/transaction/HoldingsPage';
import { RealizedGainPage } from '../components/transaction/RealizedGainPage';
import { OcrUploadPage } from '../components/ocr/OcrUploadPage';
import { OcrReviewPage } from '../components/ocr/OcrReviewPage';
import { DcaPage } from '../components/dca/DcaPage';
import { ReportsPage } from '../components/reports/ReportsPage';
import { SettingsPage } from '../components/settings/SettingsPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'add', element: <AddTransactionPage /> },
      { path: 'ocr', element: <OcrUploadPage /> },
      { path: 'ocr-review', element: <OcrReviewPage /> },
      { path: 'ledger', element: <LedgerPage /> },
      { path: 'holdings', element: <HoldingsPage /> },
      { path: 'realized-gain', element: <RealizedGainPage /> },
      { path: 'dca', element: <DcaPage /> },
      { path: 'reports', element: <ReportsPage /> },
      { path: 'settings', element: <SettingsPage /> },
    ],
  },
]);
