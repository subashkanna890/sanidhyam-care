'use client';

import React from 'react';
import { AccountSettingsView, PartnerShell } from '@/components/portal';

export default function PartnerSettingsPage() {
  return (
    <PartnerShell>
      <div>
        <h1 className="font-display text-h3 font-light">Profile, Security & Accessibility</h1>
        <p className="text-body text-neutral-600">
          Update notification preferences, password, display accessibility options, or submit a support ticket.
        </p>
      </div>
      <AccountSettingsView />
    </PartnerShell>
  );
}
