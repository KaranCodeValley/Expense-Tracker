import { useState } from 'react';
import { useIncomes } from '../hooks/useData';
import { api } from '../utils/api';
import { formatCurrency, formatDate, getIncomeCategoryInfo } from '../utils/format';
import { Income, IncomeCategoryId } from '../types';
import {
  Plus, Search, X, ChevronLeft, ChevronRight, Trash2, Edit3,
  Download, Loader2, Wallet
} from 'lucide-react';

const INCOME_CATEGORIES: IncomeCategoryId[] = [
  'salary', 'freelancing', 'business', 'investments',
  'rental', 'interest', 'dividends', 'royalties',
  'gifts', 'refunds', 'other'
];

const PAYMENT_METHODS = [
  { id: 'bank_transfer', label: 'Bank Transfer' },
  { id: 'upi', label: 'UPI' },
  { id: 'cash', label: 'Cash' },
  { id: 'cheque', label: 'Cheque' },
  { id: 'debit_card', label: 'Debit Card' },
  { id: 'credit_card', label: 'Credit Card' },
  { id: 'other', label: 'Other' }
];

export default function IncomePage() {
  const [page, setPage] = useState(1);
  const [filterCategory, setFilterCategory] = useState('');
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingIncome, setEditingIncome] = useState<Income | null>(null);

  const { data, loading, refetch } = useIncomes({
    page,
    category: filterCategory || undefined,
    search: search || undefined
  });

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this income?')) return;
    await api.delete(`/income/${id}`);
    refetch();
  };

  const handleEdit = (income: Income) => {
    setEditingIncome(income);
    setShowModal(true);
  };

  const handleAdd = () => {
    setEditingIncome(null);
    setShowModal(true);
  };

  const handleSave = () => {
    setShowModal(false);
    setEditingIncome(null);
    refetch();
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-xl font-bold dark:text-white">Income</h2>
        <div className="flex items-center gap-2">
          <button onClick={handleAdd} className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" /> Add Income
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            className="input pl-10"
            placeholder="Search income..."
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <select
          className="input w-full sm:w-48"
          value={filterCategory}
          onChange={e => { setFilterCategory(e.target.value); setPage(1); }}
        >
          <option value="">All categories</option>
          {INCOME_CATEGORIES.map(c => (
            <option key={c} value={c}>{getIncomeCategoryInfo(c).label}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="card overflow-hidden dark:bg-gray-800 dark:border-gray-700">
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <div className="w-6 h-6 border-2 border-gray-900 dark:border-gray-100 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : !data?.incomes.length ? (
          <div className="text-center py-16 text-gray-400">
            <Wallet className="w-10 h-10 mx-auto mb-3 opacity-50" />
            <p className="text-sm">No income found</p>
            <p className="text-xs mt-1">Start tracking by adding your first income</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-gray-700">
                    <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Title</th>
                    <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Category</th>
                    <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Date</th>
                    <th className="text-right px-5 py-3 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Amount</th>
                    <th className="text-right px-5 py-3 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider w-20"></th>
                  </tr>
                </thead>
                <tbody>
                  {data.incomes.map(inc => {
                    const info = getIncomeCategoryInfo(inc.category);
                    return (
                      <tr key={inc._id} className="border-b border-gray-50 dark:border-gray-700/50 hover:bg-gray-50/50 dark:hover:bg-gray-700/30 transition-colors">
                        <td className="px-5 py-3.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-medium text-gray-900 dark:text-gray-100">{inc.title}</span>
                            {inc.isRecurring && (
                              <span className="text-[10px] bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400 px-1.5 py-0.5 rounded-md font-medium">
                                Recurring
                              </span>
                            )}
                          </div>
                          {inc.notes && (
                            <div className="text-xs text-gray-400 dark:text-gray-500 mt-0.5 truncate max-w-[250px]">
                              {inc.notes}
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-lg"
                            style={{ backgroundColor: info.color + '15', color: info.color }}
                          >
                            <span>{info.icon}</span> {info.label}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-gray-500 dark:text-gray-400">{formatDate(inc.date)}</td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="font-mono font-medium text-green-600 dark:text-green-400">
                            +{formatCurrency(inc.amount)}
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => handleEdit(inc)}
                              className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDelete(inc._id)}
                              className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/30 text-gray-400 hover:text-red-500"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {data.pagination.pages > 1 && (
              <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100 dark:border-gray-700">
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {data.pagination.total} records · Page {data.pagination.page} of {data.pagination.pages}
                </span>
                <div className="flex gap-1">
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-30"
                  >
                    <ChevronLeft className="w-4 h-4 dark:text-gray-300" />
                  </button>
                  <button
                    onClick={() => setPage(p => Math.min(data.pagination.pages, p + 1))}
                    disabled={page === data.pagination.pages}
                    className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-30"
                  >
                    <ChevronRight className="w-4 h-4 dark:text-gray-300" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <IncomeModal
          income={editingIncome}
          onClose={() => { setShowModal(false); setEditingIncome(null); }}
          onSave={handleSave}
        />
      )}
    </div>
  );
}

// ── Modal component ──────────────────────────────────────────────

function IncomeModal({ income, onClose, onSave }: {
  income: Income | null;
  onClose: () => void;
  onSave: () => void;
}) {
  const isEdit = !!income;

  const [form, setForm] = useState({
    amount: income?.amount?.toString() || '',
    title: income?.title || '',
    category: (income?.category || 'salary') as IncomeCategoryId,
    date: income?.date
      ? new Date(income.date).toISOString().split('T')[0]
      : new Date().toISOString().split('T')[0],
    paymentMethod: income?.paymentMethod || 'bank_transfer',
    notes: income?.notes || '',
    isRecurring: income?.isRecurring || false
  });

  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        ...form,
        amount: parseFloat(form.amount),
        currency: 'INR'
      };
      if (isEdit) {
        await api.put(`/income/${income._id}`, payload);
      } else {
        await api.post('/income', payload);
      }
      onSave();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-lg font-bold dark:text-gray-100">{isEdit ? 'Edit Income' : 'Add Income'}</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700">
            <X className="w-4 h-4 dark:text-gray-400" />
          </button>
        </div>

        {error && <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 text-sm rounded-xl">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Amount + Date */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Amount (₹)</label>
              <input
                className="input font-mono"
                type="number" step="0.01" min="0.01"
                value={form.amount}
                onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                placeholder="0.00" required
              />
            </div>
            <div>
              <label className="label">Date</label>
              <input
                className="input"
                type="date"
                value={form.date}
                onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                required
              />
            </div>
          </div>

          <div>
            <label className="label">Title</label>
            <input
              className="input"
              value={form.title}
              onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              placeholder="e.g. Monthly Salary, Freelance Project"
              required
            />
          </div>

          <div>
            <label className="label">Category</label>
            <div className="grid grid-cols-4 gap-2">
              {INCOME_CATEGORIES.map(c => {
                const info = getIncomeCategoryInfo(c);
                const selected = form.category === c;
                return (
                  <button
                    key={c} type="button"
                    onClick={() => setForm(f => ({ ...f, category: c }))}
                    className={`flex flex-col items-center gap-1 p-2 rounded-xl text-xs transition-all ${
                      selected
                        ? 'ring-2 ring-green-600 dark:ring-green-400 bg-green-50 dark:bg-green-900/30 font-medium'
                        : 'hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-500 dark:text-gray-400'
                    }`}
                  >
                    <span className="text-lg">{info.icon}</span>
                    <span className="truncate w-full text-center dark:text-gray-300" style={{ fontSize: '10px' }}>{info.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="label">Payment Method</label>
            <select className="input" value={form.paymentMethod} onChange={e => setForm(f => ({ ...f, paymentMethod: e.target.value }))}>
              {PAYMENT_METHODS.map(pm => (
                <option key={pm.id} value={pm.id}>{pm.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">Notes (optional)</label>
            <textarea
              className="input"
              rows={2}
              value={form.notes}
              onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
              placeholder="Any additional details..."
            />
          </div>

          {/* Recurring checkbox */}
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={form.isRecurring}
              onChange={e => setForm(f => ({ ...f, isRecurring: e.target.checked }))}
              className="w-4 h-4 rounded border-gray-300 dark:border-gray-600"
            />
            <span className="text-gray-600 dark:text-gray-400">This is a recurring income</span>
          </label>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving ? 'Saving...' : isEdit ? 'Update' : 'Add Income'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
