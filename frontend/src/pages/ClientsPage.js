import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Plus, ChevronRight } from 'lucide-react';
import { StatusBadge } from '@/components/StatusBadge';
import api from '@/lib/api';

export default function ClientsPage() {
  const [clients, setClients] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (statusFilter && statusFilter !== 'all') params.set('status', statusFilter);
    api.get(`/clients?${params}`)
      .then(res => setClients(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [search, statusFilter]);

  return (
    <div className="space-y-8" data-testid="clients-page">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-5xl font-normal text-[var(--c-primary)] tracking-tight" style={{ fontFamily: 'Playfair Display, serif' }}>
            Clients
          </h1>
          <p className="text-sm text-[var(--c-secondary)] mt-1" style={{ fontFamily: 'Manrope, sans-serif' }}>
            {clients.length} total clients
          </p>
        </div>
        <Link
          to="/clients/new"
          data-testid="add-client-btn"
          className="flex items-center gap-2 px-5 py-2.5 bg-[#4f46e5] hover:bg-[#4338ca] text-white text-sm font-semibold transition-colors"
          style={{ fontFamily: 'Manrope, sans-serif' }}
        >
          <Plus size={14} /> Add Client
        </Link>
      </div>

      {/* Search & filter */}
      <div className="flex items-center gap-3">
        <div className="relative w-72">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--c-muted)]" />
          <input
            placeholder="Search clients..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            data-testid="client-search-input"
            className="w-full h-11 pl-10 pr-4 border text-sm focus:outline-none focus:border-[#4f46e5] transition-colors"
            style={{
              background: 'var(--c-surface)',
              borderColor: 'var(--c-border)',
              color: 'var(--c-primary)',
              fontFamily: 'Manrope, sans-serif',
            }}
          />
        </div>
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          data-testid="status-filter-select"
          className="h-11 px-4 border text-sm focus:outline-none focus:border-[#4f46e5] transition-colors appearance-none cursor-pointer"
          style={{
            background: 'var(--c-surface)',
            borderColor: 'var(--c-border)',
            color: 'var(--c-secondary)',
            fontFamily: 'Manrope, sans-serif',
            minWidth: 140,
          }}
        >
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {/* Table */}
      <div className="border border-[var(--c-border)]" style={{ background: 'var(--c-surface)' }}>
        {/* Table header */}
        <div
          className="grid grid-cols-[1fr_200px_160px_120px_120px_40px] border-b border-[var(--c-border)] px-6 py-3"
          style={{ background: 'var(--c-surface-stripe)' }}
        >
          {['CLIENT', 'EMAIL', 'COMPANY', 'AMOUNT', 'STATUS', ''].map((h, i) => (
            <span key={i} className="text-[10px] font-semibold text-[var(--c-muted)] tracking-widest" style={{ fontFamily: 'Manrope, sans-serif' }}>{h}</span>
          ))}
        </div>

        {loading ? (
          <div className="px-6 py-8 text-center text-sm text-[var(--c-muted)]" style={{ fontFamily: 'Manrope, sans-serif' }}>Loading...</div>
        ) : clients.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-sm text-[var(--c-muted)]" style={{ fontFamily: 'Manrope, sans-serif' }}>No clients found</p>
            <Link to="/clients/new" className="text-xs text-indigo-400 hover:text-indigo-300 mt-2 inline-block" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Add your first client
            </Link>
          </div>
        ) : (
          clients.map((c, i) => (
            <div
              key={c.id}
              className="grid grid-cols-[1fr_200px_160px_120px_120px_40px] items-center px-6 py-3.5 border-b border-[var(--c-border)] last:border-0 cursor-pointer hover:bg-[var(--c-hover)] transition-colors"
              style={{ animationDelay: `${i * 30}ms` }}
              onClick={() => navigate(`/clients/${c.id}`)}
              data-testid={`client-row-${c.id}`}
            >
              <div>
                <p className="text-sm font-medium text-[var(--c-primary)]" style={{ fontFamily: 'Manrope, sans-serif' }}>{c.name}</p>
              </div>
              <p className="text-sm text-[var(--c-secondary)] truncate pr-4" style={{ fontFamily: 'Manrope, sans-serif' }}>{c.email}</p>
              <p className="text-sm text-[var(--c-secondary)] truncate pr-4" style={{ fontFamily: 'Manrope, sans-serif' }}>{c.company_name || '—'}</p>
              <p className="text-sm text-[var(--c-primary)]" style={{ fontFamily: 'JetBrains Mono, monospace' }}>
                {c.payment_amount ? `$${Number(c.payment_amount).toFixed(0)}` : '—'}
              </p>
              <div><StatusBadge status={c.status} /></div>
              <ChevronRight size={14} className="text-[var(--c-border)] justify-self-end" />
            </div>
          ))
        )}
      </div>
    </div>
  );
}
