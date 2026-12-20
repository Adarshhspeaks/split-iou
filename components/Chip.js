import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import { colors, fonts, radius } from '../theme';

export default function Chip({ label, selected, onPress, style }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      style={[s.chip, selected ? s.selected : s.unselected, style]}
    >
      <Text style={[s.text, selected ? s.textSelected : s.textUnselected]}>{label}</Text>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  chip: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: radius.full,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  selected: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  unselected: {
    backgroundColor: colors.white,
    borderColor: colors.border,
  },
  text: {
    fontFamily: fonts.semibold,
    fontSize: 14,
  },
  textSelected: { color: colors.white },
  textUnselected: { color: colors.ink },
});
