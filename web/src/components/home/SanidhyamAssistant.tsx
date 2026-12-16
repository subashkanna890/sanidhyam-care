'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Send, Siren, Sparkles, X } from 'lucide-react';
import { brand } from '@sanidhyam/shared';

interface AssistantMsg {
  id: string;
  from: 'bot' | 'user';
  text: string;
}

export function SanidhyamAssistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<AssistantMsg[]>([
    {
      id: 'welcome',
      from: 'bot',
      text: 'Hello! I am Sanidhyam Assistant. Ask about senior care plans, Care Partner assignment, or tap SOS Help below.',
    },
  ]);

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, from: 'user', text: trimmed },
      {
        id: `b-${Date.now() + 1}`,
        from: 'bot',
        text: `Thank you! Submit a Care Request or call our Sanidhyam Family Desk at ${brand.supportPhone}—our coordinator assigns a verified Care Partner matched to your parent’s needs.`,
      },
    ]);
    setInput('');
  };

  return (
    <div className="fixed bottom-2 right-[var(--gutter)] min-[1440px]:bottom-6 min-[1440px]:right-2 min-[1560px]:right-6 z-40">
      {open && (
        <div
          role="dialog"
          aria-label="Sanidhyam Assistant"
          className="mb-3 w-[340px] sm:w-[370px] border border-neutral-200 bg-white text-neutral-950 shadow-cn-lg"
        >
          <div className="flex items-center justify-between bg-primary-700 px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-5 w-5 text-secondary-400" aria-hidden="true" />
              <span className="font-display text-body font-medium">Sanidhyam Assistant</span>
            </div>
            <button
              type="button"
              aria-label="Close Sanidhyam Assistant"
              onClick={() => setOpen(false)}
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center text-white/80 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="border-b border-neutral-200 bg-danger-light/60 px-4 py-2.5 flex items-center justify-between gap-2">
            <span className="text-caption font-semibold text-danger-dark flex items-center gap-1.5">
              <Siren className="h-4 w-4 shrink-0" />
              Urgent Senior SOS Help
            </span>
            <a
              href={`tel:${brand.sosPhone.replace(/\s+/g, '')}`}
              className="bg-danger-main px-3 py-1 text-caption font-semibold text-white hover:bg-danger-dark"
            >
              Call SOS Desk
            </a>
          </div>

          <div className="h-60 overflow-y-auto p-4 space-y-3 bg-neutral-50">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`p-3 text-caption leading-relaxed ${
                  m.from === 'user'
                    ? 'ml-8 bg-primary-700 text-white'
                    : 'mr-6 border border-neutral-200 bg-white text-neutral-900'
                }`}
              >
                {m.text}
              </div>
            ))}
          </div>

          <div className="border-t border-neutral-200 px-3 py-2 flex gap-2 text-caption bg-white">
            <Link href="/signup?role=requester" className="underline text-primary-700 hover:text-primary-800">
              Request Care
            </Link>
            <span>·</span>
            <Link href="/contact" className="underline text-neutral-700 hover:text-neutral-950">
              Talk to Advisor
            </Link>
          </div>

          <form onSubmit={sendMessage} className="flex border-t border-neutral-200 bg-white">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Sanidhyam Assistant..."
              aria-label="Ask Sanidhyam Assistant"
              className="flex-1 min-h-[48px] px-3 text-body text-neutral-950 focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Send message"
              className="min-h-[48px] min-w-[48px] inline-flex items-center justify-center bg-primary-700 text-white hover:bg-primary-800 transition-colors"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Open Sanidhyam Assistant"
        aria-expanded={open}
        className="flex h-12 w-12 items-center justify-center rounded-full bg-[radial-gradient(circle_at_30%_25%,#F6B444_0%,#13463F_55%,#051715_100%)] text-white shadow-[0_0_24px_rgba(246,180,68,0.45),0_8px_24px_rgba(0,0,0,0.35)] ring-1 ring-white/20 hover:scale-105 transition-transform duration-200"
      >
        <Sparkles className="h-5 w-5 text-white" strokeWidth={1.75} aria-hidden="true" />
      </button>
    </div>
  );
}
