'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  Bell,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Send,
  ShieldCheck,
} from 'lucide-react';
import type {
  BlogPost,
  CarePartnerProfile,
  CareRequest,
  ChatMessage,
  NotificationItem as NotificationType,
  Review,
  Testimonial,
} from '@sanidhyam/shared';
import { Button, cn } from './Button';
import { Badge } from './Feedback';
import { RatingStars } from './Controls';
import { Avatar } from './DataDisplay';

export function CarePartnerCard({
  partner,
  onSelect,
}: {
  partner: CarePartnerProfile;
  onSelect?: (id: string) => void;
}) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-none border border-border bg-surface transition-all duration-normal hover:-translate-y-1 hover:border-neutral-950">
      <div className="relative aspect-[4/3] overflow-hidden bg-surface-elevated">
        <Image
          src={partner.avatarUrl}
          alt={`${partner.name}, Sanidhyam Companion in ${partner.city}`}
          fill
          sizes="(max-width: 768px) 100vw, 33vw"
          className="object-cover transition-transform duration-slow group-hover:scale-105"
        />
        <div className="absolute left-4 top-4 flex flex-wrap gap-2">
          {partner.verified && (
            <Badge tone="success">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Verified
            </Badge>
          )}
          {!partner.available && <Badge tone="warning">Assigned</Badge>}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-caption uppercase tracking-wider font-semibold text-primary-700">
            {partner.primaryService.replace(/-/g, ' ')}
          </span>
          <RatingStars value={partner.rating} reviewCount={partner.reviewCount} size="sm" />
        </div>

        <div>
          <h3 className="text-h4 font-display text-text-primary">{partner.name}</h3>
          <p className="mt-1 flex items-center gap-1.5 text-caption text-text-secondary">
            <MapPin className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
            <span>
              {partner.area}, {partner.city} · {partner.experienceYears} yrs exp
            </span>
          </p>
        </div>

        <p className="text-body text-text-secondary line-clamp-2">{partner.bio}</p>

        <div className="flex flex-wrap gap-1.5 pt-1">
          {partner.languages.slice(0, 3).map((lang) => (
            <Badge key={lang} tone="neutral">
              {lang}
            </Badge>
          ))}
        </div>

        {onSelect && (
          <div className="mt-auto border-t border-border pt-4">
            <Button variant="arrow-link" onClick={() => onSelect(partner.id)}>
              Assign Sanidhyam Companion
            </Button>
          </div>
        )}
      </div>
    </article>
  );
}

export function CareRequestCard({
  request,
  onSelect,
}: {
  request: CareRequest;
  onSelect?: (id: string) => void;
}) {
  const statusTone: Record<CareRequest['status'], 'neutral' | 'primary' | 'success' | 'warning'> = {
    SUBMITTED: 'neutral',
    UNDER_REVIEW: 'warning',
    ASSIGNED: 'primary',
    ACCEPTED: 'primary',
    ACTIVE: 'success',
    PAUSED: 'warning',
    COMPLETED: 'neutral',
    CANCELLED: 'neutral',
  };

  return (
    <article className="rounded-none border border-border bg-surface p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <Badge tone={statusTone[request.status]} dot>
            {request.status.replace('_', ' ')}
          </Badge>
          <h3 className="text-h4 font-display text-text-primary pt-1">{request.title}</h3>
          <p className="text-caption text-text-secondary">
            Elder: {request.elderName} ({request.elderAge} yrs)
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-4 text-caption text-text-secondary">
        <span className="inline-flex items-center gap-1.5">
          <MapPin className="h-4 w-4 text-text-muted" aria-hidden="true" />
          {request.area}, {request.city}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Clock className="h-4 w-4 text-text-muted" aria-hidden="true" />
          {request.scheduleType} · {request.workingHours}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Calendar className="h-4 w-4 text-text-muted" aria-hidden="true" />
          Starts {request.startDate}
        </span>
      </div>

      <div className="flex items-center justify-between border-t border-border pt-3">
        <span className="text-caption font-semibold text-text-secondary">
          {request.assignedPartnerName ? `Assigned: ${request.assignedPartnerName}` : 'Awaiting admin assignment'}
        </span>
        {onSelect && (
          <Button variant="arrow-link" onClick={() => onSelect(request.id)}>
            View Request
          </Button>
        )}
      </div>
    </article>
  );
}

export function ReviewCard({ review }: { review: Review }) {
  return (
    <article className="rounded-none border border-border bg-surface p-5 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-body font-semibold text-text-primary">{review.authorName}</p>
          <p className="text-caption text-text-muted">
            Care Requester · {review.authorCity} · {review.createdAt}
          </p>
        </div>
        <RatingStars value={review.rating} showValue={false} size="sm" />
      </div>
      <p className="text-body text-text-secondary">&ldquo;{review.comment}&rdquo;</p>
      <div className="flex flex-wrap gap-1.5">
        {review.tags.map((tag) => (
          <Badge key={tag} tone="primary">
            {tag}
          </Badge>
        ))}
      </div>
    </article>
  );
}

export function TestimonialCard({ testimonial }: { testimonial: Testimonial }) {
  return (
    <article className="flex flex-col justify-between rounded-none border border-border bg-surface p-6 space-y-5">
      <div className="space-y-3">
        <Badge tone={testimonial.category === 'Family Story' ? 'primary' : 'info'}>
          {testimonial.category}
        </Badge>
        <p className="text-body-lg text-text-primary leading-relaxed">&ldquo;{testimonial.quote}&rdquo;</p>
      </div>
      <div className="flex items-center gap-3 border-t border-border pt-4">
        <Avatar src={testimonial.avatarUrl} name={testimonial.personName} size="md" />
        <div>
          <p className="text-body font-semibold text-text-primary">{testimonial.personName}</p>
          <p className="text-caption text-text-muted">
            {testimonial.roleLabel} · {testimonial.city}
          </p>
        </div>
      </div>
    </article>
  );
}

export function BlogCard({ post, onRead, href }: { post: BlogPost; onRead?: (slug: string) => void; href?: string }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-none border border-border bg-surface transition-all hover:-translate-y-1 hover:border-neutral-950">
      <div className="relative aspect-[4/3] overflow-hidden border-b border-border bg-neutral-100">
        <Image
          src={post.coverImageUrl}
          alt={post.imageAlt ?? post.title}
          fill
          quality={85}
          sizes="(max-width: 768px) 100vw, 33vw"
          className="object-cover transition-transform duration-slow group-hover:scale-105"
        />
      </div>
      <div className="flex flex-1 flex-col p-6 space-y-3">
        <div className="flex items-center justify-between text-caption">
          <span className="font-semibold uppercase tracking-wider text-primary-700">{post.category}</span>
          <span className="text-text-muted">{post.readTimeMin} min read</span>
        </div>
        <h3 className="text-h4 font-display line-clamp-2 text-text-primary group-hover:text-primary-700 transition-colors">
          {post.title}
        </h3>
        <p className="text-body text-text-secondary line-clamp-2">{post.excerpt}</p>
        <div className="mt-auto pt-3">
          {href ? (
            <Link
              href={href}
              className="group/link inline-flex min-h-[48px] items-center gap-2 font-semibold text-primary-700 hover:text-primary-800 hover:underline"
            >
              <span>Read Article</span>
              <ArrowRight className="h-5 w-5 transition-transform group-hover/link:translate-x-1" aria-hidden="true" />
            </Link>
          ) : (
            <Button variant="arrow-link" onClick={() => onRead?.(post.slug)}>
              Read Article
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}

export function ChatBubble({ message }: { message: ChatMessage }) {
  return (
    <div className={cn('flex flex-col max-w-[82%]', message.isOwn ? 'ml-auto items-end' : 'mr-auto items-start')}>
      <div
        className={cn(
          'rounded-none px-4 py-3 text-body',
          message.isOwn
            ? 'bg-primary-700 text-white'
            : 'bg-surface-elevated text-text-primary border border-border',
        )}
      >
        <p>{message.text}</p>
      </div>
      <span className="mt-1 flex items-center gap-1 text-caption text-text-muted">
        {message.timestamp}
        {message.isOwn && message.status === 'read' && <CheckCircle2 className="h-3.5 w-3.5 text-primary-700" />}
      </span>
    </div>
  );
}

export function ChatComposer({ onSend }: { onSend: (text: string) => void }) {
  const [text, setText] = useState('');
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    onSend(trimmed);
    setText('');
  };

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-2.5 border-t border-border bg-surface p-3">
      <input
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Write a message to your Sanidhyam Companion or coordinator..."
        aria-label="Message input"
        className="flex-1 min-h-[48px] rounded-none border border-border bg-bg-subtle px-4 text-body text-text-primary focus:border-primary-700"
      />
      <Button type="submit" rightIcon={<Send className="h-4 w-4" />}>
        Send
      </Button>
    </form>
  );
}

export function NotificationItem({
  item,
  onMarkRead,
}: {
  item: NotificationType;
  onMarkRead?: (id: string) => void;
}) {
  return (
    <div
      className={cn(
        'flex items-start justify-between gap-4 rounded-none border p-4 transition-colors',
        item.read ? 'border-border bg-surface' : 'border-primary-200 bg-primary-50/50',
      )}
    >
      <div className="flex items-start gap-3">
        <span
          className={cn(
            'mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-none',
            item.read ? 'bg-surface-elevated text-text-muted' : 'bg-primary-700 text-white',
          )}
        >
          <Bell className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="space-y-0.5">
          <p className="text-body font-semibold text-text-primary">{item.title}</p>
          <p className="text-caption text-text-secondary">{item.body}</p>
          <p className="text-caption text-text-muted">{item.timestamp}</p>
        </div>
      </div>
      {!item.read && onMarkRead && (
        <Button variant="ghost" onClick={() => onMarkRead(item.id)}>
          Mark Read <ArrowRight className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}
