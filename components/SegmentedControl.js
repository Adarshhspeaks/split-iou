import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { colors, fonts, radius } from '../theme';

export default function SegmentedControl({ options, value, onChange, style }) {
  return (
    <View style={[s.track, style]}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <TouchableOpacity
            key={opt.value}
            onPress={() => onChange(opt.value)}
            activeOpacity={0.85}
            style={[s.item, active && s.activeItem]}
          >
            <Text style={[s.text, active && s.activeText]}>{opt.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  track: {
    flexDirection: 'row',
    backgroundColor: '#E8F2FC',
    borderRadius: radius.md,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  item: {
    flex: 1,
    minHeight: 40,
    borderRadius: radius.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  activeItem: {
    backgroundColor: colors.white,
    shadowColor: colors.ink,
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  text: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.muted,
  },
  activeText: {
    color: colors.ink,
    fontFamily: fonts.bold,
  },
});
