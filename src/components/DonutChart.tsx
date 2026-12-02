import React from 'react';
import { Text, View } from 'react-native';
import { CATEGORIES } from '../constants/categories';
import { colors, money, s } from './ui';

const palette = ['#226B53', '#E8A34A', '#5C86B8', '#B97391', '#7E8F50', '#9B78B5', '#CB7055', '#7D8C94'];
export const categoryColor = (category: string) => palette[Math.max(0, CATEGORIES.findIndex(c => c === category)) % palette.length];

export function DonutChart({ categories }: { categories: { category: string; amount: number }[] }) {
  const rows = categories.filter(c => c.amount > 0);
  const total = rows.reduce((sum, c) => sum + c.amount, 0);
  // Small overlapping radial strips form a ring using only React Native views.
  // The outer circular clip and inner mask give the ring smooth boundaries.
  const count = 360;
  const stops: { end: number; color: string }[] = [];
  let cumulative = 0;
  rows.forEach(c => { cumulative += c.amount; stops.push({ end: cumulative / total, color: categoryColor(c.category) }); });
  return <View style={{ alignItems: 'center', gap: 12 }} accessible accessibilityLabel={total ? `총 지출 ${money(total)}. ${rows.map(c => `${c.category} ${(c.amount / total * 100).toFixed(1)}퍼센트`).join(', ')}` : '지출 없음'}>
    <View style={{ width: 220, height: 220, borderRadius: 110, overflow: 'hidden', backgroundColor: colors.pale }}>
      {total > 0 && Array.from({ length: count }, (_, i) => <View key={i} pointerEvents="none" style={{ position: 'absolute', width: 220, height: 220, transform: [{ rotate: `${i}deg` }] }}><View style={{ position: 'absolute', left: 108.5, top: 0, width: 3, height: 110, backgroundColor: (stops.find(c => c.end > i / count) || stops[stops.length - 1]).color }} /></View>)}
      <View style={{ position: 'absolute', left: 34, top: 34, width: 152, height: 152, borderRadius: 76, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center', padding: 12 }}><Text style={s.muted}>총 지출</Text><Text adjustsFontSizeToFit numberOfLines={1} style={[s.heading, { marginTop: 8 }]}>{money(total)}</Text></View>
    </View>
  </View>;
}
