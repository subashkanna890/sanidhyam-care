import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Eye, EyeOff } from 'lucide-react-native';
import { getMobileTheme } from './src/theme';
import { Logo, MobileBadge, MobileButton, MobileCard } from './src/components/ui';
import { MobileAuthUser, mobileLogin, mobileLogout, restoreMobileSession } from './src/lib/auth';
import { AdminPortal } from './src/portals/AdminPortal';
import { PartnerPortal } from './src/portals/PartnerPortal';
import { RequesterPortal } from './src/portals/RequesterPortal';

export default function App() {
  const [largeText, setLargeText] = useState(false);
  const [authUser, setAuthUser] = useState<MobileAuthUser | null>(null);
  const [authRestoring, setAuthRestoring] = useState(true);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const theme = getMobileTheme('light', largeText);

  useEffect(() => {
    restoreMobileSession()
      .then((user) => setAuthUser(user))
      .finally(() => setAuthRestoring(false));
  }, []);

  const handleMobileLogin = async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      const user = await mobileLogin(loginEmail, loginPassword, true);
      setAuthUser(user);
      setLoginPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleMobileLogout = async () => {
    setAuthBusy(true);
    await mobileLogout();
    setAuthUser(null);
    setAuthBusy(false);
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.backgroundSubtle }]}>
        <StatusBar style="light" />
        <View style={[styles.header, { backgroundColor: '#000000' }]}>
          <Logo variant="full" theme="dark" height={42} />
          <MobileButton
            label={largeText ? '125% Text' : 'A+ Text'}
            variant="secondary"
            largeText={largeText}
            onPress={() => setLargeText((v) => !v)}
          />
        </View>

        {authRestoring ? (
          <View style={styles.centerBox}>
            <Text style={{ fontSize: theme.typeScale.body, color: theme.colors.textSecondary }}>
              Restoring your Sanidhyam session...
            </Text>
          </View>
        ) : authUser && authUser.status === 'VERIFIED' ? (
          authUser.role === 'ADMIN' ? (
            <AdminPortal
              user={authUser}
              largeText={largeText}
              onToggleLargeText={() => setLargeText((v) => !v)}
              onLogout={handleMobileLogout}
            />
          ) : authUser.role === 'CARE_PARTNER' ? (
            <PartnerPortal
              user={authUser}
              largeText={largeText}
              onToggleLargeText={() => setLargeText((v) => !v)}
              onLogout={handleMobileLogout}
            />
          ) : (
            <RequesterPortal
              user={authUser}
              largeText={largeText}
              onToggleLargeText={() => setLargeText((v) => !v)}
              onLogout={handleMobileLogout}
            />
          )
        ) : (
          <ScrollView contentContainerStyle={styles.loginContent}>
            <MobileCard>
              <MobileBadge label="Sanidhyam Elder Home Care" tone="success" />
              <Text style={[styles.heading, { fontSize: theme.typeScale.h2, color: theme.colors.textPrimary }]}>
                Sign in to your portal
              </Text>
              <Text style={{ fontSize: theme.typeScale.body, color: theme.colors.textSecondary, marginTop: 4, marginBottom: 14 }}>
                Session persists securely in Expo SecureStore for Care Requesters, Sanidhyam Companions, and Admins.
              </Text>

              {authError && (
                <Text style={{ fontSize: theme.typeScale.caption, color: theme.colors.danger.main, marginBottom: 10 }}>
                  {authError}
                </Text>
              )}

              <Text style={styles.fieldLabel}>Email Address</Text>
              <TextInput
                value={loginEmail}
                onChangeText={setLoginEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                placeholder="email@example.com"
                style={[styles.input, { fontSize: theme.typeScale.body }]}
              />

              <Text style={[styles.fieldLabel, { marginTop: 12 }]}>Password</Text>
              <View style={styles.passwordWrap}>
                <TextInput
                  value={loginPassword}
                  onChangeText={setLoginPassword}
                  secureTextEntry={!showPassword}
                  placeholder="Enter your password"
                  style={[styles.input, { flex: 1, fontSize: theme.typeScale.body }]}
                />
                <Pressable
                  onPress={() => setShowPassword((v) => !v)}
                  accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                  style={styles.eyeButton}
                >
                  {showPassword ? <EyeOff size={20} color="#52525B" /> : <Eye size={20} color="#52525B" />}
                </Pressable>
              </View>

              <View style={{ marginTop: 16 }}>
                <MobileButton
                  label={authBusy ? 'Signing in...' : 'Sign In'}
                  largeText={largeText}
                  onPress={handleMobileLogin}
                />
              </View>
            </MobileCard>
          </ScrollView>
        )}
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
    paddingVertical: 12,
  },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  loginContent: { padding: 16, gap: 16 },
  heading: { fontWeight: '600', marginTop: 8 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: '#3F3F46', marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: '#D4D4D8',
    borderRadius: 6,
    minHeight: 48,
    paddingHorizontal: 12,
    backgroundColor: '#FFFFFF',
  },
  passwordWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  eyeButton: {
    minWidth: 48,
    minHeight: 48,
    borderWidth: 1,
    borderColor: '#D4D4D8',
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
});
