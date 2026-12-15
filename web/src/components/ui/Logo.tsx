import React from 'react';
import { cn } from './Button';

export interface LogoProps {
  variant?: 'full' | 'icon';
  theme?: 'light' | 'dark';
  height?: number;
  priority?: boolean;
  className?: string;
}

/**
 * Official Sanidhyam Logo lockup backed by traced SVG artwork (3415x807)
 * with 250ms smooth dark/light theme crossfade and zero extra margins.
 */
export function Logo({
  variant = 'full',
  theme = 'light',
  height = 56,
  priority = false,
  className = '',
}: LogoProps) {
  if (variant === 'icon') {
    const useResponsiveHeight = height <= 0;
    return (
      <span
        className={cn('relative block shrink-0 m-0 p-0', className)}
        style={useResponsiveHeight ? { aspectRatio: '1 / 1' } : { width: height, height }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/sanidhyam-icon.svg"
          alt="Sanidhyam"
          width={807}
          height={807}
          fetchPriority={priority ? 'high' : undefined}
          className="block h-full w-auto object-contain m-0 p-0 select-none"
        />
      </span>
    );
  }

  const useResponsiveHeight = height <= 0;

  return (
    <span
      className={cn('relative block shrink-0 m-0 p-0', className)}
      style={
        useResponsiveHeight
          ? { aspectRatio: '3415 / 807' }
          : { height, aspectRatio: '3415 / 807' }
      }
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/sanidhyam-logo-dark.svg"
        alt="Sanidhyam"
        width={3415}
        height={807}
        fetchPriority={priority ? 'high' : undefined}
        className={cn(
          'block h-full w-auto m-0 p-0 select-none transition-opacity duration-250 ease-out',
          theme === 'dark' ? 'opacity-0' : 'opacity-100',
        )}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/sanidhyam-logo-light.svg"
        alt=""
        aria-hidden="true"
        width={3415}
        height={807}
        fetchPriority={priority ? 'high' : undefined}
        className={cn(
          'block h-full w-auto m-0 p-0 select-none absolute inset-0 transition-opacity duration-250 ease-out',
          theme === 'dark' ? 'opacity-100' : 'opacity-0',
        )}
      />
    </span>
  );
}
