import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { ClipboardList, FileText, Home, MessageSquare, Settings } from 'lucide-react-native';
import { getMobileTheme } from '../theme';
import { MobileAuthUser, mobileApiFetch } from '../lib/auth';
import { MobileBadge, MobileButton, MobileCard } from '../components/ui';
import { MobileMessagesTab, MobileSettingsTab } from './SharedTabs';

type RequesterTab = 'home' | 'requests' | 'reports' | 'messages' | 'settings';

interface RequesterDashboard {
  elders: { id: string; name: string; age: number; mobilityLevel?: string | null }[];
  requests: { id: string; title: string; status: string; city: string; assignedPartner?: { fullName: string } | null }[];
  upcomingShifts: { id: string; date: string; startTime: string; endTime: string; status: string; partner?: { fullName: string } | null }[];
}

interface ReportsData {
  adherencePct: number;
  totalMedicineLogs: number;
  logs: { id: string; mood?: string | null; notes?: string | null; submittedAt: string; partner: { fullName: string } }[];
  vitals: { id: string; bpSystolic?: number | null; bpDiastolic?: number | null; isAbnormal: boolean; elderProfile: { name: string } }[];
}

export function RequesterPortal({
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
  const [tab, setTab] = useState<RequesterTab>('home');
  const [dash, setDash] = useState<RequesterDashboard | null>(null);
  const [reports, setReports] = useState<ReportsData | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const [newTitle, setNewTitle] = useState('');
  const [newCity, setNewCity] = useState('Thiruvananthapuram');
  const [newAddress, setNewAddress] = useState('');

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const [d, rep] = await Promise.all([
        mobileApiFetch<RequesterDashboard>('/requester/dashboard'),
        mobileApiFetch<ReportsData>('/requester/reports'),
      ]);
      setDash(d);
      setReports(rep);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Unable to load family data.');
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const submitRequest = async () => {
    if (!newTitle.trim() || !newAddress.trim()) {
      setMsg('Please enter a request title and home address.');
      return;
    }
    await mobileApiFetch('/requester/requests', {
      method: 'POST',
      body: JSON.stringify({
        elderProfileId: dash?.elders[0]?.id,
        title: newTitle.trim(),
        serviceTypes: ['Companion Visits (Plan 1)'],
        city: newCity.trim(),
        scheduleType: 'Companion Visits (2x/week · 3 hrs)',
        serviceAddress: newAddress.trim(),
      }),
    });
    setMsg('Care Request submitted for Coordinator assignment.');
    setNewTitle('');
    setNewAddress('');
    await load();
  };

  return (
    <View style={{ flex: 1 }}>
      {msg && (
        <View style={{ backgroundColor: '#ECFDF5', paddingHorizontal: 16, paddingVertical: 8 }}>
          <Text style={{ fontSize: theme.typeScale.caption, color: '#065F46' }}>{msg}</Text>
        </View>
      )}

      {tab === 'messages' ? (
        <MobileMessagesTab largeText={largeText} user={user} />
      ) : tab === 'settings' ? (
        <MobileSettingsTab user={user} largeText={largeText} onToggleLargeText={onToggleLargeText} onLogout={onLogout} />
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
        >
          {tab === 'home' && dash && (
            <>
              <MobileCard>
                <MobileBadge label="Family Care Hub" tone="success" />
                <Text style={[styles.heading, { fontSize: theme.typeScale.h2 }]}>
                  Elder Profiles ({dash.elders.length})
                </Text>
                {dash.elders.map((e) => (
                  <View key={e.id} style={styles.rowItem}>
                    <Text style={{ fontSize: theme.typeScale.body, fontWeight: '600' }}>
                      {e.name} (Age {e.age})
                    </Text>
                    <Text style={{ fontSize: theme.typeScale.caption, color: theme.colors.textSecondary }}>
                      Mobility: {e.mobilityLevel || 'Guided Walk'}
                    </Text>
                  </View>
                ))}
              </MobileCard>

              <MobileCard>
                <Text style={[styles.heading, { fontSize: theme.typeScale.h3 }]}>
                  Upcoming Visits ({dash.upcomingShifts.length})
                </Text>
                {dash.upcomingShifts.length === 0 ? (
                  <Text style={{ fontSize: theme.typeScale.body, color: theme.colors.textSecondary, marginTop: 6 }}>
                    No upcoming shifts scheduled.
                  </Text>
                ) : (
                  dash.upcomingShifts.slice(0, 5).map((s) => (
                    <View key={s.id} style={styles.rowItem}>
                      <Text style={{ fontSize: theme.typeScale.body, fontWeight: '600' }}>
                        {new Date(s.date).toLocaleDateString()} · {s.startTime}–{s.endTime}
                      </Text>
                      <Text style={{ fontSize: theme.typeScale.caption, color: theme.colors.textSecondary }}>
                        Sanidhyam Companion: {s.partner?.fullName || 'Assigned'} · {s.status}
                      </Text>
                    </View>
                  ))
                )}
              </MobileCard>
            </>
          )}

          {tab === 'requests' && (
            <>
              <MobileCard>
                <Text style={[styles.heading, { fontSize: theme.typeScale.h2 }]}>Post a Care Request</Text>
                <TextInput
                  value={newTitle}
                  onChangeText={setNewTitle}
                  placeholder="Request Title (e.g., Daytime Companion Care)"
                  style={[styles.input, { marginTop: 10 }]}
                />
                <TextInput
                  value={newCity}
                  onChangeText={setNewCity}
                  placeholder="City"
                  style={[styles.input, { marginTop: 8 }]}
                />
                <TextInput
                  value={newAddress}
                  onChangeText={setNewAddress}
                  placeholder="Full Home Service Address"
                  style={[styles.input, { marginTop: 8, marginBottom: 10 }]}
                />
                <MobileButton label="Submit Care Request" largeText={largeText} onPress={submitRequest} />
              </MobileCard>

              {(dash?.requests || []).map((r) => (
                <MobileCard key={r.id}>
                  <MobileBadge label={r.status} tone={r.status === 'ACTIVE' ? 'success' : 'primary'} />
                  <Text style={{ fontSize: theme.typeScale.h3, fontWeight: '600', marginTop: 6 }}>{r.title}</Text>
                  <Text style={{ fontSize: theme.typeScale.caption, color: theme.colors.textSecondary }}>
                    {r.city} · Sanidhyam Companion: {r.assignedPartner?.fullName || 'Pending Assignment'}
                  </Text>
                </MobileCard>
              ))}
            </>
          )}

          {tab === 'reports' && reports && (
            <>
              <MobileCard>
                <MobileBadge label={`Medicine Adherence: ${reports.adherencePct}%`} tone="success" />
                <Text style={[styles.heading, { fontSize: theme.typeScale.h2 }]}>
                  Latest Vitals & Daily Logs ({reports.logs.length})
                </Text>
              </MobileCard>
              {reports.vitals.slice(0, 4).map((v) => (
                <MobileCard key={v.id}>
                  <MobileBadge label={v.isAbnormal ? 'ABNORMAL ALERT' : 'NORMAL VITALS'} tone={v.isAbnormal ? 'warning' : 'success'} />
                  <Text style={{ fontSize: theme.typeScale.h3, fontWeight: '600', marginTop: 6 }}>
                    {v.elderProfile.name}: BP {v.bpSystolic || '--'}/{v.bpDiastolic || '--'} mmHg
                  </Text>
                </MobileCard>
              ))}
              {reports.logs.slice(0, 5).map((l) => (
                <MobileCard key={l.id}>
                  <Text style={{ fontSize: theme.typeScale.h3, fontWeight: '600' }}>
                    {l.partner.fullName} · Mood: {l.mood || 'Calm'}
                  </Text>
                  <Text style={{ fontSize: theme.typeScale.body, color: theme.colors.textSecondary, marginTop: 4 }}>
                    {l.notes || 'Daily routine recorded.'}
                  </Text>
                </MobileCard>
              ))}
            </>
          )}
        </ScrollView>
      )}

      <View style={[styles.tabBar, { borderTopColor: theme.colors.border }]}>
        {[
          { key: 'home' as RequesterTab, label: 'Home', Icon: Home },
          { key: 'requests' as RequesterTab, label: 'Requests', Icon: ClipboardList },
          { key: 'reports' as RequesterTab, label: 'Reports', Icon: FileText },
          { key: 'messages' as RequesterTab, label: 'Chat', Icon: MessageSquare },
          { key: 'settings' as RequesterTab, label: 'Settings', Icon: Settings },
        ].map((item) => {
          const active = tab === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => setTab(item.key)}
              style={styles.tabItem}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
            >
              <item.Icon size={20} color={active ? theme.colors.primary[700] : theme.colors.textMuted} />
              <Text style={{ fontSize: 12, fontWeight: active ? '700' : '500', color: active ? theme.colors.primary[700] : theme.colors.textMuted }}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: { padding: 16, gap: 14 },
  heading: { fontWeight: '600', marginTop: 6 },
  rowItem: { borderTopWidth: 1, borderTopColor: '#F4F4F5', paddingTop: 8, marginTop: 8 },
  input: { borderWidth: 1, borderColor: '#D4D4D8', borderRadius: 6, minHeight: 48, paddingHorizontal: 10, backgroundColor: '#FFFFFF' },
  tabBar: { flexDirection: 'row', borderTopWidth: 1, backgroundColor: '#FFFFFF', paddingVertical: 6 },
  tabItem: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', gap: 4 },
});
