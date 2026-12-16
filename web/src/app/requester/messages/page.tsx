'use client';

import React from 'react';
import { MessagesView, RequesterShell } from '@/components/portal';

export default function RequesterMessagesPage() {
  return (
    <RequesterShell>
      <MessagesView />
    </RequesterShell>
  );
}
