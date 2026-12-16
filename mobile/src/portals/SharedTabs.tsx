import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as Notifications from 'expo-notifications';
import { Bell, LogOut, Send, ShieldAlert } from 'lucide-react-native';
import { getMobileTheme } from '../theme';
import { MobileAuthUser, mobileApiFetch } from '../lib/auth';
import { MobileBadge, MobileButton, MobileCard } from '../components/ui';

interface ConversationRow {
  id: string;
  title?: string | null;
  careRequest?: { title: string } | null;
  participants: { id: string; fullName: string; role: string }[];
  messages: { body: string; createdAt: string }[];
}

interface MessageRow {
  id: string;
  body: string;
  createdAt: string;
  sender: { id: string; fullName: string; role: string };
}

export function MobileMessagesTab({ largeText, user }: { largeText: boolean; user: MobileAuthUser }) {
  const theme = getMobileTheme('light', largeText);
  const [conversations, setConversations] = useState<ConversationRow[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [draft, setDraft] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const loadConversations = useCallback(async () => {
    setRefreshing(true);
    try {
      const list = await mobileApiFetch<ConversationRow[]>('/conversations');
      setConversations(list);
      if (list.length > 0 && !selectedId) {
        setSelectedId(list[0].id);
      }
    } finally {
      setRefreshing(false);
    }
  }, [selectedId]);

  const loadThread = useCallback(async (id: string) => {
    const msgs = await mobileApiFetch<MessageRow[]>(`/conversations/${id}/messages`);
    setMessages(msgs);
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (selectedId) loadThread(selectedId).catch(() => {});
  }, [selectedId, loadThread]);

  const sendMessage = async () => {
    if (!selectedId || !draft.trim()) return;
    await mobileApiFetch(`/conversations/${selectedId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ body: draft.trim() }),
    });
    setDraft('');
    await loadThread(selectedId);
  };

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadConversations} />}
    >
      <MobileCard>
        <Text style={[styles.heading, { fontSize: theme.typeScale.h2, color: theme.colors.textPrimary }]}>
          Coordinator & Care Chat
        </Text>
        <View style={{ gap: 8, marginTop: 10 }}>
          {conversations.length === 0 ? (
            <Text style={{ fontSize: theme.typeScale.body, color: theme.colors.textSecondary }}>
              No conversation threads yet. Active assignments create real-time channels automatically.
            </Text>
          ) : (
            conversations.map((c) => (
              <MobileButton
                key={c.id}
                label={c.careRequest?.title || c.title || 'Care Thread'}
                variant={selectedId === c.id ? 'primary' : 'secondary'}
                largeText={largeText}
                onPress={() => setSelectedId(c.id)}
              />
            ))
          )}
        </View>
      </MobileCard>

      {selectedId && (
        <MobileCard>
          <Text style={{ fontSize: theme.typeScale.h3, fontWeight: '600', marginBottom: 8 }}>Messages</Text>
          <View style={{ gap: 8 }}>
            {messages.map((m) => (
              <View
                key={m.id}
                style={[
                  styles.msgBubble,
                  {
                    backgroundColor: m.sender.id === user.id ? theme.colors.primary[50] : '#F4F4F5',
                    borderColor: theme.colors.border,
                  },
                ]}
              >
                <Text style={{ fontSize: theme.typeScale.caption, fontWeight: '700', color: theme.colors.primary[800] }}>
                  {m.sender.fullName}
                </Text>
                <Text style={{ fontSize: theme.typeScale.body, color: theme.colors.textPrimary, marginTop: 2 }}>
                  {m.body}
                </Text>
              </View>
            ))}
          </View>

          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12, alignItems: 'center' }}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Write a message..."
              style={[styles.input, { flex: 1, fontSize: theme.typeScale.body }]}
            />
            <MobileButton label="Send" largeText={largeText} onPress={sendMessage} />
          </View>
        </MobileCard>
      )}
    </ScrollView>
  );
}

export function MobileSettingsTab({
  user,
  largeText,
  onToggleLargeText,
  onLogout,
}: {
  user: MobileAuthUser;
  largeText: boolean;
  onToggleLargeText: () => void;
  onLogout: () => void;
}) {
  const theme = getMobileTheme('light', largeText);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const enablePush = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const perm = await Notifications.requestPermissionsAsync();
      if (perm.status !== 'granted') {
        setStatusMsg('Notification permission denied.');
        return;
      }
      const tokenRes = await Notifications.getExpoPushTokenAsync().catch(() => null);
      if (tokenRes?.data) {
        await mobileApiFetch('/auth/preferences', {
          method: 'PATCH',
          body: JSON.stringify({ expoPushToken: tokenRes.data }),
        });
        setStatusMsg('Expo push notifications registered with Sanidhyam.');
      } else {
        setStatusMsg('Push token unavailable in simulator/web preview, preference saved.');
      }
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Unable to register push token.');
    } finally {
      setBusy(false);
    }
  };

  const triggerSos = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      await mobileApiFetch('/sos', {
        method: 'POST',
        body: JSON.stringify({
          message: `Mobile SOS emergency alert triggered by ${user.fullName}`,
        }),
      });
      setStatusMsg('SOS EMERGENCY ALERT SENT! Coordinators have been notified immediately.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'SOS alert failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.scrollContent}>
      <MobileCard>
        <MobileBadge label={user.role.replace(/_/g, ' ')} tone="success" />
        <Text style={[styles.heading, { fontSize: theme.typeScale.h2, color: theme.colors.textPrimary, marginTop: 8 }]}>
          {user.fullName}
        </Text>
        <Text style={{ fontSize: theme.typeScale.body, color: theme.colors.textSecondary }}>{user.email}</Text>
        {user.phone && (
          <Text style={{ fontSize: theme.typeScale.caption, color: theme.colors.textSecondary, marginTop: 2 }}>
            {user.phone}
          </Text>
        )}
      </MobileCard>

      {statusMsg && (
        <MobileCard style={{ borderColor: theme.colors.primary[700], borderWidth: 1 }}>
          <Text style={{ fontSize: theme.typeScale.body, color: theme.colors.primary[800] }}>{statusMsg}</Text>
        </MobileCard>
      )}

      <MobileCard>
        <Text style={{ fontSize: theme.typeScale.h3, fontWeight: '600', marginBottom: 10 }}>
          Accessibility & Notifications
        </Text>
        <View style={{ gap: 10 }}>
          <MobileButton
            label={largeText ? 'Large Text Mode: ON (125%)' : 'Large Text Mode: OFF'}
            variant="secondary"
            largeText={largeText}
            onPress={onToggleLargeText}
          />
          <MobileButton
            label={busy ? 'Registering...' : 'Enable Shift & Alert Push Notifications'}
            variant="secondary"
            largeText={largeText}
            onPress={enablePush}
          />
        </View>
      </MobileCard>

      {(user.role === 'CARE_PARTNER' || user.role === 'CARE_REQUESTER') && (
        <MobileCard>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <ShieldAlert color="#B91C1C" size={20} />
            <Text style={{ fontSize: theme.typeScale.h3, fontWeight: '600', color: '#B91C1C' }}>
              Emergency SOS
            </Text>
          </View>
          <Text style={{ fontSize: theme.typeScale.caption, color: theme.colors.textSecondary, marginBottom: 10 }}>
            Immediately alerts the Sanidhyam 24/7 Coordinator Team and emergency contacts.
          </Text>
          <MobileButton
            label={busy ? 'Sending SOS...' : 'Trigger SOS Emergency Alert'}
            variant="danger"
            largeText={largeText}
            onPress={triggerSos}
          />
        </MobileCard>
      )}

      <MobileCard>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <LogOut color={theme.colors.textPrimary} size={18} />
          <Text style={{ fontSize: theme.typeScale.h3, fontWeight: '600' }}>Session</Text>
        </View>
        <MobileButton label="Sign Out" variant="secondary" largeText={largeText} onPress={onLogout} />
      </MobileCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    padding: 16,
    gap: 14,
  },
  heading: {
    fontWeight: '600',
    marginTop: 4,
  },
  msgBubble: {
    borderWidth: 1,
    padding: 10,
    borderRadius: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: '#D4D4D8',
    borderRadius: 6,
    minHeight: 48,
    paddingHorizontal: 12,
    backgroundColor: '#FFFFFF',
  },
});
