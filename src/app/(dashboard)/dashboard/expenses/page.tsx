import type { Metadata } from 'next';
import { ExpensesManager } from '@/modules/expenses';
import { ModuleErrorBoundary } from '@/shared/components/ModuleErrorBoundary';

export const metadata: Metadata = { title: 'Expenses' };

export default function Page() {
  return (
    <ModuleErrorBoundary name="Expenses" feature="expenses">
      <ExpensesManager />
    </ModuleErrorBoundary>
  );
}
