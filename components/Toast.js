import { View, Text, StyleSheet } from 'react-native';
import { colors, fonts, radius } from '../theme';

export default function Toast({ message, type = 'info' }) {
  if (!message) return null;
  const bg = type === 'error' ? colors.red : type === 'success' ? colors.green : colors.ink;
  return (
    <View style={[s.toast, { backgroundColor: bg }]}>
      <Text style={s.text}>{message}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  toast: {
    position: 'absolute',
    bottom: 90,
    left: 20,
    right: 20,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: radius.md,
    alignItems: 'center',
    zIndex: 100,
    elevation: 6,
  },
  text: {
    color: colors.white,
    fontFamily: fonts.semibold,
    fontSize: 14,
  },
});
