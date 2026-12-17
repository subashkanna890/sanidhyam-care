import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { CalendarCheck, ClipboardList, FileText, Home, MessageSquare, Settings } from 'lucide-react-native';
import { getMobileTheme } from '../theme';
import { MobileAuthUser, mobileApiFetch } from '../lib/auth';
import { MobileBadge, MobileButton, MobileCard } from '../components/ui';
import { MobileMessagesTab, MobileSettingsTab } from './SharedTabs';

type PartnerTab = 'home' | 'offers' | 'carelog' | 'messages' | 'settings';
const OFFLINE_LOG_QUEUE_KEY = 'sanidhyam_offline_care_logs_v1';

interface PartnerDashboard {
  activeAssignments: { id: string; status: string; careRequest: { id: string; title: string; city: string; elderProfile?: { id: string; name: string } | null } }[];
  pendingOffers: number;
  todayShifts: { id: string; startTime: string; endTime: string; status: string; careRequest: { id: string; title: string; serviceAddress: string } }[];
}

interface OfferRow {
  id: string;
  careRequest: { id: string; title: string; city: string; serviceAddress: string; hoursPerDay: number };
}

interface OfflineCareLogDraft {
  shiftId: string;
  vitals: {
    bpSystolic?: number;
    bpDiastolic?: number;
    sugarMgDl?: number;
    spo2Pct?: number;
  };
  mood: string;
  hydrationMl: number;
  notes: string;
  oneThingSaid?: string;
  createdAt: string;
}

export function PartnerPortal({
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
  const [tab, setTab] = useState<PartnerTab>('home');
  const [dash, setDash] = useState<PartnerDashboard | null>(null);
  const [offers, setOffers] = useState<OfferRow[]>([]);
  const [offlineQueueCount, setOfflineQueueCount] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const [selectedReqId, setSelectedReqId] = useState('');
  const [bpSys, setBpSys] = useState('120');
  const [bpDia, setBpDia] = useState('80');
  const [sugar, setSugar] = useState('110');
  const [spo2, setSpo2] = useState('98');
  const [notes, setNotes] = useState('');
  const [oneThingSaid, setOneThingSaid] = useState('');
  const [medAction, setMedAction] = useState<'REMINDED' | 'OBSERVED'>('REMINDED');
  const [shiftChecklist, setShiftChecklist] = useState<{ id: string; title: string; status: string; carryOverCount: number }[]>([]);
  const [medSchedules, setMedSchedules] = useState<{ id: string; name: string; dosage: string }[]>([]);
  const [conductSigned, setConductSigned] = useState(true);
  const [conductSignName, setConductSignName] = useState(user.fullName);
  const [concernSub, setConcernSub] = useState('');

  const loadOfflineCount = useCallback(async () => {
    const raw = await AsyncStorage.getItem(OFFLINE_LOG_QUEUE_KEY);
    const parsed: OfflineCareLogDraft[] = raw ? JSON.parse(raw) : [];
    setOfflineQueueCount(parsed.length);
  }, []);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const [d, off, avail] = await Promise.all([
        mobileApiFetch<PartnerDashboard>('/partner/dashboard'),
        mobileApiFetch<OfferRow[]>('/partner/offers'),
        mobileApiFetch<{ profile: { codeOfConductAcceptedAt?: string | null } | null }>('/partner/availability').catch(() => ({ profile: null })),
      ]);
      setDash(d);
      setOffers(off);
      setConductSigned(Boolean(avail.profile?.codeOfConductAcceptedAt));
      if (d.activeAssignments.length > 0 && !selectedReqId) {
        setSelectedReqId(d.activeAssignments[0].careRequest.id);
      }
      const firstShift = d.todayShifts[0];
      if (firstShift) {
        const [cl, detail] = await Promise.all([
          mobileApiFetch<{ id: string; title: string; status: string; carryOverCount: number }[]>(`/partner/shifts/${firstShift.id}/checklist`).catch(() => []),
          mobileApiFetch<{ careRequest?: { elderProfile?: { medicineSchedules?: { id: string; name: string; dosage: string }[] } | null } } | null>(`/partner/shifts/${firstShift.id}/care-log`).catch(() => null),
        ]);
        setShiftChecklist(cl);
        setMedSchedules(detail?.careRequest?.elderProfile?.medicineSchedules || []);
      }
      await loadOfflineCount();
    } catch (err) {
      setStatusBanner(err instanceof Error ? err.message : 'Unable to load dashboard.');
    } finally {
      setRefreshing(false);
    }
  }, [loadOfflineCount, selectedReqId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleShiftGeoAction = async (shiftId: string, action: 'check-in' | 'check-out') => {
    setStatusBanner('Requesting foreground GPS location...');
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted') {
        setStatusBanner('Foreground GPS permission is required to check in at the home.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      await mobileApiFetch(`/partner/shifts/${shiftId}/${action}`, {
        method: 'POST',
        body: JSON.stringify({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracyM: pos.coords.accuracy ?? 15,
          isMock: Boolean((pos as unknown as { mocked?: boolean }).mocked),
        }),
      });
      setStatusBanner(action === 'check-in' ? 'GPS Check-In recorded.' : 'GPS Check-Out completed.');
      await load();
    } catch (err) {
      setStatusBanner(err instanceof Error ? err.message : 'Shift geo-action failed.');
    }
  };

  const respondOffer = async (assignmentId: string, accept: boolean) => {
    await mobileApiFetch(`/partner/offers/${assignmentId}/${accept ? 'accept' : 'decline'}`, {
      method: 'POST',
      body: accept ? undefined : JSON.stringify({ reason: 'Schedule conflict' }),
    });
    setStatusBanner(accept ? 'Assignment accepted! Shifts generated.' : 'Assignment declined.');
    await load();
  };

  const submitCareLog = async () => {
    const activeShift = dash?.todayShifts.find((s) => s.careRequest.id === selectedReqId) || dash?.todayShifts[0];
    if (!activeShift) {
      setStatusBanner('No active or scheduled shift found for today to attach a care log.');
      return;
    }
    const payload: OfflineCareLogDraft = {
      shiftId: activeShift.id,
      vitals: {
        bpSystolic: Number(bpSys) || undefined,
        bpDiastolic: Number(bpDia) || undefined,
        sugarMgDl: Number(sugar) || undefined,
        spo2Pct: Number(spo2) || undefined,
      },
      mood: 'Calm',
      hydrationMl: 900,
      notes: notes.trim() || 'Daily routine, meals, and medicines completed comfortably.',
      oneThingSaid: oneThingSaid.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    try {
      await mobileApiFetch(`/partner/shifts/${activeShift.id}/care-log/submit`, {
        method: 'POST',
        body: JSON.stringify({
          vitals: payload.vitals,
          mood: payload.mood,
          hydrationMl: payload.hydrationMl,
          notes: payload.notes,
          oneThingSaid: payload.oneThingSaid,
          medicines: medSchedules.map((m) => ({
            scheduleId: m.id,
            name: m.name,
            status: medAction,
          })),
        }),
      });
      setStatusBanner('Daily Care Log & vitals synced to Sanidhyam.');
      setNotes('');
      setOneThingSaid('');
      await load();
    } catch {
      const raw = await AsyncStorage.getItem(OFFLINE_LOG_QUEUE_KEY);
      const list: OfflineCareLogDraft[] = raw ? JSON.parse(raw) : [];
      list.push(payload);
      await AsyncStorage.setItem(OFFLINE_LOG_QUEUE_KEY, JSON.stringify(list));
      setOfflineQueueCount(list.length);
      setStatusBanner('Offline mode: Care Log saved locally and queued for sync.');
    }
  };

  const syncOfflineLogs = async () => {
    const raw = await AsyncStorage.getItem(OFFLINE_LOG_QUEUE_KEY);
    const list: OfflineCareLogDraft[] = raw ? JSON.parse(raw) : [];
    if (list.length === 0) return;

    const remaining: OfflineCareLogDraft[] = [];
    for (const item of list) {
      try {
        await mobileApiFetch(`/partner/shifts/${item.shiftId}/care-log/submit`, {
          method: 'POST',
          body: JSON.stringify({
            vitals: item.vitals,
            mood: item.mood,
            hydrationMl: item.hydrationMl,
            notes: item.notes,
          }),
        });
      } catch {
        remaining.push(item);
      }
    }
    await AsyncStorage.setItem(OFFLINE_LOG_QUEUE_KEY, JSON.stringify(remaining));
    setOfflineQueueCount(remaining.length);
    setStatusBanner(remaining.length === 0 ? 'All offline care logs synced.' : `${remaining.length} drafts still pending.`);
  };

  return (
    <View style={{ flex: 1 }}>
      {statusBanner && (
        <View style={{ backgroundColor: '#ECFDF5', paddingHorizontal: 16, paddingVertical: 8 }}>
          <Text style={{ fontSize: theme.typeScale.caption, color: '#065F46' }}>{statusBanner}</Text>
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
                <MobileBadge label="Sanidhyam Companion Shift Desk" tone="success" />
                <Text style={[styles.heading, { fontSize: theme.typeScale.h2 }]}>Today&apos;s Shifts ({dash.todayShifts.length})</Text>
                {dash.todayShifts.length === 0 ? (
                  <Text style={{ fontSize: theme.typeScale.body, color: theme.colors.textSecondary, marginTop: 6 }}>
                    No shifts scheduled for today.
                  </Text>
                ) : (
                  dash.todayShifts.map((s) => (
                    <View key={s.id} style={styles.shiftBox}>
                      <Text style={{ fontSize: theme.typeScale.h3, fontWeight: '600' }}>{s.careRequest.title}</Text>
                      <Text style={{ fontSize: theme.typeScale.caption, color: theme.colors.textSecondary }}>
                        {s.startTime} – {s.endTime} · {s.careRequest.serviceAddress}
                      </Text>
                      <Text style={{ fontSize: theme.typeScale.caption, fontWeight: '700', marginVertical: 6 }}>
                        Status: {s.status}
                      </Text>
                      {s.status === 'SCHEDULED' && (
                        <MobileButton
                          label="GPS Check-In Now"
                          largeText={largeText}
                          onPress={() => handleShiftGeoAction(s.id, 'check-in')}
                        />
                      )}
                      {s.status === 'IN_PROGRESS' && (
                        <MobileButton
                          label="GPS Check-Out (Care Log Required)"
                          variant="secondary"
                          largeText={largeText}
                          onPress={() => handleShiftGeoAction(s.id, 'check-out')}
                        />
                      )}
                      <View style={{ marginTop: 8 }}>
                        <MobileButton
                          label="Leave This Visit (Zero-Penalty Safety Exit)"
                          variant="danger"
                          largeText={largeText}
                          onPress={async () => {
                            await mobileApiFetch(`/partner/shifts/${s.id}/leave-visit-safety`, {
                              method: 'POST',
                              body: JSON.stringify({ reason: 'Companion felt unsafe during visit (mobile app)' }),
                            });
                            setStatusBanner('Zero-penalty safety exit logged. Operations Manager alerted.');
                            await load();
                          }}
                        />
                      </View>
                    </View>
                  ))
                )}
              </MobileCard>

              <MobileCard>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <CalendarCheck size={18} color={theme.colors.primary[700]} />
                  <Text style={{ fontSize: theme.typeScale.h3, fontWeight: '600' }}>
                    Pending Offers: {dash.pendingOffers}
                  </Text>
                </View>
              </MobileCard>

              {!conductSigned && (
                <MobileCard>
                  <MobileBadge label="Annual Code of Conduct Required" tone="warning" />
                  <Text style={{ fontSize: theme.typeScale.caption, color: theme.colors.textSecondary, marginTop: 6 }}>
                    Confirm that you will never handle family cash, OTPs, PINs, or medicines (Plan 1/2 remind/observe only).
                  </Text>
                  <TextInput value={conductSignName} onChangeText={setConductSignName} style={[styles.input, { marginTop: 8, marginBottom: 8 }]} />
                  <MobileButton
                    label="Sign Companion Code of Conduct"
                    largeText={largeText}
                    onPress={async () => {
                      await mobileApiFetch('/partner/code-of-conduct/sign', {
                        method: 'POST',
                        body: JSON.stringify({ signedName: conductSignName.trim() || user.fullName, acceptedAllRules: true }),
                      });
                      setConductSigned(true);
                      setStatusBanner('Code of Conduct signed.');
                    }}
                  />
                </MobileCard>
              )}

              <MobileCard>
                <Text style={[styles.heading, { fontSize: theme.typeScale.h3 }]}>Confidential Safety Concern (To Manager)</Text>
                <TextInput
                  value={concernSub}
                  onChangeText={setConcernSub}
                  placeholder="Describe unsafe environment or boundary issue..."
                  style={[styles.input, { marginTop: 8, marginBottom: 8 }]}
                />
                <MobileButton
                  label="Send Private Concern"
                  variant="danger"
                  largeText={largeText}
                  onPress={async () => {
                    if (concernSub.trim().length < 3) return;
                    await mobileApiFetch('/concerns', {
                      method: 'POST',
                      body: JSON.stringify({ category: 'SAFETY', subject: concernSub.trim(), details: 'Reported privately via Mobile App.' }),
                    });
                    setConcernSub('');
                    setStatusBanner('Confidential concern sent directly to Operations Manager.');
                  }}
                />
              </MobileCard>
            </>
          )}

          {tab === 'offers' && (
            <>
              <MobileCard>
                <Text style={[styles.heading, { fontSize: theme.typeScale.h2 }]}>
                  Assignment Offers ({offers.length})
                </Text>
              </MobileCard>
              {offers.length === 0 ? (
                <MobileCard>
                  <Text style={{ fontSize: theme.typeScale.body, color: theme.colors.textSecondary }}>
                    Zero pending assignment offers right now.
                  </Text>
                </MobileCard>
              ) : (
                offers.map((o) => (
                  <MobileCard key={o.id}>
                    <MobileBadge label="ASSIGNED OFFER" tone="warning" />
                    <Text style={{ fontSize: theme.typeScale.h3, fontWeight: '600', marginTop: 6 }}>
                      {o.careRequest.title}
                    </Text>
                    <Text style={{ fontSize: theme.typeScale.caption, color: theme.colors.textSecondary, marginBottom: 10 }}>
                      {o.careRequest.city} · {o.careRequest.hoursPerDay} hrs/day
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      <View style={{ flex: 1 }}>
                        <MobileButton label="Accept" largeText={largeText} onPress={() => respondOffer(o.id, true)} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <MobileButton label="Decline" variant="danger" largeText={largeText} onPress={() => respondOffer(o.id, false)} />
                      </View>
                    </View>
                  </MobileCard>
                ))
              )}
            </>
          )}

          {tab === 'carelog' && (
            <MobileCard>
              <MobileBadge label={offlineQueueCount > 0 ? `${offlineQueueCount} Offline Drafts Queued` : 'Vitals & Notes'} tone={offlineQueueCount > 0 ? 'warning' : 'success'} />
              <Text style={[styles.heading, { fontSize: theme.typeScale.h2 }]}>Submit Daily Care Log</Text>

              {offlineQueueCount > 0 && (
                <View style={{ marginVertical: 10 }}>
                  <MobileButton label="Sync Queued Offline Logs" variant="secondary" largeText={largeText} onPress={syncOfflineLogs} />
                </View>
              )}

              <View style={styles.formRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.lbl}>BP Systolic</Text>
                  <TextInput value={bpSys} onChangeText={setBpSys} keyboardType="numeric" style={styles.input} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.lbl}>BP Diastolic</Text>
                  <TextInput value={bpDia} onChangeText={setBpDia} keyboardType="numeric" style={styles.input} />
                </View>
              </View>
              <View style={styles.formRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.lbl}>Blood Sugar (mg/dL)</Text>
                  <TextInput value={sugar} onChangeText={setSugar} keyboardType="numeric" style={styles.input} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.lbl}>SpO2 (%)</Text>
                  <TextInput value={spo2} onChangeText={setSpo2} keyboardType="numeric" style={styles.input} />
                </View>
              </View>
              <Text style={[styles.lbl, { marginTop: 8 }]}>One Thing Elder Shared Today</Text>
              <TextInput
                value={oneThingSaid}
                onChangeText={setOneThingSaid}
                placeholder="One memorable story or quote..."
                style={styles.input}
              />
              {medSchedules.length > 0 && (
                <View style={{ marginTop: 10 }}>
                  <Text style={styles.lbl}>Medicine Rule (Companions Never Administer)</Text>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    {(['REMINDED', 'OBSERVED'] as const).map((opt) => (
                      <Pressable
                        key={opt}
                        onPress={() => setMedAction(opt)}
                        style={{
                          flex: 1,
                          minHeight: 40,
                          alignItems: 'center',
                          justifyContent: 'center',
                          borderWidth: 1,
                          borderColor: medAction === opt ? '#13463F' : '#D4D4D8',
                          backgroundColor: medAction === opt ? '#ECFDF5' : '#FFFFFF',
                        }}
                      >
                        <Text style={{ fontSize: 12, fontWeight: '600', color: '#13463F' }}>{opt}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              )}
              {shiftChecklist.length > 0 && (
                <View style={{ marginTop: 10, borderTopWidth: 1, borderTopColor: '#E4E4E7', paddingTop: 8 }}>
                  <Text style={styles.lbl}>Family Checklist ({shiftChecklist.length})</Text>
                  {shiftChecklist.map((c) => (
                    <View key={c.id} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <Text style={{ fontSize: 13, flex: 1 }}>
                        {c.title} ({c.status})
                      </Text>
                      {c.status !== 'DONE' && (
                        <MobileButton
                          label="Tick Done"
                          variant="secondary"
                          largeText={largeText}
                          onPress={async () => {
                            await mobileApiFetch(`/partner/checklist/${c.id}/complete`, { method: 'POST', body: '{}' });
                            setStatusBanner(`Completed checklist item: ${c.title}`);
                            await load();
                          }}
                        />
                      )}
                    </View>
                  ))}
                </View>
              )}
              <Text style={[styles.lbl, { marginTop: 8 }]}>Daily Notes</Text>
              <TextInput
                value={notes}
                onChangeText={setNotes}
                multiline
                placeholder="Meals, hydration, walk, medicine reminder..."
                style={[styles.input, { minHeight: 80, textAlignVertical: 'top', paddingTop: 10, marginBottom: 12 }]}
              />
              <MobileButton label="Submit Care Log" largeText={largeText} onPress={submitCareLog} />
            </MobileCard>
          )}
        </ScrollView>
      )}

      <View style={[styles.tabBar, { borderTopColor: theme.colors.border }]}>
        {[
          { key: 'home' as PartnerTab, label: 'Shifts', Icon: Home },
          { key: 'offers' as PartnerTab, label: 'Offers', Icon: ClipboardList },
          { key: 'carelog' as PartnerTab, label: 'Care Log', Icon: FileText },
          { key: 'messages' as PartnerTab, label: 'Chat', Icon: MessageSquare },
          { key: 'settings' as PartnerTab, label: 'Settings', Icon: Settings },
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
  shiftBox: { borderTopWidth: 1, borderTopColor: '#E4E4E7', paddingTop: 10, marginTop: 10 },
  formRow: { flexDirection: 'row', gap: 10, marginTop: 8 },
  lbl: { fontSize: 13, fontWeight: '600', color: '#3F3F46', marginBottom: 4 },
  input: { borderWidth: 1, borderColor: '#D4D4D8', borderRadius: 6, minHeight: 48, paddingHorizontal: 10, backgroundColor: '#FFFFFF' },
  tabBar: { flexDirection: 'row', borderTopWidth: 1, backgroundColor: '#FFFFFF', paddingVertical: 6 },
  tabItem: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', gap: 4 },
});
