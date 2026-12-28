'use client';

import { Receipt } from 'lucide-react';
import { StatTile } from '@/shared/components/ui/StatTile';
import { fmtKES, todayIso } from '@/shared/lib/format';
import { useRemote } from '@/shared/lib/use-store';
import { expensesRemote, inMonth, monthKey, previousMonth, sumAmount } from '../services/expenses.service';

export function ExpensesStat() {
  const { data, loading, failed } = useRemote(expensesRemote);
  const month = monthKey(todayIso());
  const now = sumAmount(inMonth(data, month));
  const before = sumAmount(inMonth(data, previousMonth(month)));
  return (
    <StatTile
      label="Expenses this month"
      icon={Receipt}
      tone="ink"
      value={fmtKES(now)}
      hint={before > 0 ? `${fmtKES(before)} last month` : `${inMonth(data, month).length} recorded`}
      loading={loading}
      failed={failed}
    />
  );
}
