'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { io, type Socket } from 'socket.io-client';
import { useAuth } from '@/components/providers/AuthProvider';
import { Badge, Button, cn, useToast } from '@/components/ui';
import { apiFetch } from '@/lib/api';
import { EmptyState, ErrorState, TableSkeleton } from './DataState';

interface Participant {
  id: string;
  fullName: string;
  role: string;
}

interface Conversation {
  id: string;
  participantA: Participant;
  participantB: Participant;
  careRequest?: { id: string; title: string; status: string } | null;
  lastMessageAt: string;
  messages?: { body: string; createdAt: string }[];
}

interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  createdAt: string;
  sender: { id: string; fullName: string; role: string };
}

export function MessagesView() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  const socketRef = useRef<Socket | null>(null);

  const loadConversations = useCallback(async () => {
    setError(null);
    try {
      const list = await apiFetch<Conversation[]>('/conversations');
      setConversations(list);
      if (list.length > 0 && !activeId) {
        setActiveId(list[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load conversations.');
    } finally {
      setLoading(false);
    }
  }, [activeId]);

  const loadMessages = useCallback(async (convId: string) => {
    try {
      const list = await apiFetch<ChatMessage[]>(`/conversations/${convId}/messages`);
      setMessages(list);
    } catch (err) {
      showToast({
        title: 'Could not load messages',
        description: err instanceof Error ? err.message : 'Please retry.',
        tone: 'danger',
      });
    }
  }, [showToast]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (activeId) loadMessages(activeId);
  }, [activeId, loadMessages]);

  useEffect(() => {
    if (!user) return;
    const socketUrl =
      process.env.NEXT_PUBLIC_SOCKET_URL ||
      (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
        ? `http://${window.location.hostname}:4000`
        : window.location.origin);

    const sock = io(socketUrl, { withCredentials: true, transports: ['websocket', 'polling'] });
    socketRef.current = sock;
    sock.on('message:new', (msg: ChatMessage) => {
      if (msg.conversationId === activeId) {
        setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      }
      loadConversations();
    });
    return () => {
      sock.disconnect();
    };
  }, [activeId, loadConversations, user]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeId || !draft.trim()) return;
    setSending(true);
    try {
      const created = await apiFetch<ChatMessage>(`/conversations/${activeId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ body: draft.trim() }),
      });
      setMessages((prev) => (prev.some((m) => m.id === created.id) ? prev : [...prev, created]));
      setDraft('');
    } catch (err) {
      showToast({
        title: 'Message failed',
        description: err instanceof Error ? err.message : 'Could not send message.',
        tone: 'danger',
      });
    } finally {
      setSending(false);
    }
  };

  if (loading) return <TableSkeleton rows={4} />;
  if (error) return <ErrorState message={error} onRetry={loadConversations} />;
  if (conversations.length === 0) {
    return (
      <EmptyState
        title="No active conversations yet"
        description="Conversations unlock automatically between families and Sanidhyam Companions once an assignment is accepted, or with an Admin coordinator."
      />
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 border border-neutral-200 bg-white min-h-[540px]">
      <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-neutral-200 divide-y divide-neutral-100">
        <div className="p-4 bg-neutral-50 border-b border-neutral-200 flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-primary-700" />
          <span className="font-display font-semibold">Conversations ({conversations.length})</span>
        </div>
        {conversations.map((conv) => {
          const other = conv.participantA.id === user?.id ? conv.participantB : conv.participantA;
          return (
            <button
              key={conv.id}
              type="button"
              onClick={() => setActiveId(conv.id)}
              className={cn(
                'w-full p-4 text-left hover:bg-neutral-50 space-y-1 transition-colors',
                activeId === conv.id && 'bg-primary-50/70 border-l-4 border-l-primary-700',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-neutral-950 truncate">{other.fullName}</span>
                <Badge tone="neutral">{other.role.replace('_', ' ')}</Badge>
              </div>
              {conv.careRequest && (
                <p className="text-caption text-primary-700 truncate">{conv.careRequest.title}</p>
              )}
              {conv.messages?.[0] && (
                <p className="text-caption text-neutral-500 truncate">{conv.messages[0].body}</p>
              )}
            </button>
          );
        })}
      </div>

      <div className="lg:col-span-8 flex flex-col">
        <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[460px]">
          {messages.map((m) => {
            const mine = m.senderId === user?.id;
            return (
              <div key={m.id} className={cn('flex flex-col max-w-[78%]', mine ? 'ml-auto items-end' : 'items-start')}>
                <span className="text-[11px] text-neutral-500 mb-1">
                  {m.sender.fullName} · {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
                <div
                  className={cn(
                    'px-4 py-2.5 text-body border',
                    mine
                      ? 'bg-primary-700 text-white border-primary-700'
                      : 'bg-neutral-50 text-neutral-950 border-neutral-200',
                  )}
                >
                  {m.body}
                </div>
              </div>
            );
          })}
        </div>

        <form onSubmit={handleSend} className="p-4 border-t border-neutral-200 flex gap-3">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Type your message..."
            className="flex-1 min-h-[46px] border border-neutral-300 px-4 text-body focus:border-primary-700 focus:outline-none"
          />
          <Button type="submit" loading={sending} rightIcon={<Send className="h-4 w-4" />}>
            Send
          </Button>
        </form>
      </div>
    </div>
  );
}
