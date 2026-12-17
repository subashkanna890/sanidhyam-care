'use client';

import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { PhoneCall, X } from 'lucide-react';
import { CallBackPanelContent } from '@/components/ui/CallBackPanel';
import { cn } from '@/components/ui/Button';

export function SanidhyamAssistant() {
  const panelId = useId();
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [renderPanel, setRenderPanel] = useState(false);
  const [visible, setVisible] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const firstInputRef = useRef<HTMLInputElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    setMounted(true);
    const mq = window.matchMedia('(max-width: 639px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const closePanel = useCallback(() => {
    setOpen(false);
  }, []);

  // Animate in/out smoothly using opacity & transform only (200ms)
  useEffect(() => {
    if (open) {
      setRenderPanel(true);
      const raf1 = requestAnimationFrame(() => {
        const raf2 = requestAnimationFrame(() => setVisible(true));
        return () => cancelAnimationFrame(raf2);
      });
      return () => cancelAnimationFrame(raf1);
    }
    setVisible(false);
    const timer = window.setTimeout(() => setRenderPanel(false), 200);
    return () => window.clearTimeout(timer);
  }, [open]);

  // Focus first field on open; return focus to trigger button on close
  useEffect(() => {
    if (open && renderPanel) {
      wasOpenRef.current = true;
      const t = window.setTimeout(() => {
        if (firstInputRef.current) {
          firstInputRef.current.focus();
        } else {
          closeBtnRef.current?.focus();
        }
      }, 40);
      return () => window.clearTimeout(t);
    }
    if (!open && wasOpenRef.current) {
      wasOpenRef.current = false;
      window.setTimeout(() => buttonRef.current?.focus(), 0);
    }
  }, [open, renderPanel]);

  // Handle Escape, click/tap outside panel on desktop, and mobile focus trap
  useEffect(() => {
    if (!open) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closePanel();
        return;
      }

      if (e.key === 'Tab' && isMobile && panelRef.current) {
        const focusables = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        ).filter((el) => el.offsetParent !== null);
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (panelRef.current?.contains(target)) return;
      if (buttonRef.current?.contains(target)) return;
      closePanel();
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open, isMobile, closePanel]);

  const panelPortal =
    mounted && renderPanel
      ? createPortal(
          <>
            {/* Mobile (<640px) dim backdrop */}
            <div
              aria-hidden="true"
              onClick={closePanel}
              className={cn(
                'sm:hidden fixed inset-0 z-[74] bg-black/55 transition-opacity duration-200 ease-out motion-reduce:transition-none',
                visible ? 'opacity-100' : 'opacity-0 pointer-events-none',
              )}
            />

            {/* Detached fixed Call Back Panel (Desktop: right 24px / bottom 96px; Mobile: full-width sharp bottom sheet max 85dvh) */}
            <div
              id={panelId}
              ref={panelRef}
              role="dialog"
              aria-label="Request a call back"
              aria-modal={isMobile ? true : undefined}
              className={cn(
                'fixed z-[75] rounded-none border border-neutral-200 bg-white shadow-[0_16px_48px_rgba(0,0,0,0.22)] overflow-y-auto overscroll-contain transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none motion-reduce:transform-none',
                '[&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-neutral-300 [&::-webkit-scrollbar-track]:bg-neutral-100',
                'inset-x-0 bottom-0 w-full max-h-[85dvh]',
                'sm:inset-x-auto sm:right-[24px] sm:bottom-[96px] sm:w-[min(400px,calc(100vw-32px))] sm:max-h-[calc(100dvh-var(--header-h)-120px)]',
                visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3 pointer-events-none',
              )}
            >
              <CallBackPanelContent
                variant="floating"
                isOpen={open}
                onClose={closePanel}
                firstInputRef={firstInputRef}
                closeBtnRef={closeBtnRef}
              />
            </div>
          </>,
          document.body,
        )
      : null;

  return (
    <>
      {panelPortal}

      {/* Independent fixed 56x56 trigger button — zero movement or shift on open/close/scroll */}
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? 'Close call back panel' : 'Request a Call Back from Sanidhyam'}
        style={{
          position: 'fixed',
          right: '24px',
          bottom: 'calc(24px + env(safe-area-inset-bottom, 0px))',
          width: '56px',
          height: '56px',
        }}
        className="z-[72] flex items-center justify-center rounded-full border-2 border-secondary-400 bg-black p-1 shadow-[0_0_24px_rgba(246,180,68,0.35)] transition-[opacity,box-shadow,background-color] duration-200 hover:bg-neutral-900 hover:shadow-[0_0_32px_rgba(246,180,68,0.55)] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary-400"
      >
        {open ? (
          <X className="h-6 w-6 text-secondary-400" strokeWidth={2} aria-hidden="true" />
        ) : (
          <PhoneCall className="h-6 w-6 text-secondary-400" aria-hidden="true" />
        )}
      </button>
    </>
  );
}
