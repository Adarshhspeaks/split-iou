import { Text } from 'react-native';
import { formatINR } from '../utils/format';

export default function AmountText({ value, prefix = '', style }) {
  return (
    <Text style={[{ fontVariant: ['tabular-nums'] }, style]}>
      {prefix}{formatINR(value)}
    </Text>
  );
}
