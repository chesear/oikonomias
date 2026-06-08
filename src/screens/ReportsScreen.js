import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { BarChart, PieChart } from 'react-native-chart-kit';
import { getTransactionsByDateRange } from '../database/db';
import { CATEGORIES } from '../utils/receiptParser';

const W = Dimensions.get('window').width - 32;
const COLORS = ['#F59E0B', '#10B981', '#F97316', '#6366F1', '#8B5CF6'];
const PERIODS = ['This Month', 'Last Month', 'Last 3 Months', 'This Year'];

function getDateRange(period) {
  const now = new Date();
  const y = now.getFullYear(), m = now.getMonth();
  if (period === 'This Month') return [`${y}-${String(m+1).padStart(2,'0')}-01`, `${y}-${String(m+1).padStart(2,'0')}-31`];
  if (period === 'Last Month') { const lm = m === 0 ? 12 : m; const ly = m === 0 ? y-1 : y; return [`${ly}-${String(lm).padStart(2,'0')}-01`, `${ly}-${String(lm).padStart(2,'0')}-31`]; }
  if (period === 'Last 3 Months') { const d = new Date(y, m-2, 1); return [`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-01`, `${y}-${String(m+1).padStart(2,'0')}-31`]; }
  return [`${y}-01-01`, `${y}-12-31`];
}

export default function ReportsScreen() {
  const [period, setPeriod] = useState('This Month');
  const [transactions, setTransactions] = useState([]);

  useFocusEffect(useCallback(() => { loadData(); }, [period]));

  async function loadData() {
    const [start, end] = getDateRange(period);
    const txs = await getTransactionsByDateRange(start, end);
    setTransactions(txs);
  }

  const total = transactions.reduce((s, t) => s + t.amount, 0);
  const byCategory = CATEGORIES.map((cat, i) => ({
    name: cat,
    amount: transactions.filter(t => t.category === cat).reduce((s, t) => s + t.amount, 0),
    color: COLORS[i],
    legendFontColor: '#555',
    legendFontSize: 13,
  })).filter(c => c.amount > 0);

  const chartConfig = {
    backgroundColor: '#fff', backgroundGradientFrom: '#fff', backgroundGradientTo: '#fff',
    color: (opacity = 1) => `rgba(79, 70, 229, ${opacity})`,
    labelColor: () => '#555',
    barPercentage: 0.7,
  };

  return (
    <ScrollView style={s.container}>
      <View style={s.periodRow}>
        {PERIODS.map(p => (
          <TouchableOpacity key={p} style={[s.periodBtn, period === p && s.periodBtnActive]} onPress={() => setPeriod(p)}>
            <Text style={[s.periodText, period === p && s.periodTextActive]}>{p}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={s.summaryCard}>
        <Text style={s.summaryLabel}>Total Spending</Text>
        <Text style={s.summaryTotal}>${total.toFixed(2)}</Text>
        <Text style={s.summaryPeriod}>{period} · {transactions.length} transactions</Text>
      </View>

      {byCategory.length > 0 && (
        <View style={s.chartCard}>
          <Text style={s.chartTitle}>By Category</Text>
          <PieChart
            data={byCategory}
            width={W}
            height={180}
            chartConfig={chartConfig}
            accessor="amount"
            backgroundColor="transparent"
            paddingLeft="8"
            hasLegend
          />
        </View>
      )}

      {byCategory.length > 0 && (
        <View style={s.chartCard}>
          <Text style={s.chartTitle}>Spending Breakdown</Text>
          <BarChart
            data={{
              labels: byCategory.map(c => c.name.split(' ')[0]),
              datasets: [{ data: byCategory.map(c => c.amount) }],
            }}
            width={W}
            height={200}
            chartConfig={chartConfig}
            style={{ borderRadius: 8 }}
            showValuesOnTopOfBars
            fromZero
          />
        </View>
      )}

      {byCategory.length === 0 &&
        <Text style={s.empty}>No transactions for this period</Text>}

      <View style={s.tableCard}>
        <Text style={s.chartTitle}>Category Totals</Text>
        {byCategory.map((cat) => (
          <View key={cat.name} style={s.tableRow}>
            <View style={[s.dot, { backgroundColor: cat.color }]} />
            <Text style={s.catName}>{cat.name}</Text>
            <Text style={s.catPct}>{total > 0 ? ((cat.amount / total) * 100).toFixed(0) : 0}%</Text>
            <Text style={s.catAmt}>${cat.amount.toFixed(2)}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa' },
  periodRow: { flexDirection: 'row', flexWrap: 'wrap', padding: 12, gap: 6 },
  periodBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: '#e5e7eb', backgroundColor: '#fff' },
  periodBtnActive: { backgroundColor: '#4F46E5', borderColor: '#4F46E5' },
  periodText: { fontSize: 12, color: '#555' },
  periodTextActive: { color: '#fff', fontWeight: '600' },
  summaryCard: { backgroundColor: '#4F46E5', margin: 16, marginTop: 4, borderRadius: 12, padding: 20, alignItems: 'center' },
  summaryLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 14 },
  summaryTotal: { color: '#fff', fontSize: 36, fontWeight: 'bold', marginVertical: 4 },
  summaryPeriod: { color: 'rgba(255,255,255,0.7)', fontSize: 13 },
  chartCard: { backgroundColor: '#fff', margin: 16, marginTop: 0, borderRadius: 12, padding: 16 },
  chartTitle: { fontSize: 15, fontWeight: '600', color: '#1a1a2e', marginBottom: 12 },
  tableCard: { backgroundColor: '#fff', margin: 16, marginTop: 0, borderRadius: 12, padding: 16, marginBottom: 32 },
  tableRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderTopWidth: 0.5, borderTopColor: '#f0f0f0' },
  dot: { width: 10, height: 10, borderRadius: 5, marginRight: 10 },
  catName: { flex: 1, fontSize: 14, color: '#333' },
  catPct: { fontSize: 13, color: '#999', marginRight: 12 },
  catAmt: { fontSize: 14, fontWeight: '600', color: '#1a1a2e', minWidth: 70, textAlign: 'right' },
  empty: { textAlign: 'center', color: '#999', marginTop: 60, fontSize: 15 },
});
