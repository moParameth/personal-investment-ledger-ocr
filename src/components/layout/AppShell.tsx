import React from 'react';
import { Outlet } from 'react-router-dom';
import { BottomNav } from './BottomNav';
import { Toast } from '../common/Toast';
import { ConfirmDialog } from '../common/ConfirmDialog';

export function AppShell() {
  return (
    <div className="relative min-h-[100dvh] bg-bg-primary">
      {/* Main content area with bottom padding for nav */}
      <main className="pb-safe mx-auto max-w-2xl px-4">
        <Outlet />
      </main>

      {/* Bottom Navigation */}
      <BottomNav />

      {/* Global Toast Notifications */}
      <Toast />

      {/* Global Confirm Dialog */}
      <ConfirmDialog />
    </div>
  );
}
