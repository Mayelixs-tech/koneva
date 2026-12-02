import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/theme';
import { TabKey } from '../types/models';

interface BottomTabBarProps {
  activeTab: TabKey;
  unreadCount: number;
  forceDark?: boolean;
  onSelect: (tab: TabKey) => void;
}

const ITEMS: { key: TabKey; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'messages', label: 'Messages', icon: 'chatbubble-ellipses-outline' },
  { key: 'agenda', label: 'Agenda', icon: 'calendar-outline' },
  { key: 'reels', label: 'Réels', icon: 'film-outline' },
  { key: 'calls', label: 'Appels', icon: 'call-outline' },
];

export const BottomTabBar: React.FC<BottomTabBarProps> = ({
  activeTab,
  unreadCount,
  forceDark = false,
  onSelect,
}) => {
  const { colors } = useTheme();
  const bg = forceDark ? '#0B0D14' : colors.card;
  const border = forceDark ? 'rgba(255,255,255,0.12)' : colors.border;
  const muted = forceDark ? '#94A3B8' : colors.textMuted;

  return (
    <View style={[styles.bar, { backgroundColor: bg, borderTopColor: border }]}>
      {ITEMS.map((item) => {
        const active = item.key === activeTab;
        return (
          <Pressable key={item.key} onPress={() => onSelect(item.key)} style={styles.tab}>
            <View style={styles.iconWrap}>
              <Ionicons name={item.icon} size={24} color={active ? colors.primary : muted} />
              {item.key === 'messages' && unreadCount > 0 && (
                <View style={[styles.badge, { backgroundColor: colors.primary }]}>
                  <Text style={styles.badgeText}>{unreadCount}</Text>
                </View>
              )}
            </View>
            <Text style={[styles.label, { color: active ? colors.primary : muted }]}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: 1, paddingTop: 10, paddingBottom: 14 },
  tab: { flex: 1, alignItems: 'center', gap: 4 },
  iconWrap: { position: 'relative' },
  badge: {
    position: 'absolute',
    top: -6,
    right: -10,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#FFF', fontSize: 10, fontWeight: '800' },
  label: { fontSize: 12, fontWeight: '600' },
});
