import type { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { DateTimeField } from '../DateTimeField';
import { Chip, Chips, FormLabel, useS } from '../ui';
import { fromHHMM, toHHMM } from '../utils';
import { dateForDay } from './lessons';
import type { TeachingClass } from './types';

export function TeacherPage({ children, form }: { children: ReactNode; form?: boolean }) {
  const s = useS();
  return (
    <ScrollView style={s.screen} contentContainerStyle={form ? s.formPad : s.pad}
      keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <View style={{ width: '100%', maxWidth: 740, alignSelf: 'center' }}>{children}</View>
    </ScrollView>
  );
}

export function ClassSelect({ classes, value, onChange }: { classes: TeachingClass[]; value: string; onChange: (value: string) => void }) {
  const s = useS();
  if (!classes.length) return <Text style={s.sub}>Thêm lớp trong mục Lớp dạy trước.</Text>;
  return (
    <View style={{ gap: 6 }}>
      <FormLabel>Lớp dạy</FormLabel>
      <Chips>
        {classes.map((group) => (
          <Chip key={group.id} label={`${group.name} · ${group.subject}`} active={group.id === value} onPress={() => onChange(group.id)} />
        ))}
      </Chips>
    </View>
  );
}

export function DayField({ label, value, onChange }: { label: string; value: string; onChange: (value: Date) => void }) {
  return (
    <View style={{ gap: 6 }}>
      <FormLabel>{label}</FormLabel>
      <DateTimeField mode="date" accessibilityLabel={label} value={dateForDay(value)} onChange={onChange} />
    </View>
  );
}

export function TimeFields({ start, end, setStart, setEnd }: {
  start: string; end: string; setStart: (value: string) => void; setEnd: (value: string) => void;
}) {
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
        <FormLabel>Giờ bắt đầu</FormLabel>
        <DateTimeField mode="time" accessibilityLabel="Giờ bắt đầu" value={fromHHMM(start)} onChange={(date) => setStart(toHHMM(date))} />
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
        <FormLabel>Giờ kết thúc</FormLabel>
        <DateTimeField mode="time" accessibilityLabel="Giờ kết thúc" value={fromHHMM(end)} onChange={(date) => setEnd(toHHMM(date))} />
      </View>
    </View>
  );
}
