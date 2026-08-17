import { View, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { useThemeColors } from '../context/ThemeContext';
import { Spacing, BorderRadius } from '../constants/theme';

interface SyncIndicatorProps {
  isOnline: boolean;
  pendingCount: number;
}

export default function SyncIndicator({ isOnline, pendingCount }: SyncIndicatorProps) {
  const { colors } = useThemeColors();

  if (pendingCount === 0 && isOnline) return null;

  const bgColor = isOnline ? colors.warning + '20' : colors.expense + '20';
  const fgColor = isOnline ? colors.warning : colors.expense;

  return (
    <View style={[styles.container, { backgroundColor: bgColor }]}>
      <Ionicons
        name={isOnline ? 'sync-outline' : 'cloud-offline-outline'}
        size={16}
        color={fgColor}
      />
      <Text style={[styles.text, { color: fgColor }]}>
        {isOnline ? `${pendingCount} transaction(s) pending sync` : 'Offline'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    marginHorizontal: Spacing.md,
    borderRadius: BorderRadius.sm,
    gap: 6,
  },
  text: {
    fontSize: 12,
    fontWeight: '500',
  },
});
