import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { Button, colors, s } from './ui';
import { isDate, today } from '../utils/dateUtils';
import { shiftMonth } from '../state/form';

export function CalendarField({ label, value, onChange, error, disabled = false, clearable = true }: {
  label: string; value: string; onChange: (date: string) => void; error?: string; disabled?: boolean; clearable?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(today().slice(0, 7));
  const [year, mon] = month.split('-').map(Number);
  const offset = new Date(year, mon - 1, 1).getDay();
  const days = new Date(year, mon, 0).getDate();
  const choose = (date: string) => { onChange(date); setOpen(false); };
  return <View style={{ gap: 7 }}><Text style={s.label}>{label}</Text>
    <Pressable disabled={disabled} accessibilityState={{ disabled }} accessibilityRole="button" accessibilityLabel={`${label} ${value || '선택 안 함'}, 달력 열기`} onPress={() => { setMonth((isDate(value) ? value : today()).slice(0, 7)); setOpen(true); }} style={[s.input, { opacity: disabled ? 0.45 : 1 }, !!error && { borderColor: colors.red }]}><Text style={{ color: value ? colors.ink : colors.muted }}>{value || '날짜 선택'}　▦</Text></Pressable>
    {!!error && <Text style={s.error}>{error}</Text>}
    <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: '#00000066', padding: 16 }}>
        <View accessibilityViewIsModal style={{ backgroundColor: 'white', borderRadius: 20, maxHeight: '90%', width: '100%', maxWidth: 440, alignSelf: 'center' }}>
          <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
            <Text style={s.heading}>{label} 선택</Text>
            <View style={s.between}><Button title="이전 달" secondary onPress={() => setMonth(m => shiftMonth(m, -1))} /><Text style={s.label}>{year}년 {mon}월</Text><Button title="다음 달" secondary onPress={() => setMonth(m => shiftMonth(m, 1))} /></View>
            <View style={{ flexDirection: 'row' }}>{['일','월','화','수','목','금','토'].map(d => <Text key={d} style={{ width: '14.285714%', textAlign: 'center', color: colors.muted }}>{d}</Text>)}</View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{Array.from({ length: Math.ceil((offset + days) / 7) * 7 }, (_, i) => {
              const day = i - offset + 1;
              if (day < 1 || day > days) return <View key={i} style={{ width: '14.285714%', height: 44 }} />;
              const date = `${month}-${String(day).padStart(2, '0')}`;
              return <Pressable key={i} accessibilityRole="button" accessibilityLabel={date} accessibilityState={{ selected: date === value }} onPress={() => choose(date)} style={{ width: '14.285714%', minHeight: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: date === value ? colors.green : 'white', borderWidth: date === today() ? 1 : 0, borderColor: colors.green }}><Text style={{ color: date === value ? 'white' : colors.ink }}>{day}</Text></Pressable>;
            })}</View>
            <Button title="오늘 선택" secondary onPress={() => choose(today())} />
            {clearable && <Button title="날짜 해제 (전체 기간)" secondary onPress={() => choose('')} />}
            <Button title="취소" secondary onPress={() => setOpen(false)} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  </View>;
}
