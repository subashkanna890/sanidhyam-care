'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import { ArrowUpDown, MapPin, Search, SlidersHorizontal, TrendingUp } from 'lucide-react';
import type { AttendanceRecord } from '@sanidhyam/shared';
import { Button, cn } from './Button';
import { Badge } from './Feedback';

export interface AvatarProps {
  src?: string;
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  online?: boolean;
}

const avatarSizes = {
  sm: 'h-9 w-9 text-caption',
  md: 'h-12 w-12 text-body',
  lg: 'h-16 w-16 text-h5',
  xl: 'h-24 w-24 text-h3',
};

export function Avatar({ src, name, size = 'md', online }: AvatarProps) {
  const initials = name
    .split(/\s+/)
    .filter((p) => /^[A-Za-z0-9]/.test(p))
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="relative inline-flex shrink-0">
      {src ? (
        <Image
          src={src}
          alt={name}
          width={96}
          height={96}
          className={cn('rounded-none object-cover border border-border', avatarSizes[size])}
        />
      ) : (
        <div
          className={cn(
            'flex items-center justify-center rounded-none bg-primary-100 font-display font-bold text-primary-800',
            avatarSizes[size],
          )}
        >
          {initials}
        </div>
      )}
      {online !== undefined && (
        <span
          aria-label={online ? 'Online' : 'Offline'}
          className={cn(
            'absolute bottom-0 right-0 h-3.5 w-3.5 rounded-pill border-2 border-surface',
            online ? 'bg-success-main' : 'bg-neutral-400',
          )}
        />
      )}
    </div>
  );
}

export interface StatCardProps {
  label: string;
  value: string | number;
  delta?: string;
  icon?: React.ReactNode;
}

export function StatCard({ label, value, delta, icon }: StatCardProps) {
  return (
    <div className="rounded-xl border border-border bg-surface p-5 shadow-cn-sm">
      <div className="flex items-start justify-between gap-3">
        <span className="text-body font-medium text-text-secondary">{label}</span>
        {icon && (
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-50 text-primary-700">
            {icon}
          </span>
        )}
      </div>
      <p className="mt-3 font-display text-h2 font-bold text-text-primary">{value}</p>
      {delta && (
        <p className="mt-2 inline-flex items-center gap-1 text-caption font-semibold text-success-main">
          <TrendingUp className="h-4 w-4" aria-hidden="true" />
          {delta}
        </p>
      )}
    </div>
  );
}

export interface ColumnDef<T> {
  key: keyof T;
  header: string;
  sortable?: boolean;
  render?: (row: T) => React.ReactNode;
}

export function DataTable<T extends { id: string }>({
  data,
  columns,
  searchPlaceholder = 'Filter rows...',
}: {
  data: T[];
  columns: ColumnDef<T>[];
  searchPlaceholder?: string;
}) {
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<keyof T | null>(null);
  const [sortAsc, setSortAsc] = useState(true);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = q
      ? data.filter((row) =>
          Object.values(row).some((v) => String(v ?? '').toLowerCase().includes(q)),
        )
      : [...data];

    if (sortKey) {
      base.sort((a, b) => {
        const va = String(a[sortKey] ?? '');
        const vb = String(b[sortKey] ?? '');
        return sortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
      });
    }
    return base;
  }, [data, query, sortKey, sortAsc]);

  const toggleSort = (key: keyof T) => {
    if (sortKey === key) setSortAsc((p) => !p);
    else {
      setSortKey(key);
      setSortAsc(true);
    }
  };

  return (
    <div className="space-y-3 rounded-xl border border-border bg-surface p-4 shadow-cn-sm">
      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={searchPlaceholder}
          className="w-full min-h-[48px] rounded-md border border-border bg-bg-subtle pl-10 pr-4 text-body text-text-primary"
        />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-border text-caption uppercase text-text-muted">
              {columns.map((col) => (
                <th key={String(col.key)} className="px-4 py-3 font-semibold">
                  {col.sortable ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(col.key)}
                      className="inline-flex items-center gap-1.5 min-h-[40px] hover:text-text-primary"
                    >
                      <span>{col.header}</span>
                      <ArrowUpDown className="h-3.5 w-3.5" />
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-body">
            {filtered.map((row) => (
              <tr key={row.id} className="hover:bg-bg-subtle transition-colors">
                {columns.map((col) => (
                  <td key={String(col.key)} className="px-4 py-3.5 text-text-primary">
                    {col.render ? col.render(row) : String(row[col.key] ?? '')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AttendanceCalendar({ records }: { records: AttendanceRecord[] }) {
  const [selected, setSelected] = useState<AttendanceRecord | null>(records[records.length - 1] ?? null);

  const statusColor: Record<AttendanceRecord['status'], string> = {
    ON_TIME: 'bg-success-light text-success-dark border-success-border',
    LATE: 'bg-warning-light text-warning-dark border-warning-border',
    ABSENT: 'bg-danger-light text-danger-dark border-danger-border',
    LEAVE: 'bg-surface-elevated text-text-muted border-border',
    UPCOMING: 'bg-info-light text-info-dark border-info-border',
  };

  return (
    <div className="rounded-none border border-border bg-surface p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-h5 font-display text-text-primary">30-Day Attendance Calendar</h3>
        <div className="flex flex-wrap gap-2">
          <Badge tone="success">On Time</Badge>
          <Badge tone="warning">Late</Badge>
          <Badge tone="danger">Absent</Badge>
          <Badge tone="neutral">Off</Badge>
        </div>
      </div>

      <div className="grid grid-cols-5 sm:grid-cols-7 gap-2">
        {records.map((rec) => (
          <button
            key={rec.id}
            type="button"
            onClick={() => setSelected(rec)}
            className={cn(
              'min-h-[48px] overflow-hidden rounded-md border px-1 py-1.5 text-center transition-all hover:scale-[1.02]',
              statusColor[rec.status],
              selected?.id === rec.id && 'ring-2 ring-primary-700',
            )}
          >
            <span className="block text-caption font-bold">{rec.date.slice(8)}</span>
            <span className="block truncate text-[10px] sm:text-[11px] font-medium">{rec.status}</span>
          </button>
        ))}
      </div>

      {selected && (
        <div className="rounded-lg bg-bg-subtle p-4 text-body flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-semibold text-text-primary">
              {selected.date} — {selected.status}
            </p>
            <p className="text-caption text-text-secondary">
              {selected.checkInTime
                ? `Check-in: ${selected.checkInTime}${selected.checkOutTime ? ` · Check-out: ${selected.checkOutTime}` : ' · Currently on shift'}`
                : selected.notes ?? 'No shift scheduled'}
            </p>
          </div>
          {selected.locationVerified && <Badge tone="primary">GPS Verified</Badge>}
        </div>
      )}
    </div>
  );
}

export interface TimelineItem {
  id: string;
  time: string;
  title: string;
  description: string;
  tone?: 'primary' | 'success' | 'warning';
}

export function Timeline({ items }: { items: TimelineItem[] }) {
  return (
    <ol className="relative space-y-5 border-l-2 border-border pl-6">
      {items.map((item) => (
        <li key={item.id} className="relative">
          <span
            className={cn(
              'absolute -left-[31px] top-1.5 h-3.5 w-3.5 rounded-pill border-2 border-surface',
              item.tone === 'success'
                ? 'bg-success-main'
                : item.tone === 'warning'
                  ? 'bg-warning-main'
                  : 'bg-primary-700',
            )}
            aria-hidden="true"
          />
          <p className="text-caption font-semibold text-text-muted">{item.time}</p>
          <p className="text-body font-semibold text-text-primary">{item.title}</p>
          <p className="text-caption text-text-secondary">{item.description}</p>
        </li>
      ))}
    </ol>
  );
}

export function LineChartCard({ title, subtitle, values }: { title: string; subtitle: string; values: number[] }) {
  const max = Math.max(...values, 1);
  const points = values
    .map((v, i) => `${(i / Math.max(values.length - 1, 1)) * 280 + 10},${90 - (v / max) * 70}`)
    .join(' ');

  return (
    <div className="rounded-xl border border-border bg-surface p-5 space-y-3">
      <div>
        <h4 className="text-h5 font-display text-text-primary">{title}</h4>
        <p className="text-caption text-text-muted">{subtitle}</p>
      </div>
      <svg viewBox="0 0 300 100" className="w-full h-32" role="img" aria-label={title}>
        <polyline fill="none" stroke="currentColor" strokeWidth="3" className="text-primary-700" points={points} />
        {values.map((v, i) => {
          const cx = (i / Math.max(values.length - 1, 1)) * 280 + 10;
          const cy = 90 - (v / max) * 70;
          return <circle key={i} cx={cx} cy={cy} r="4" className="fill-secondary-600" />;
        })}
      </svg>
    </div>
  );
}

export function BarChartCard({
  title,
  subtitle,
  bars,
}: {
  title: string;
  subtitle: string;
  bars: { label: string; value: number }[];
}) {
  const max = Math.max(...bars.map((b) => b.value), 1);
  return (
    <div className="rounded-xl border border-border bg-surface p-5 space-y-4">
      <div>
        <h4 className="text-h5 font-display text-text-primary">{title}</h4>
        <p className="text-caption text-text-muted">{subtitle}</p>
      </div>
      <div className="flex items-end gap-3 h-36 pt-4">
        {bars.map((bar) => (
          <div key={bar.label} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
            <div
              className="w-full max-w-[40px] rounded-t-md bg-primary-700 transition-all"
              style={{ height: `${Math.round((bar.value / max) * 100)}%` }}
              title={`${bar.label}: ${bar.value}`}
            />
            <span className="text-caption text-text-muted">{bar.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DonutChartCard({
  title,
  percent,
  centerLabel,
  caption,
}: {
  title: string;
  percent: number;
  centerLabel: string;
  caption: string;
}) {
  const circumference = 2 * Math.PI * 36;
  const offset = circumference - (percent / 100) * circumference;

  return (
    <div className="rounded-xl border border-border bg-surface p-5 flex items-center gap-5">
      <svg viewBox="0 0 100 100" className="h-24 w-24 shrink-0" role="img" aria-label={title}>
        <circle cx="50" cy="50" r="36" fill="none" strokeWidth="10" className="stroke-surface-elevated" />
        <circle
          cx="50"
          cy="50"
          r="36"
          fill="none"
          strokeWidth="10"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform="rotate(-90 50 50)"
          className="stroke-primary-700"
        />
        <text x="50" y="54" textAnchor="middle" className="fill-text-primary font-display text-sm font-bold">
          {centerLabel}
        </text>
      </svg>
      <div>
        <h4 className="text-h5 font-display text-text-primary">{title}</h4>
        <p className="text-caption text-text-secondary mt-1">{caption}</p>
      </div>
    </div>
  );
}

export function MapPinPlaceholder({ address, city }: { address: string; city: string }) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-border bg-primary-50/70 p-5 min-h-[180px] flex flex-col justify-between">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, #13463F 1px, transparent 0)',
          backgroundSize: '20px 20px',
        }}
      />
      <div className="relative z-10 flex items-center gap-2">
        <Badge tone="primary">Map Pin Active</Badge>
        <span className="text-caption font-semibold text-primary-900">{city}</span>
      </div>
      <div className="relative z-10 my-3 flex items-center justify-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-pill bg-primary-700 text-white shadow-cn-md">
          <MapPin className="h-6 w-6" aria-hidden="true" />
        </div>
      </div>
      <p className="relative z-10 rounded-md bg-surface/95 px-3 py-2 text-caption font-medium text-text-primary border border-border">
        {address}
      </p>
    </div>
  );
}

export function SearchFilterBar({
  value,
  onChange,
  placeholder = 'Search caregivers, skills, or city...',
  onFilterClick,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  onFilterClick?: () => void;
}) {
  return (
    <div className="flex flex-col sm:flex-row gap-3">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-text-muted" />
        <input
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          className="w-full min-h-[48px] rounded-md border border-border bg-surface pl-12 pr-4 text-body text-text-primary placeholder:text-text-muted focus:border-primary-700"
        />
      </div>
      {onFilterClick && (
        <Button variant="secondary" leftIcon={<SlidersHorizontal className="h-4 w-4" />} onClick={onFilterClick}>
          Filters
        </Button>
      )}
    </div>
  );
}
