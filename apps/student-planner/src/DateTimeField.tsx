import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { Platform, Pressable, Text, View } from 'react-native';
import { toHHMM } from './utils';
import { useColors, useS } from './ui';

type Props = { value: Date; mode: 'date' | 'time'; onChange: (d: Date) => void; style?: object; accessibilityLabel?: string };

export function DateTimeField({ value, mode, onChange, style, accessibilityLabel }: Props) {
  const s = useS();
  const c = useColors();
  if (Platform.OS === 'ios') {
    return (
      <DateTimePicker
        accessibilityLabel={accessibilityLabel}
        value={value}
        mode={mode}
        display="compact"
        locale="vi-VN"
        themeVariant={c.dark ? 'dark' : 'light'}
        onChange={(_, d) => d && onChange(d)}
        style={{ alignSelf: 'flex-start', marginBottom: 8 }}
      />
    );
  }
  if (Platform.OS === 'web') {
    const p2 = (n: number) => String(n).padStart(2, '0');
    const str = mode === 'date'
      ? `${value.getFullYear()}-${p2(value.getMonth() + 1)}-${p2(value.getDate())}`
      : `${p2(value.getHours())}:${p2(value.getMinutes())}`;
    const onWeb = (v: string) => {
      if (!v) return;
      const d = new Date(value);
      if (mode === 'date') {
        const [y, m, day] = v.split('-').map(Number);
        d.setFullYear(y, m - 1, day);
      } else {
        const [h, mi] = v.split(':').map(Number);
        d.setHours(h, mi, 0, 0);
      }
      onChange(d);
    };
    return (
      <View style={[s.input, style, { flexDirection: 'row', alignItems: 'center', gap: 6, overflow: 'hidden', minWidth: 0 }]}>
        <Ionicons name={mode === 'date' ? 'calendar-outline' : 'time-outline'} size={18} color={c.primary} />
        <input
          aria-label={accessibilityLabel}
          type={mode}
          value={str}
          onChange={(e) => onWeb(e.target.value)}
          style={{ flex: 1, width: 0, minWidth: 0, padding: 0, margin: 0, border: 'none', outline: 'none', background: 'transparent', color: c.text, fontWeight: 600, fontSize: 16, fontFamily: 'inherit', colorScheme: c.dark ? 'dark' : 'light' }}
        />
      </View>
    );
  }
  const label = mode === 'date' ? value.toLocaleDateString('vi-VN') : toHHMM(value);
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel ? `${accessibilityLabel}, ${label}` : undefined}
      style={[s.input, style, { flexDirection: 'row', alignItems: 'center', gap: 8 }]}
      onPress={() =>
        DateTimePickerAndroid.open({
          value,
          mode,
          is24Hour: true,
          onChange: (e, d) => e.type === 'set' && d && onChange(d),
        })
      }>
      <Ionicons name={mode === 'date' ? 'calendar-outline' : 'time-outline'} size={18} color={c.primary} />
      <Text style={{ color: c.text, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}
