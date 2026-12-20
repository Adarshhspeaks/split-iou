import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '../theme';

export default function ScreenBackground({ children, style }) {
  return (
    <LinearGradient colors={colors.skyGradient} style={[s.root, style]}>
      {/* Soft cloud-like circles in bottom corners (RN alternative to CSS blur) */}
      <View pointerEvents="none" style={[s.cloud, s.cloudLeft]} />
      <View pointerEvents="none" style={[s.cloud, s.cloudRight]} />
      <View pointerEvents="none" style={[s.cloud, s.cloudCenter]} />
      {children}
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  cloud: {
    position: 'absolute',
    backgroundColor: 'rgba(255, 255, 255, 0.55)',
    borderRadius: 999,
  },
  cloudLeft: {
    width: 240,
    height: 240,
    bottom: -70,
    left: -60,
  },
  cloudRight: {
    width: 280,
    height: 280,
    bottom: -90,
    right: -70,
  },
  cloudCenter: {
    width: 180,
    height: 180,
    bottom: -80,
    left: '30%',
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },
});
