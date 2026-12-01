import React, { useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AVPlaybackStatus, ResizeMode, Video } from 'expo-av';
import { useTheme } from '../theme/theme';

interface SplashScreenProps {
  onFinish: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  const { colors } = useTheme();
  const doneRef = useRef(false);
  const [videoError, setVideoError] = useState(false);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    onFinish();
  };

  // Sécurité : si la lecture vidéo échoue ou dépasse 11 s, passe automatiquement à la connexion
  useEffect(() => {
    const fallbackMs = videoError ? 2500 : 11000;
    const t = setTimeout(finish, fallbackMs);
    return () => clearTimeout(t);
  }, [videoError]);

  const handleStatusUpdate = (status: AVPlaybackStatus) => {
    if (status.isLoaded && status.didJustFinish) {
      finish();
    }
  };

  return (
    <View style={styles.root}>
      {!videoError ? (
        <Video
          source={require('../../assets/videos/koneva-splash.mp4')}
          style={StyleSheet.absoluteFill}
          resizeMode={ResizeMode.COVER}
          shouldPlay
          isLooping={false}
          isMuted={false}
          onPlaybackStatusUpdate={handleStatusUpdate}
          onError={() => setVideoError(true)}
        />
      ) : (
        <View style={styles.fallback}>
          <Image
            source={require('../../assets/images/koneva-logo.png')}
            style={styles.fallbackLogo}
            resizeMode="contain"
          />
          <Text style={[styles.fallbackTitle, { color: '#0F1C3A' }]}>Koneva</Text>
        </View>
      )}

      <SafeAreaView style={styles.overlay} pointerEvents="box-none">
        <View />
        <Pressable
          onPress={finish}
          hitSlop={12}
          style={[styles.skipBtn, { borderColor: 'rgba(35, 85, 190, 0.25)' }]}
        >
          <Text style={[styles.skipTxt, { color: colors.primary }]}>Passer</Text>
        </Pressable>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F3F7FD',
  },
  overlay: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: 22,
    paddingBottom: 24,
  },
  skipBtn: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.82)',
    borderWidth: 1,
  },
  skipTxt: {
    fontSize: 14,
    fontWeight: '700',
  },
  fallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3F7FD',
  },
  fallbackLogo: {
    width: 128,
    height: 128,
  },
  fallbackTitle: {
    fontSize: 34,
    fontWeight: '800',
    marginTop: 18,
  },
});
