import React from 'react';
import Image from 'next/image';

export interface LogoProps {
  variant?: 'full' | 'icon';
  theme?: 'light' | 'dark';
  height?: number;
  priority?: boolean;
  className?: string;
}

/**
 * Official Sanidhyam Logo component backed by transparent high-resolution PNG assets.
 * Preserves exact original aspect ratio (3840x1068 for full, 1024x1024 for icon).
 */
export function Logo({
  variant = 'full',
  theme = 'light',
  height = 56,
  priority = false,
  className = '',
}: LogoProps) {
  if (variant === 'icon') {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center ${className}`}
        style={{ width: height, height }}
      >
        <Image
          src="/brand/sanidhyam-icon.png"
          alt="Sanidhyam logo"
          width={height}
          height={height}
          sizes={`${height}px`}
          quality={100}
          priority={priority}
          className="h-full w-full object-contain"
        />
      </span>
    );
  }

  const width = Math.round(height * (3840 / 1068));
  const src =
    theme === 'dark' ? '/brand/sanidhyam-logo-full-light.png' : '/brand/sanidhyam-logo-full.png';

  return (
    <span className={`inline-flex shrink-0 items-center ${className}`} style={{ height }}>
      <Image
        src={src}
        alt="Sanidhyam logo"
        width={width}
        height={height}
        sizes={`${width}px`}
        quality={100}
        priority={priority}
        className="h-full w-auto object-contain"
      />
    </span>
  );
}
