import React from 'react';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { getMobileTheme, type MobileThemeMode } from '../../theme';

export function MobileButton({
  label,
  onPress,
  variant = 'primary',
  mode = 'light',
  largeText = false,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  mode?: MobileThemeMode;
  largeText?: boolean;
}) {
  const theme = getMobileTheme(mode, largeText);
  const bg =
    variant === 'primary'
      ? theme.colors.primary[700]
      : variant === 'danger'
        ? theme.colors.danger.main
        : theme.colors.surface;
  const textColor = variant === 'secondary' ? theme.colors.textPrimary : '#FFFFFF';

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: bg,
          borderColor: variant === 'secondary' ? theme.colors.borderStrong : 'transparent',
          borderWidth: variant === 'secondary' ? 1 : 0,
          borderRadius: theme.radius.md,
          minHeight: theme.minTapTarget,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <Text style={[styles.buttonText, { color: textColor, fontSize: theme.typeScale.body }]}>{label}</Text>
    </Pressable>
  );
}

export function MobileCard({
  children,
  style,
  mode = 'light',
}: {
  children: React.ReactNode;
  style?: ViewStyle;
  mode?: MobileThemeMode;
}) {
  const theme = getMobileTheme(mode);
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.lg,
          padding: theme.spacing[4],
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function MobileBadge({
  label,
  tone = 'primary',
}: {
  label: string;
  tone?: 'primary' | 'success' | 'warning';
}) {
  const theme = getMobileTheme('light');
  const bg =
    tone === 'success'
      ? theme.colors.success.light
      : tone === 'warning'
        ? theme.colors.warning.light
        : theme.colors.primary[50];
  const color =
    tone === 'success'
      ? theme.colors.success.dark
      : tone === 'warning'
        ? theme.colors.warning.dark
        : theme.colors.primary[800];

  return (
    <View style={[styles.badge, { backgroundColor: bg, borderRadius: theme.radius.pill }]}>
      <Text style={[styles.badgeText, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  buttonText: {
    fontWeight: '600',
  },
  card: {
    borderWidth: 1,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  badgeText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
