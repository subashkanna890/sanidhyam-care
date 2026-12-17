'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CallBackPanelContent } from '../CallBackPanel';
import { cn } from '../Button';

export interface PhonePopoverProps {
  open: boolean;
  onClose: () => void;
}

export function PhonePopover({ open, onClose }: PhonePopoverProps) {
  const [mounted, setMounted] = useState(false);
  const [renderPanel, setRenderPanel] = useState(open);
  const [visible, setVisible] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  const panelRef = useRef<HTMLDivElement>(null);
  const firstInputRef = useRef<HTMLInputElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setMounted(true);
    const mq = window.matchMedia('(max-width: 639px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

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

  useEffect(() => {
    if (!open || !renderPanel) return;
    const t = window.setTimeout(() => {
      if (firstInputRef.current) {
        firstInputRef.current.focus();
      } else {
        closeBtnRef.current?.focus();
      }
    }, 40);
    return () => window.clearTimeout(t);
  }, [open, renderPanel]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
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
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, isMobile, onClose]);

  if (!mounted || !renderPanel) return null;

  return createPortal(
    <>
      <div
        aria-hidden="true"
        onClick={onClose}
        className={cn(
          'fixed inset-0 z-[74] bg-black/50 transition-opacity duration-200 ease-out motion-reduce:transition-none',
          visible ? 'opacity-100' : 'opacity-0 pointer-events-none',
        )}
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-label="Request a call back"
        aria-modal={isMobile ? true : undefined}
        className={cn(
          'fixed z-[75] rounded-none border border-neutral-200 bg-white shadow-[0_16px_48px_rgba(0,0,0,0.22)] overflow-y-auto overscroll-contain transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none motion-reduce:transform-none',
          '[&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-neutral-300 [&::-webkit-scrollbar-track]:bg-neutral-100',
          'inset-x-0 bottom-0 w-full max-h-[85dvh]',
          'sm:inset-x-auto sm:right-[24px] sm:top-[calc(var(--header-h)+12px)] sm:w-[min(400px,calc(100vw-32px))] sm:max-h-[calc(100dvh-var(--header-h)-36px)]',
          visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none',
        )}
      >
        <CallBackPanelContent
          variant="header"
          isOpen={open}
          onClose={onClose}
          firstInputRef={firstInputRef}
          closeBtnRef={closeBtnRef}
        />
      </div>
    </>,
    document.body,
  );
}
