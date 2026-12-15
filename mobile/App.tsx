import React, { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View, type ImageSourcePropType } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Calendar, Home, MessageSquare, ShieldCheck, User } from 'lucide-react-native';
import { brand, careRequests, formatInr, serviceCategories } from '@sanidhyam/shared';
import { getMobileTheme } from './src/theme';
import { Logo, MobileBadge, MobileButton, MobileCard } from './src/components/ui';

type TabKey = 'home' | 'services' | 'requests' | 'chat' | 'settings';

const serviceAssets: Record<string, ImageSourcePropType> = {
  'elderly-companionship': require('./assets/images/elderly-care-companionship.webp'),
  'personal-care-hygiene': require('./assets/images/personal-care-hygiene.webp'),
  'mobility-fall-prevention': require('./assets/images/mobility-fall-prevention.webp'),
  'medication-reminders': require('./assets/images/medication-reminders.webp'),
};

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [largeText, setLargeText] = useState(false);
  const theme = getMobileTheme('light', largeText);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.backgroundSubtle }]}>
        <StatusBar style="light" />
        <View style={[styles.header, { backgroundColor: '#000000' }]}>
          <View style={styles.brandRow}>
            <Logo variant="icon" theme="dark" height={40} />
            <View>
              <Text style={[styles.brand, { fontSize: theme.typeScale.h2 }]}>{brand.name}</Text>
              <Text style={[styles.tagline, { fontSize: theme.typeScale.caption, color: theme.colors.secondary[400] }]}>
                {brand.logoTagline}
              </Text>
            </View>
          </View>
          <MobileButton
            label={largeText ? '125% Text' : 'A+ Text'}
            variant="secondary"
            largeText={largeText}
            onPress={() => setLargeText((v) => !v)}
          />
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          <MobileCard>
            <MobileBadge label="Old-Age Home Care Only" tone="success" />
            <Text style={[styles.heading, { fontSize: theme.typeScale.h2, color: theme.colors.textPrimary }]}>
              {activeTab === 'home' && 'Trusted Care for Your Parents'}
              {activeTab === 'services' && '11 Senior Care Services'}
              {activeTab === 'requests' && 'Care Requests & Shifts'}
              {activeTab === 'chat' && 'Coordinator Messages'}
              {activeTab === 'settings' && 'Accessibility & Account'}
            </Text>
            <Text style={{ fontSize: theme.typeScale.body, color: theme.colors.textSecondary }}>
              Sanidhyam connects Care Requesters with admin-verified Care Partners—featuring geofenced GPS shift
              check-ins and daily elder care logs across Thiruvananthapuram, Kochi, Bengaluru, and Chennai.
            </Text>
          </MobileCard>

          {serviceCategories.slice(0, 4).map((svc) => (
            <MobileCard key={svc.id}>
              <Image source={serviceAssets[svc.slug]} style={styles.cardImage} resizeMode="cover" />
              <View style={styles.rowBetween}>
                <Text style={{ fontSize: theme.typeScale.h3, fontWeight: '600', color: theme.colors.textPrimary }}>
                  {svc.title}
                </Text>
              </View>
              <Text style={{ fontSize: theme.typeScale.body, color: theme.colors.textSecondary, marginTop: 4 }}>
                {svc.shortDesc}
              </Text>
              <Text
                style={{
                  fontSize: theme.typeScale.body,
                  fontWeight: '700',
                  color: theme.colors.primary[700],
                  marginTop: 8,
                }}
              >
                From {formatInr(svc.startingMonthlyInr)}/month
              </Text>
            </MobileCard>
          ))}

          {careRequests.slice(0, 1).map((req) => (
            <MobileCard key={req.id}>
              <MobileBadge label={req.status} />
              <Text style={{ fontSize: theme.typeScale.h3, fontWeight: '600', color: theme.colors.textPrimary, marginTop: 8 }}>
                {req.title}
              </Text>
              <Text style={{ fontSize: theme.typeScale.body, color: theme.colors.textSecondary, marginTop: 4 }}>
                Elder: {req.elderName} ({req.elderAge} yrs) · {req.workingHours}
              </Text>
            </MobileCard>
          ))}
        </ScrollView>

        <View style={[styles.tabBar, { backgroundColor: theme.colors.surface, borderTopColor: theme.colors.border }]}>
          {[
            { key: 'home' as const, label: 'Home', Icon: Home },
            { key: 'services' as const, label: 'Services', Icon: ShieldCheck },
            { key: 'requests' as const, label: 'Requests', Icon: Calendar },
            { key: 'chat' as const, label: 'Messages', Icon: MessageSquare },
            { key: 'settings' as const, label: 'Settings', Icon: User },
          ].map(({ key, label, Icon }) => {
            const focused = activeTab === key;
            const color = focused ? theme.colors.primary[700] : theme.colors.textMuted;
            return (
              <Pressable key={key} onPress={() => setActiveTab(key)} style={styles.tabItem} accessibilityRole="tab">
                <Icon size={22} color={color} />
                <Text style={{ fontSize: 12, fontWeight: focused ? '700' : '500', color }}>{label}</Text>
              </Pressable>
            );
          })}
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brand: { color: '#FFFFFF', fontWeight: '700' },
  tagline: { marginTop: 2 },
  scrollContent: { padding: 16, gap: 12 },
  cardImage: { width: '100%', height: 150, marginBottom: 10 },
  heading: { fontWeight: '700', marginTop: 10, marginBottom: 6 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingVertical: 8,
  },
  tabItem: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
});
