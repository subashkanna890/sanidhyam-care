'use client';

import React from 'react';
import { AccountSettingsView, RequesterShell } from '@/components/portal';

export default function RequesterSettingsPage() {
  return (
    <RequesterShell>
      <AccountSettingsView />
    </RequesterShell>
  );
}
