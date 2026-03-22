import { useTheme } from '@/lib/theme';

const darkStyles = {
  draft:     { bg: '#33333340', border: '#555555', text: '#999999' },
  pending:   { bg: '#FBBF2415', border: '#FBBF24', text: '#FBBF24' },
  sent:      { bg: '#60A5FA15', border: '#60A5FA', text: '#60A5FA' },
  viewed:    { bg: '#A78BFA15', border: '#A78BFA', text: '#A78BFA' },
  signed:    { bg: '#4ADE8015', border: '#4ADE80', text: '#4ADE80' },
  paid:      { bg: '#4ADE8015', border: '#4ADE80', text: '#4ADE80' },
  failed:    { bg: '#F8717115', border: '#F87171', text: '#F87171' },
  expired:   { bg: '#F8717115', border: '#F87171', text: '#F87171' },
  active:    { bg: '#4ADE8015', border: '#4ADE80', text: '#4ADE80' },
  inactive:  { bg: '#33333340', border: '#555555', text: '#999999' },
  initiated: { bg: '#FBBF2415', border: '#FBBF24', text: '#FBBF24' },
};

const lightStyles = {
  draft:     { bg: '#F0EEE9', border: '#C4C2BE', text: '#6B6965' },
  pending:   { bg: '#FEF3C7', border: '#D97706', text: '#92400E' },
  sent:      { bg: '#DBEAFE', border: '#2563EB', text: '#1D4ED8' },
  viewed:    { bg: '#EDE9FE', border: '#7C3AED', text: '#5B21B6' },
  signed:    { bg: '#D1FAE5', border: '#059669', text: '#065F46' },
  paid:      { bg: '#D1FAE5', border: '#059669', text: '#065F46' },
  failed:    { bg: '#FEE2E2', border: '#DC2626', text: '#991B1B' },
  expired:   { bg: '#FEE2E2', border: '#DC2626', text: '#991B1B' },
  active:    { bg: '#D1FAE5', border: '#059669', text: '#065F46' },
  inactive:  { bg: '#F0EEE9', border: '#C4C2BE', text: '#6B6965' },
  initiated: { bg: '#FEF3C7', border: '#D97706', text: '#92400E' },
};

export function StatusBadge({ status }) {
  const { theme } = useTheme();
  const s = status?.toLowerCase() || 'draft';
  const palette = theme === 'light' ? lightStyles : darkStyles;
  const st = palette[s] || palette.draft;

  return (
    <span
      data-testid={`status-badge-${s}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        background: st.bg,
        border: `1px solid ${st.border}`,
        color: st.text,
        fontFamily: 'Manrope, sans-serif',
        fontSize: 11,
        fontWeight: 600,
        padding: '3px 10px',
        letterSpacing: '0.02em',
      }}
    >
      {s.charAt(0).toUpperCase() + s.slice(1)}
    </span>
  );
}
