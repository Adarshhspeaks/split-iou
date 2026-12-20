import { View, Text, StyleSheet } from 'react-native';
import { colors, fonts } from '../theme';

export default function Avatar({ name = '?', size = 44 }) {
  const clean = (name || '?').trim();
  const initial = clean ? clean[0].toUpperCase() : '?';
  const idx = initial.charCodeAt(0) % colors.avatarTints.length;
  const tint = colors.avatarTints[idx];

  return (
    <View
      style={[
        s.circle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: tint.bg,
        },
      ]}
    >
      <Text style={[s.text, { color: tint.text, fontSize: size * 0.42 }]}>{initial}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  circle: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    fontFamily: fonts.bold,
  },
});
