import React, { useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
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
  addonBookings?: { id: string; scheduledAt: string; status: string; paymentStatus: string; totalInr: number; addon: { name: string }; provider?: { fullName: string } | null }[];
}

interface SubscriptionSnapshot {
  id: string;
  billingCycle: string;
  status: string;
  totalPayableInr: number;
  nextBillingDate?: string | null;
  plan: { name: string };
}

interface WeeklyReportItem {
  id: string;
  weekStart: string;
  weekEnd: string;
  summaryText: string;
  oneThingSheSaid?: string | null;
  whatsappShareUrl?: string | null;
  elderProfile: { name: string };
  authorNurse: { fullName: string };
}

interface ChecklistRow {
  id: string;
  title: string;
  status: string;
  carryOverCount: number;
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
  const [subs, setSubs] = useState<SubscriptionSnapshot[]>([]);
  const [weeklyReports, setWeeklyReports] = useState<WeeklyReportItem[]>([]);
  const [checklist, setChecklist] = useState<ChecklistRow[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const [newTitle, setNewTitle] = useState('');
  const [newCity, setNewCity] = useState('Thiruvananthapuram');
  const [newAddress, setNewAddress] = useState('');
  const [newTask, setNewTask] = useState('');
  const [ratingScore, setRatingScore] = useState('9');
  const [ratingComment, setRatingComment] = useState('');
  const [concernSub, setConcernSub] = useState('');

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const [d, rep, subList, wrList] = await Promise.all([
        mobileApiFetch<RequesterDashboard>('/requester/dashboard'),
        mobileApiFetch<ReportsData>('/requester/reports'),
        mobileApiFetch<SubscriptionSnapshot[]>('/requester/subscriptions').catch(() => []),
        mobileApiFetch<WeeklyReportItem[]>('/requester/weekly-reports').catch(() => []),
      ]);
      setDash(d);
      setReports(rep);
      setSubs(subList);
      setWeeklyReports(wrList);
      if (d.elders[0]?.id) {
        setChecklist(await mobileApiFetch<ChecklistRow[]>(`/requester/elders/${d.elders[0].id}/checklist`).catch(() => []));
      }
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Unable to load family data.');
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const addChecklistItem = async () => {
    const elderId = dash?.elders[0]?.id;
    if (!elderId || newTask.trim().length < 2) return;
    await mobileApiFetch(`/requester/elders/${elderId}/checklist`, {
      method: 'POST',
      body: JSON.stringify({ title: newTask.trim(), category: 'FAMILY_TASK' }),
    });
    setNewTask('');
    setMsg('Checklist item added for companion visit.');
    await load();
  };

  const requestDifferentCompanion = async (requestId: string) => {
    try {
      await mobileApiFetch(`/requester/requests/${requestId}/request-different-companion`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      setMsg('Companion change request sent to Operations Manager.');
      await load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Available after 2 completed visits.');
    }
  };

  const submitScore = async () => {
    const reqId = dash?.requests[0]?.id;
    if (!reqId) return;
    const score = Math.min(10, Math.max(1, Number(ratingScore) || 9));
    try {
      await mobileApiFetch('/requester/reviews', {
        method: 'POST',
        body: JSON.stringify({ careRequestId: reqId, rating: score, comment: ratingComment.trim() || undefined }),
      });
      setRatingComment('');
      setMsg(`Thank you! ${score}/10 satisfaction feedback recorded.`);
      await load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Unable to submit score.');
    }
  };

  const submitConcern = async () => {
    if (concernSub.trim().length < 3) return;
    await mobileApiFetch('/concerns', {
      method: 'POST',
      body: JSON.stringify({
        category: 'SAFETY',
        subject: concernSub.trim(),
        details: 'Submitted confidentially via Sanidhyam Mobile Family App.',
      }),
    });
    setConcernSub('');
    setMsg('Confidential concern sent directly to Operations Manager.');
  };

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

              {subs[0] && (
                <MobileCard>
                  <MobileBadge label={`Plan ${subs[0].status}`} tone="primary" />
                  <Text style={[styles.heading, { fontSize: theme.typeScale.h3 }]}>{subs[0].plan.name}</Text>
                  <Text style={{ fontSize: theme.typeScale.caption, color: theme.colors.textSecondary, marginTop: 4 }}>
                    ₹{subs[0].totalPayableInr.toLocaleString('en-IN')} ({subs[0].billingCycle})
                    {subs[0].nextBillingDate ? ` · Next Due: ${new Date(subs[0].nextBillingDate).toLocaleDateString()}` : ''}
                  </Text>
                </MobileCard>
              )}

              <MobileCard>
                <Text style={[styles.heading, { fontSize: theme.typeScale.h3 }]}>
                  Upcoming Visits & Clinical Add-Ons ({dash.upcomingShifts.length + (dash.addonBookings?.length || 0)})
                </Text>
                {dash.upcomingShifts.length === 0 && (dash.addonBookings?.length || 0) === 0 ? (
                  <Text style={{ fontSize: theme.typeScale.body, color: theme.colors.textSecondary, marginTop: 6 }}>
                    No upcoming shifts scheduled.
                  </Text>
                ) : (
                  <>
                    {dash.upcomingShifts.slice(0, 5).map((s) => (
                      <View key={s.id} style={styles.rowItem}>
                        <Text style={{ fontSize: theme.typeScale.body, fontWeight: '600' }}>
                          {new Date(s.date).toLocaleDateString()} · {s.startTime}–{s.endTime}
                        </Text>
                        <Text style={{ fontSize: theme.typeScale.caption, color: theme.colors.textSecondary }}>
                          Sanidhyam Companion: {s.partner?.fullName || 'Assigned'} · {s.status}
                        </Text>
                      </View>
                    ))}
                    {(dash.addonBookings || []).slice(0, 4).map((b) => (
                      <View key={b.id} style={styles.rowItem}>
                        <Text style={{ fontSize: theme.typeScale.body, fontWeight: '600' }}>
                          {b.addon.name} · ₹{b.totalInr.toLocaleString('en-IN')}
                        </Text>
                        <Text style={{ fontSize: theme.typeScale.caption, color: theme.colors.textSecondary }}>
                          {new Date(b.scheduledAt).toLocaleDateString()} · {b.provider?.fullName || 'Provider Pending'} ({b.status})
                        </Text>
                      </View>
                    ))}
                  </>
                )}
              </MobileCard>

              <MobileCard>
                <Text style={[styles.heading, { fontSize: theme.typeScale.h3 }]}>
                  Family Visit Checklist ({checklist.length})
                </Text>
                <TextInput
                  value={newTask}
                  onChangeText={setNewTask}
                  placeholder="Add request (e.g. Check gas cylinder, eye drops)"
                  style={[styles.input, { marginTop: 8, marginBottom: 8 }]}
                />
                <MobileButton label="Add Checklist Request" largeText={largeText} onPress={addChecklistItem} />
                {checklist.slice(0, 5).map((c) => (
                  <View key={c.id} style={styles.rowItem}>
                    <Text style={{ fontSize: theme.typeScale.body, fontWeight: '600' }}>{c.title}</Text>
                    <Text style={{ fontSize: theme.typeScale.caption, color: theme.colors.textSecondary }}>
                      Status: {c.status} {c.carryOverCount > 0 ? `(Carried over ${c.carryOverCount}x)` : ''}
                    </Text>
                  </View>
                ))}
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
                  <Text style={{ fontSize: theme.typeScale.caption, color: theme.colors.textSecondary, marginBottom: 8 }}>
                    {r.city} · Sanidhyam Companion: {r.assignedPartner?.fullName || 'Pending Assignment'}
                  </Text>
                  {r.status === 'ACTIVE' && (
                    <MobileButton
                      label="Request Different Companion (2+ Visits)"
                      variant="secondary"
                      largeText={largeText}
                      onPress={() => requestDifferentCompanion(r.id)}
                    />
                  )}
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
              {weeklyReports.slice(0, 3).map((w) => (
                <MobileCard key={w.id}>
                  <MobileBadge label={`Weekly Nurse Report · ${w.elderProfile.name}`} tone="primary" />
                  <Text style={{ fontSize: theme.typeScale.caption, color: theme.colors.textSecondary, marginTop: 4 }}>
                    By {w.authorNurse.fullName} ({new Date(w.weekStart).toLocaleDateString()})
                  </Text>
                  <Text style={{ fontSize: theme.typeScale.body, marginTop: 6 }}>{w.summaryText}</Text>
                  {w.oneThingSheSaid && (
                    <Text style={{ fontSize: theme.typeScale.caption, color: '#13463F', fontStyle: 'italic', marginTop: 4 }}>
                      &ldquo;{w.oneThingSheSaid}&rdquo;
                    </Text>
                  )}
                  {w.whatsappShareUrl && (
                    <View style={{ marginTop: 8 }}>
                      <MobileButton label="Share Summary via WhatsApp" variant="secondary" largeText={largeText} onPress={() => Linking.openURL(w.whatsappShareUrl!)} />
                    </View>
                  )}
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
              <MobileCard>
                <Text style={[styles.heading, { fontSize: theme.typeScale.h3 }]}>Family Satisfaction Score (1–10)</Text>
                <TextInput value={ratingScore} onChangeText={setRatingScore} keyboardType="numeric" placeholder="Score (1–10)" style={[styles.input, { marginTop: 8 }]} />
                <TextInput value={ratingComment} onChangeText={setRatingComment} placeholder="Short feedback for Sanidhyam Team..." style={[styles.input, { marginTop: 8, marginBottom: 8 }]} />
                <MobileButton label="Submit 1–10 Rating" largeText={largeText} onPress={submitScore} />
              </MobileCard>
              <MobileCard>
                <Text style={[styles.heading, { fontSize: theme.typeScale.h3 }]}>Confidential Concern (Operations Manager)</Text>
                <TextInput value={concernSub} onChangeText={setConcernSub} placeholder="Subject (boundaries, safety, conduct)" style={[styles.input, { marginTop: 8, marginBottom: 8 }]} />
                <MobileButton label="Report Confidentially" variant="danger" largeText={largeText} onPress={submitConcern} />
              </MobileCard>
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
