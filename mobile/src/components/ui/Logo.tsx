import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';

const fullLightImg = require('../../../assets/brand/sanidhyam-logo-full.png');
const fullDarkImg = require('../../../assets/brand/sanidhyam-logo-full-light.png');
const iconImg = require('../../../assets/brand/sanidhyam-icon.png');

export function Logo({
  variant = 'full',
  theme = 'light',
  height = 44,
}: {
  variant?: 'full' | 'icon';
  theme?: 'light' | 'dark';
  height?: number;
}) {
  if (variant === 'icon') {
    return (
      <View style={[styles.iconWrap, { width: height, height }]}>
        <Image
          source={iconImg}
          accessibilityLabel="Sanidhyam logo"
          contentFit="contain"
          style={{ width: height, height }}
        />
      </View>
    );
  }

  const width = Math.round(height * (3840 / 1068));
  return (
    <Image
      source={theme === 'dark' ? fullDarkImg : fullLightImg}
      accessibilityLabel="Sanidhyam logo"
      contentFit="contain"
      style={{ width, height }}
    />
  );
}

const styles = StyleSheet.create({
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
