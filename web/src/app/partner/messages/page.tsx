'use client';

import React from 'react';
import { MessagesView, PartnerShell } from '@/components/portal';

export default function PartnerMessagesPage() {
  return (
    <PartnerShell>
      <div>
        <h1 className="font-display text-h3 font-light">Messages</h1>
        <p className="text-body text-neutral-600">
          Chat securely with Admin coordinators and active assigned families.
        </p>
      </div>
      <MessagesView />
    </PartnerShell>
  );
}
