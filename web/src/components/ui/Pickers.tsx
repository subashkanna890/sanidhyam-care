'use client';

import React, { useId, useRef, useState } from 'react';
import { Calendar, Clock, FileText, Trash2, UploadCloud, AlertCircle } from 'lucide-react';
import { cn } from './Button';

export interface PickerProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
  helperText?: string;
  error?: string;
}

export function DatePicker({ label = 'Select Date', helperText, error, className, id, ...props }: PickerProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-body font-medium text-text-primary">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        <Calendar className="pointer-events-none absolute left-3.5 h-5 w-5 text-text-muted" aria-hidden="true" />
        <input
          id={inputId}
          type="date"
          aria-invalid={Boolean(error)}
          className={cn(
            'w-full min-h-[48px] rounded-md border bg-surface pl-11 pr-4 py-2.5 text-body text-text-primary transition-colors',
            error ? 'border-danger-main bg-danger-light/30' : 'border-border hover:border-border-strong focus:border-primary-700',
            props.disabled && 'bg-surface-elevated text-text-muted cursor-not-allowed opacity-75',
            className,
          )}
          {...props}
        />
      </div>
      {error ? (
        <p className="text-caption text-danger-main">{error}</p>
      ) : (
        helperText && <p className="text-caption text-text-muted">{helperText}</p>
      )}
    </div>
  );
}

export function TimePicker({ label = 'Select Time', helperText, error, className, id, ...props }: PickerProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-body font-medium text-text-primary">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        <Clock className="pointer-events-none absolute left-3.5 h-5 w-5 text-text-muted" aria-hidden="true" />
        <input
          id={inputId}
          type="time"
          aria-invalid={Boolean(error)}
          className={cn(
            'w-full min-h-[48px] rounded-md border bg-surface pl-11 pr-4 py-2.5 text-body text-text-primary transition-colors',
            error ? 'border-danger-main bg-danger-light/30' : 'border-border hover:border-border-strong focus:border-primary-700',
            props.disabled && 'bg-surface-elevated text-text-muted cursor-not-allowed opacity-75',
            className,
          )}
          {...props}
        />
      </div>
      {error ? (
        <p className="text-caption text-danger-main">{error}</p>
      ) : (
        helperText && <p className="text-caption text-text-muted">{helperText}</p>
      )}
    </div>
  );
}

export interface UploadedFilePreview {
  name: string;
  sizeLabel: string;
  previewUrl?: string;
}

export interface FileUploadProps {
  label?: string;
  helperText?: string;
  error?: string;
  accept?: string;
  disabled?: boolean;
  files?: UploadedFilePreview[];
  onFilesChange?: (files: UploadedFilePreview[]) => void;
}

export function FileUpload({
  label = 'Upload Document',
  helperText = 'PDF, JPG, or PNG up to 5 MB',
  error,
  accept = '.pdf,.jpg,.jpeg,.png',
  disabled,
  files: controlledFiles,
  onFilesChange,
}: FileUploadProps) {
  const [internalFiles, setInternalFiles] = useState<UploadedFilePreview[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const files = controlledFiles ?? internalFiles;

  const updateFiles = (next: UploadedFilePreview[]) => {
    setInternalFiles(next);
    onFilesChange?.(next);
  };

  const handleFileList = (list: FileList | null) => {
    if (!list || disabled) return;
    const mapped: UploadedFilePreview[] = Array.from(list).map((f) => ({
      name: f.name,
      sizeLabel: `${Math.max(1, Math.round(f.size / 1024))} KB`,
      previewUrl: f.type.startsWith('image/') ? URL.createObjectURL(f) : undefined,
    }));
    updateFiles([...files, ...mapped]);
  };

  return (
    <div className="space-y-2">
      {label && <span className="block text-body font-medium text-text-primary">{label}</span>}
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(e) => {
          if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFileList(e.dataTransfer.files);
        }}
        className={cn(
          'flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-6 text-center transition-colors cursor-pointer min-h-[140px]',
          isDragging
            ? 'border-primary-700 bg-primary-50/70'
            : error
              ? 'border-danger-main bg-danger-light/20'
              : 'border-border-strong bg-bg-subtle hover:border-primary-700',
          disabled && 'opacity-50 cursor-not-allowed',
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple
          disabled={disabled}
          className="sr-only"
          onChange={(e) => handleFileList(e.target.files)}
        />
        <UploadCloud className="h-8 w-8 text-primary-700" aria-hidden="true" />
        <p className="text-body font-medium text-text-primary">
          Drag and drop your file here, or <span className="text-primary-700 underline">browse</span>
        </p>
        <p className="text-caption text-text-muted">{helperText}</p>
      </div>

      {error && (
        <p className="flex items-center gap-1.5 text-caption text-danger-main" role="alert">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}

      {files.length > 0 && (
        <ul className="space-y-2 pt-1">
          {files.map((file, idx) => (
            <li
              key={`${file.name}-${idx}`}
              className="flex items-center justify-between gap-3 rounded-md border border-border bg-surface px-3.5 py-2.5"
            >
              <div className="flex items-center gap-3 min-w-0">
                {file.previewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={file.previewUrl} alt={file.name} className="h-10 w-10 rounded-sm object-cover shrink-0" />
                ) : (
                  <FileText className="h-8 w-8 text-primary-700 shrink-0" aria-hidden="true" />
                )}
                <div className="min-w-0">
                  <p className="truncate text-body font-medium text-text-primary">{file.name}</p>
                  <p className="text-caption text-text-muted">{file.sizeLabel}</p>
                </div>
              </div>
              <button
                type="button"
                aria-label={`Remove ${file.name}`}
                onClick={() => updateFiles(files.filter((_, i) => i !== idx))}
                className="min-h-[48px] min-w-[48px] inline-flex items-center justify-center rounded-md text-text-muted hover:text-danger-main hover:bg-danger-light/40"
              >
                <Trash2 className="h-5 w-5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
