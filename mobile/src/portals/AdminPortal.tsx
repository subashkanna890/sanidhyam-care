import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AlertTriangle, ClipboardList, LayoutDashboard, Settings, ShieldCheck } from 'lucide-react-native';
import { getMobileTheme } from '../theme';
import { MobileAuthUser, mobileApiFetch } from '../lib/auth';
import { MobileBadge, MobileButton, MobileCard } from '../components/ui';
import { MobileSettingsTab } from './SharedTabs';

type AdminTab = 'overview' | 'queue' | 'requests' | 'sos' | 'settings';

interface SosAlertRow {
  id: string;
  message?: string | null;
  status: string;
  createdAt: string;
  raisedBy: { fullName: string; role: string };
}

interface AdminOverview {
  kpis: {
    pendingVerifications: number;
    newRequests: number;
    openEnquiries: number;
    activeAssignments: number;
    partnersOnDutyToday: number;
    missedShiftsToday: number;
    openComplaints: number;
    openSos: number;
  };
}

interface PendingUser {
  id: string;
  fullName: string;
  email: string;
  role: string;
  createdAt: string;
}

interface CareRequestRow {
  id: string;
  title: string;
  city: string;
  status: string;
  requester: { fullName: string };
}

interface PilotKpiSnapshot {
  activeFamilies: number;
  breakEvenTargetFamilies: number;
  onTimeVisitPct: number;
  avgFamilyScoreOutOf10: number;
  companionRetentionPct: number;
  seriousSafetyIncidents: number;
  mrrInr: number;
}

export function AdminPortal({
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
  const [tab, setTab] = useState<AdminTab>('overview');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [pilotKpis, setPilotKpis] = useState<PilotKpiSnapshot | null>(null);
  const [sosList, setSosList] = useState<SosAlertRow[]>([]);
  const [queue, setQueue] = useState<PendingUser[]>([]);
  const [requests, setRequests] = useState<CareRequestRow[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const [ov, pk, sos, q, reqs] = await Promise.all([
        mobileApiFetch<AdminOverview>('/admin/overview'),
        mobileApiFetch<PilotKpiSnapshot>('/admin/pilot-kpis').catch(() => null),
        mobileApiFetch<SosAlertRow[]>('/admin/sos'),
        mobileApiFetch<{ users: PendingUser[] }>('/admin/verifications?status=PENDING_VERIFICATION'),
        mobileApiFetch<{ items: CareRequestRow[] }>('/admin/care-requests?limit=20'),
      ]);
      setOverview(ov);
      setPilotKpis(pk);
      setSosList(sos.filter((s) => s.status === 'OPEN'));
      setQueue(q.users || []);
      setRequests(reqs.items || []);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Unable to refresh admin data.');
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const verifyUser = async (id: string, approve: boolean) => {
    await mobileApiFetch(`/admin/verifications/${id}/${approve ? 'verify' : 'reject'}`, {
      method: 'POST',
      body: approve ? '{}' : JSON.stringify({ reason: 'Incomplete verification documents' }),
    });
    setMsg(approve ? 'Account verified.' : 'Account rejected.');
    await load();
  };

  const resolveSos = async (id: string) => {
    await mobileApiFetch(`/admin/sos/${id}/resolve`, {
      method: 'POST',
      body: JSON.stringify({ resolutionNote: 'Handled via Sanidhyam Mobile Admin Dispatch' }),
    });
    setMsg('SOS alert marked resolved.');
    await load();
  };

  return (
    <View style={{ flex: 1 }}>
      {msg && (
        <View style={{ backgroundColor: '#ECFDF5', paddingHorizontal: 16, paddingVertical: 8 }}>
          <Text style={{ fontSize: theme.typeScale.caption, color: '#065F46' }}>{msg}</Text>
        </View>
      )}

      {tab === 'settings' ? (
        <MobileSettingsTab user={user} largeText={largeText} onToggleLargeText={onToggleLargeText} onLogout={onLogout} />
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
        >
          {tab === 'overview' && overview && (
            <MobileCard>
              <MobileBadge label="Admin Command Center" tone="primary" />
              <Text style={[styles.heading, { fontSize: theme.typeScale.h2, color: theme.colors.textPrimary }]}>
                Live Operations Snapshot
              </Text>
              <View style={styles.kpiGrid}>
                <View style={styles.kpiBox}>
                  <Text style={styles.kpiVal}>{overview.kpis.pendingVerifications}</Text>
                  <Text style={styles.kpiLbl}>Pending Verifications</Text>
                </View>
                <View style={styles.kpiBox}>
                  <Text style={styles.kpiVal}>{overview.kpis.newRequests}</Text>
                  <Text style={styles.kpiLbl}>New Requests</Text>
                </View>
                <View style={styles.kpiBox}>
                  <Text style={styles.kpiVal}>{overview.kpis.partnersOnDutyToday}</Text>
                  <Text style={styles.kpiLbl}>Companions On Duty</Text>
                </View>
                <View style={styles.kpiBox}>
                  <Text style={[styles.kpiVal, { color: overview.kpis.openSos > 0 ? '#B91C1C' : '#13463F' }]}>
                    {overview.kpis.openSos}
                  </Text>
                  <Text style={styles.kpiLbl}>Open SOS</Text>
                </View>
              </View>
              {pilotKpis && (
                <View style={{ marginTop: 14, borderTopWidth: 1, borderTopColor: '#E4E4E7', paddingTop: 10 }}>
                  <Text style={{ fontSize: theme.typeScale.h3, fontWeight: '600', marginBottom: 6 }}>
                    Thiruvananthapuram Pilot Scorecard
                  </Text>
                  <Text style={{ fontSize: theme.typeScale.caption, color: theme.colors.textSecondary }}>
                    Active Families: {pilotKpis.activeFamilies}/{pilotKpis.breakEvenTargetFamilies} break-even · On-Time: {pilotKpis.onTimeVisitPct}% · Score: {pilotKpis.avgFamilyScoreOutOf10}/10 · Retention: {pilotKpis.companionRetentionPct}% · Incidents: {pilotKpis.seriousSafetyIncidents}
                  </Text>
                </View>
              )}
            </MobileCard>
          )}

          {tab === 'queue' && (
            <>
              <MobileCard>
                <Text style={[styles.heading, { fontSize: theme.typeScale.h2 }]}>
                  Verification Queue ({queue.length})
                </Text>
              </MobileCard>
              {queue.length === 0 ? (
                <MobileCard>
                  <Text style={{ fontSize: theme.typeScale.body, color: theme.colors.textSecondary }}>
                    No pending accounts to verify.
                  </Text>
                </MobileCard>
              ) : (
                queue.map((u) => (
                  <MobileCard key={u.id}>
                    <MobileBadge label={u.role.replace(/_/g, ' ')} tone="warning" />
                    <Text style={{ fontSize: theme.typeScale.h3, fontWeight: '600', marginTop: 6 }}>{u.fullName}</Text>
                    <Text style={{ fontSize: theme.typeScale.caption, color: theme.colors.textSecondary, marginBottom: 10 }}>
                      {u.email}
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      <View style={{ flex: 1 }}>
                        <MobileButton label="Verify" largeText={largeText} onPress={() => verifyUser(u.id, true)} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <MobileButton label="Reject" variant="danger" largeText={largeText} onPress={() => verifyUser(u.id, false)} />
                      </View>
                    </View>
                  </MobileCard>
                ))
              )}
            </>
          )}

          {tab === 'requests' &&
            requests.map((r) => (
              <MobileCard key={r.id}>
                <MobileBadge label={r.status} tone={r.status === 'ACTIVE' ? 'success' : 'primary'} />
                <Text style={{ fontSize: theme.typeScale.h3, fontWeight: '600', marginTop: 6 }}>{r.title}</Text>
                <Text style={{ fontSize: theme.typeScale.caption, color: theme.colors.textSecondary }}>
                  {r.city} · Family: {r.requester.fullName}
                </Text>
              </MobileCard>
            ))}

          {tab === 'sos' && (
            <>
              <MobileCard>
                <Text style={[styles.heading, { fontSize: theme.typeScale.h2 }]}>
                  Open SOS Alerts ({sosList.length})
                </Text>
              </MobileCard>
              {sosList.length === 0 ? (
                <MobileCard>
                  <Text style={{ fontSize: theme.typeScale.body, color: theme.colors.textSecondary }}>
                    Zero active SOS emergencies.
                  </Text>
                </MobileCard>
              ) : (
                sosList.map((s) => (
                  <MobileCard key={s.id}>
                    <MobileBadge label="OPEN EMERGENCY" tone="warning" />
                    <Text style={{ fontSize: theme.typeScale.h3, fontWeight: '600', marginTop: 6 }}>
                      {s.raisedBy.fullName} ({s.raisedBy.role})
                    </Text>
                    <Text style={{ fontSize: theme.typeScale.body, marginVertical: 6 }}>{s.message || 'Immediate help requested'}</Text>
                    <MobileButton label="Resolve SOS" largeText={largeText} onPress={() => resolveSos(s.id)} />
                  </MobileCard>
                ))
              )}
            </>
          )}
        </ScrollView>
      )}

      <View style={[styles.tabBar, { borderTopColor: theme.colors.border }]}>
        {[
          { key: 'overview' as AdminTab, label: 'Overview', Icon: LayoutDashboard },
          { key: 'queue' as AdminTab, label: 'Verify', Icon: ShieldCheck },
          { key: 'requests' as AdminTab, label: 'Requests', Icon: ClipboardList },
          { key: 'sos' as AdminTab, label: 'SOS', Icon: AlertTriangle },
          { key: 'settings' as AdminTab, label: 'Settings', Icon: Settings },
        ].map((item) => {
          const active = tab === item.key;
          return (
            <MobileTabButton
              key={item.key}
              label={item.label}
              active={active}
              Icon={item.Icon}
              activeColor={theme.colors.primary[700]}
              mutedColor={theme.colors.textMuted}
              onPress={() => setTab(item.key)}
            />
          );
        })}
      </View>
    </View>
  );
}

function MobileTabButton({
  label,
  active,
  Icon,
  activeColor,
  mutedColor,
  onPress,
}: {
  label: string;
  active: boolean;
  Icon: React.ElementType;
  activeColor: string;
  mutedColor: string;
  onPress: () => void;
}) {
  const { Pressable } = require('react-native');
  return (
    <Pressable onPress={onPress} style={styles.tabItem} accessibilityRole="tab" accessibilityState={{ selected: active }}>
      <Icon size={20} color={active ? activeColor : mutedColor} />
      <Text style={{ fontSize: 12, fontWeight: active ? '700' : '500', color: active ? activeColor : mutedColor }}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scrollContent: { padding: 16, gap: 14 },
  heading: { fontWeight: '600', marginTop: 6 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 },
  kpiBox: { width: '48%', padding: 12, borderWidth: 1, borderColor: '#E4E4E7', backgroundColor: '#FAFAFA' },
  kpiVal: { fontSize: 24, fontWeight: '700', color: '#13463F' },
  kpiLbl: { fontSize: 12, color: '#52525B', marginTop: 2 },
  tabBar: { flexDirection: 'row', borderTopWidth: 1, backgroundColor: '#FFFFFF', paddingVertical: 6 },
  tabItem: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', gap: 4 },
});
