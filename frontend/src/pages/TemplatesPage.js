import { useState, useEffect, useCallback } from 'react';
import { Plus, FileText, Edit2, Trash2, Eye, X } from 'lucide-react';
import { toast } from 'sonner';
import api from '@/lib/api';

const mn = { fontFamily: 'Manrope, sans-serif' };
const pf = { fontFamily: 'Playfair Display, serif' };
const mono = { fontFamily: 'JetBrains Mono, monospace' };

const DEFAULT_CONTENT = `<h1>SERVICE AGREEMENT</h1>
<p>This Service Agreement is entered into on <strong>{{date}}</strong> between:</p>
<h2>Parties</h2>
<p><strong>SERVICE PROVIDER:</strong> The Agency<br/>
<strong>CLIENT:</strong> {{client_name}}<br/>
<strong>Email:</strong> {{client_email}}<br/>
<strong>Company:</strong> {{client_company}}</p>
<h2>1. Scope of Services</h2>
<p>The Service Provider agrees to deliver professional services as outlined in the project scope discussed and agreed upon by both parties.</p>
<h2>2. Payment Terms</h2>
<p>The Client agrees to pay <strong>{{payment_amount}}</strong> as compensation for services rendered. Payment is due upon execution of this Agreement.</p>
<h2>3. Term and Termination</h2>
<p>This Agreement commences on the date first written above and continues until all services are satisfactorily completed, unless terminated by either party with 30 days written notice.</p>
<h2>4. Confidentiality</h2>
<p>Both parties agree to maintain confidentiality of any proprietary or sensitive information shared during this engagement.</p>
<h2>5. Governing Law</h2>
<p>This Agreement shall be governed by and construed in accordance with applicable laws.</p>
<h2>6. Acceptance</h2>
<p>By signing below, both parties acknowledge and agree to the terms outlined in this Agreement.</p>`;

const PLACEHOLDERS = [
  { key: '{{client_name}}', desc: 'Client full name' },
  { key: '{{client_email}}', desc: 'Client email' },
  { key: '{{client_company}}', desc: 'Company name' },
  { key: '{{payment_amount}}', desc: 'Payment amount' },
  { key: '{{date}}', desc: 'Onboarding date' },
];

function previewContent(html) {
  return html
    .replace(/{{client_name}}/g, 'Jane Smith')
    .replace(/{{client_email}}/g, 'jane@example.com')
    .replace(/{{client_company}}/g, 'Acme Corp')
    .replace(/{{company}}/g, 'Acme Corp')
    .replace(/{{payment_amount}}/g, '$2,500.00 USD')
    .replace(/{{amount}}/g, '$2,500.00 USD')
    .replace(/{{date}}/g, new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }))
    .replace(/{{onboarding_date}}/g, new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }));
}

export default function TemplatesPage() {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState(null); // null | 'create' | 'edit'
  const [editing, setEditing] = useState(null);
  const [showPreview, setShowPreview] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', content: DEFAULT_CONTENT });
  const [saving, setSaving] = useState(false);

  const fetchTemplates = useCallback(async () => {
    try {
      const res = await api.get('/templates');
      setTemplates(res.data);
    } catch {}
    setLoading(false);
  }, []);

  useEffect(() => { fetchTemplates(); }, [fetchTemplates]);

  const openCreate = () => {
    setForm({ name: '', description: '', content: DEFAULT_CONTENT });
    setEditing(null);
    setMode('create');
    setShowPreview(false);
    setTimeout(() => document.getElementById('template-editor')?.scrollIntoView({ behavior: 'smooth' }), 50);
  };

  const openEdit = (tmpl) => {
    setForm({ name: tmpl.name, description: tmpl.description || '', content: tmpl.content });
    setEditing(tmpl);
    setMode('edit');
    setShowPreview(false);
    setTimeout(() => document.getElementById('template-editor')?.scrollIntoView({ behavior: 'smooth' }), 50);
  };

  const closeForm = () => {
    setMode(null);
    setEditing(null);
    setShowPreview(false);
  };

  const handleSave = async () => {
    if (!form.name.trim()) { toast.error('Template name is required'); return; }
    if (!form.content.trim()) { toast.error('Template content is required'); return; }
    setSaving(true);
    try {
      if (mode === 'create') {
        await api.post('/templates', form);
        toast.success('Template created');
      } else {
        await api.put(`/templates/${editing.id}`, form);
        toast.success('Template updated');
      }
      fetchTemplates();
      closeForm();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to save template');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete template "${name}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/templates/${id}`);
      toast.success('Template deleted');
      fetchTemplates();
      if (editing?.id === id) closeForm();
    } catch {
      toast.error('Failed to delete template');
    }
  };

  return (
    <div className="space-y-8" data-testid="templates-page">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-5xl font-normal text-[var(--c-primary)] tracking-tight" style={pf}>
            Templates
          </h1>
          <p className="text-sm text-[var(--c-secondary)] mt-1" style={mn}>
            Reusable contract templates with dynamic client placeholders
          </p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#4f46e5] hover:bg-[#4338ca] text-white text-sm font-semibold transition-colors"
          style={mn}
          data-testid="new-template-btn"
        >
          <Plus size={14} /> New Template
        </button>
      </div>

      {/* Placeholder reference */}
      <div className="border border-[var(--c-border)] p-5" style={{ background: 'var(--c-surface)' }}>
        <p className="text-[10px] font-semibold text-[var(--c-muted)] uppercase tracking-widest mb-3" style={mn}>
          Available Placeholders — use these in your template content
        </p>
        <div className="flex flex-wrap gap-2">
          {PLACEHOLDERS.map(({ key, desc }) => (
            <div key={key} className="flex items-center gap-2 border border-[var(--c-border)] px-3 py-1.5" style={{ background: 'var(--c-surface-input)' }}>
              <span className="text-[11px] text-indigo-400" style={mono}>{key}</span>
              <span className="text-[11px] text-[var(--c-muted)]" style={mn}>{desc}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Template list */}
      <div className="border border-[var(--c-border)]" style={{ background: 'var(--c-surface)' }}>
        <div
          className="grid grid-cols-[1fr_180px_auto] border-b border-[var(--c-border)] px-6 py-3"
          style={{ background: 'var(--c-surface-stripe)' }}
        >
          {['TEMPLATE', 'CREATED', 'ACTIONS'].map(h => (
            <span key={h} className="text-[10px] font-semibold text-[var(--c-muted)] tracking-widest" style={mn}>{h}</span>
          ))}
        </div>

        {loading ? (
          <div className="px-6 py-8 text-center text-sm text-[var(--c-muted)]" style={mn}>Loading...</div>
        ) : templates.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <FileText size={28} className="mx-auto text-[var(--c-border)] mb-3" />
            <p className="text-sm text-[var(--c-muted)]" style={mn}>No templates yet</p>
            <button onClick={openCreate} className="text-xs text-indigo-400 hover:text-indigo-300 mt-2" style={mn}>
              Create your first template
            </button>
          </div>
        ) : (
          templates.map(t => (
            <div
              key={t.id}
              className="grid grid-cols-[1fr_180px_auto] items-center px-6 py-4 border-b border-[var(--c-border)] last:border-0 hover:bg-[var(--c-hover)] transition-colors"
              data-testid={`template-row-${t.id}`}
            >
              <div>
                <p className="text-sm font-medium text-[var(--c-primary)]" style={mn}>{t.name}</p>
                {t.description && (
                  <p className="text-xs text-[var(--c-tertiary)] mt-0.5 truncate max-w-sm" style={mn}>{t.description}</p>
                )}
              </div>
              <span className="text-xs text-[var(--c-tertiary)]" style={mn}>
                {new Date(t.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => openEdit(t)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border transition-colors hover:text-[var(--c-primary)] hover:border-[var(--c-tertiary)]"
                  style={{ ...mn, borderColor: 'var(--c-border)', color: 'var(--c-secondary)', background: 'var(--c-surface-input)' }}
                >
                  <Edit2 size={12} /> Edit
                </button>
                <button
                  onClick={() => handleDelete(t.id, t.name)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border transition-colors hover:bg-[#F87171]/10"
                  style={{ borderColor: 'rgba(248,113,113,0.2)', color: '#f87171', background: 'var(--c-surface-input)' }}
                >
                  <Trash2 size={12} /> Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Editor */}
      {mode && (
        <div id="template-editor" className="border border-[var(--c-border)]" style={{ background: 'var(--c-surface)' }}>
          {/* Editor header */}
          <div
            className="flex items-center justify-between px-6 py-4 border-b border-[var(--c-border)]"
            style={{ background: 'var(--c-surface-stripe)' }}
          >
            <h2 className="text-lg font-normal text-[var(--c-primary)]" style={pf}>
              {mode === 'create' ? 'New Template' : `Edit — ${editing?.name}`}
            </h2>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowPreview(p => !p)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border transition-colors"
                style={{
                  ...mn,
                  borderColor: showPreview ? '#4f46e5' : 'var(--c-border)',
                  color: showPreview ? '#818cf8' : 'var(--c-secondary)',
                  background: 'var(--c-surface-input)',
                }}
              >
                <Eye size={12} /> {showPreview ? 'Editor' : 'Preview'}
              </button>
              <button onClick={closeForm} className="p-1.5 hover:bg-[var(--c-hover-strong)] transition-colors">
                <X size={16} className="text-[var(--c-muted)]" />
              </button>
            </div>
          </div>

          <div className="p-6 space-y-5">
            {/* Name + description row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-semibold text-[var(--c-tertiary)] uppercase tracking-widest mb-1.5" style={mn}>
                  Template Name *
                </label>
                <input
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Web Design Agreement"
                  className="w-full h-10 px-4 border text-sm focus:outline-none focus:border-[#4f46e5] transition-colors"
                  style={{ background: 'var(--c-surface-input)', borderColor: 'var(--c-border)', color: 'var(--c-primary)', ...mn }}
                  data-testid="template-name-input"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-[var(--c-tertiary)] uppercase tracking-widest mb-1.5" style={mn}>
                  Description
                </label>
                <input
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="Brief description"
                  className="w-full h-10 px-4 border text-sm focus:outline-none focus:border-[#4f46e5] transition-colors"
                  style={{ background: 'var(--c-surface-input)', borderColor: 'var(--c-border)', color: 'var(--c-primary)', ...mn }}
                />
              </div>
            </div>

            {/* Content editor or preview */}
            {showPreview ? (
              <div>
                <label className="block text-[10px] font-semibold text-[var(--c-tertiary)] uppercase tracking-widest mb-1.5" style={mn}>
                  Preview (sample values)
                </label>
                <div
                  className="template-preview border border-[var(--c-border)] p-8 min-h-[400px]"
                  style={{ background: 'var(--c-bg)' }}
                  dangerouslySetInnerHTML={{ __html: previewContent(form.content) }}
                />
              </div>
            ) : (
              <div>
                <label className="block text-[10px] font-semibold text-[var(--c-tertiary)] uppercase tracking-widest mb-1.5" style={mn}>
                  HTML Content *
                </label>
                <textarea
                  value={form.content}
                  onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
                  rows={22}
                  placeholder="Enter HTML content with {{placeholders}}..."
                  className="w-full px-4 py-3 border text-sm focus:outline-none focus:border-[#4f46e5] transition-colors resize-y"
                  style={{ background: 'var(--c-surface-input)', borderColor: 'var(--c-border)', color: 'var(--c-primary)', ...mono }}
                  data-testid="template-content-input"
                />
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center gap-3 pt-1">
              <button
                onClick={handleSave}
                disabled={saving}
                className="px-8 py-2.5 bg-[#4f46e5] hover:bg-[#4338ca] text-white text-sm font-semibold transition-colors disabled:opacity-50"
                style={mn}
                data-testid="save-template-btn"
              >
                {saving ? 'Saving...' : mode === 'create' ? 'Create Template' : 'Save Changes'}
              </button>
              <button
                onClick={closeForm}
                className="px-6 py-2.5 border text-sm font-medium transition-colors hover:text-[var(--c-primary)]"
                style={{ ...mn, borderColor: 'var(--c-border)', color: 'var(--c-secondary)', background: 'var(--c-surface-input)' }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
