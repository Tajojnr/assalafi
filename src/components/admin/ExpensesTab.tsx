import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import type { Expense, ExpenseCategory } from '../../types';
import { formatNaira } from '../../lib/format';
import { deleteExpense, getExpenses, saveExpenses } from '../../lib/storage';
import { deleteExpenseFromDB, insertExpenseToDB } from '../../lib/supabase';
import type { DataSource } from './useAdminData';

const CATEGORY_ORDER: readonly ExpenseCategory[] = [
  'waybill',
  'packaging',
  'procurement',
  'shop_bills',
  'other'
];

const CATEGORY_LABELS: Readonly<Record<ExpenseCategory, string>> = {
  waybill: 'Waybill and cargo',
  packaging: 'Packaging',
  procurement: 'Stock purchases',
  shop_bills: 'Shop bills',
  other: 'Other'
};

function isExpenseCategory(value: string): value is ExpenseCategory {
  return Object.prototype.hasOwnProperty.call(CATEGORY_LABELS, value);
}

function todayIsoDate(): string {
  return new Date().toLocaleDateString('en-CA');
}

interface ExpensesTabProps {
  expenses: readonly Expense[];
  source: DataSource;
  onChanged: () => Promise<void>;
}

export function ExpensesTab({ expenses, source, onChanged }: ExpensesTabProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('waybill');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayIsoDate);
  const [isSaving, setIsSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const sorted = useMemo(
    () => expenses.slice().sort((a, b) => b.date.localeCompare(a.date)),
    [expenses]
  );

  const total = useMemo(() => expenses.reduce((sum, expense) => sum + expense.amount, 0), [expenses]);

  const amountValue = Number(amount);
  const canSubmit =
    title.trim().length > 0 && Number.isFinite(amountValue) && amountValue > 0 && date.length > 0 && !isSaving;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;

    setIsSaving(true);
    setError('');

    const expense: Expense = {
      id: crypto.randomUUID(),
      title: title.trim(),
      category,
      amount: amountValue,
      date
    };

    if (source === 'cloud') {
      const saved = await insertExpenseToDB(expense);
      if (!saved) {
        setError('Could not save the expense. Check your connection and try again.');
        setIsSaving(false);
        return;
      }
    }

    saveExpenses([expense, ...getExpenses()]);
    await onChanged();

    setTitle('');
    setAmount('');
    setDate(todayIsoDate());
    setIsSaving(false);
  };

  const handleDelete = async (expense: Expense) => {
    const confirmed = window.confirm(
      `Delete "${expense.title}" (${formatNaira(expense.amount)})? This cannot be undone.`
    );
    if (!confirmed) return;

    setBusyId(expense.id);
    setError('');

    if (source === 'cloud') {
      const removed = await deleteExpenseFromDB(expense.id);
      if (!removed) {
        setError('Could not delete the expense. Try again.');
        setBusyId(null);
        return;
      }
    }

    deleteExpense(expense.id);
    await onChanged();
    setBusyId(null);
  };

  return (
    <div className="space-y-6">
      {source === 'local' && (
        <p className="rounded-lg border border-neutral-300 bg-white px-4 py-3 text-sm text-neutral-700">
          Expenses are being saved in this browser only. They will not appear on other devices until the cloud
          connection works.
        </p>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="grid grid-cols-1 gap-3 rounded-xl border border-neutral-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-[1fr_12rem_9rem_10rem_auto] lg:items-end"
      >
        <div className="sm:col-span-2 lg:col-span-1">
          <label htmlFor="expense-title" className="block text-sm font-medium text-neutral-700">
            What was it for
          </label>
          <input
            id="expense-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="expense-category" className="block text-sm font-medium text-neutral-700">
            Category
          </label>
          <select
            id="expense-category"
            value={category}
            onChange={(e) => {
              if (isExpenseCategory(e.target.value)) {
                setCategory(e.target.value);
              }
            }}
            className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
          >
            {CATEGORY_ORDER.map((option) => (
              <option key={option} value={option}>
                {CATEGORY_LABELS[option]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="expense-amount" className="block text-sm font-medium text-neutral-700">
            Amount (naira)
          </label>
          <input
            id="expense-amount"
            type="number"
            inputMode="numeric"
            min="1"
            step="1"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="expense-date" className="block text-sm font-medium text-neutral-700">
            Date
          </label>
          <input
            id="expense-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={!canSubmit}
          className="rounded-lg bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isSaving ? 'Saving...' : 'Add expense'}
        </button>
      </form>

      <p role="alert" aria-live="polite" className="min-h-5 text-sm text-red-700">
        {error}
      </p>

      <div className="flex items-baseline justify-between text-sm text-neutral-600">
        <span>{expenses.length} recorded</span>
        <span>
          Total: <span className="font-semibold text-neutral-900">{formatNaira(total)}</span>
        </span>
      </div>

      {sorted.length === 0 ? (
        <div className="rounded-xl border border-neutral-200 bg-white p-12 text-center text-sm text-neutral-500">
          No expenses recorded yet.
        </div>
      ) : (
        <ul className="space-y-2">
          {sorted.map((expense) => (
            <li
              key={expense.id}
              className="flex items-center justify-between gap-4 rounded-xl border border-neutral-200 bg-white p-4"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-neutral-900">{expense.title}</p>
                <p className="text-xs text-neutral-500">
                  {CATEGORY_LABELS[expense.category]} | {expense.date}
                </p>
              </div>

              <div className="flex flex-shrink-0 items-center gap-3">
                <span className="text-sm font-semibold text-neutral-900">{formatNaira(expense.amount)}</span>
                <button
                  type="button"
                  disabled={busyId === expense.id}
                  onClick={() => void handleDelete(expense)}
                  className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm text-neutral-700 hover:border-red-700 hover:text-red-700 disabled:opacity-40"
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}