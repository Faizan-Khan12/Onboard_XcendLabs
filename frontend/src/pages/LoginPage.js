import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/auth-context';
import { FileText } from 'lucide-react';
import { toast } from 'sonner';

export default function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState('login');

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    const form = new FormData(e.target);
    try {
      await login(form.get('email'), form.get('password'));
      toast.success('Welcome back!');
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    const form = new FormData(e.target);
    try {
      await register(form.get('email'), form.get('password'), form.get('name'));
      toast.success('Account created!');
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const inputClass = "w-full h-11 px-4 border text-sm focus:outline-none focus:border-[#4f46e5] transition-colors";
  const labelClass = "block text-[10px] font-semibold uppercase tracking-widest mb-1.5";

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{ background: 'var(--c-bg)' }}
      data-testid="login-page"
    >
      <div className="w-full max-w-[440px]">
        <div
          className="border border-[var(--c-border)]"
          style={{ background: 'var(--c-surface)' }}
        >
          {/* Logo */}
          <div className="px-10 pt-10 pb-6 border-b border-[var(--c-border)]">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 bg-[#4f46e5] flex items-center justify-center shrink-0">
                <FileText size={18} className="text-white" />
              </div>
              <span className="text-xl font-semibold text-[var(--c-primary)]" style={{ fontFamily: 'Playfair Display, serif' }}>
                ClientFlow
              </span>
            </div>
            <p className="text-xs text-[var(--c-tertiary)]" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Agency Operations Platform
            </p>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-[var(--c-border)]">
            <button
              onClick={() => setTab('login')}
              data-testid="login-tab"
              className={`flex-1 py-3 text-xs font-semibold transition-colors ${
                tab === 'login' ? 'bg-[#4f46e5] text-white' : 'text-[var(--c-tertiary)] hover:text-[var(--c-primary)]'
              }`}
              style={{ fontFamily: 'Manrope, sans-serif' }}
            >
              Sign In
            </button>
            <button
              onClick={() => setTab('register')}
              data-testid="register-tab"
              className={`flex-1 py-3 text-xs font-semibold transition-colors border-l border-[var(--c-border)] ${
                tab === 'register' ? 'bg-[#4f46e5] text-white' : 'text-[var(--c-tertiary)] hover:text-[var(--c-primary)]'
              }`}
              style={{ fontFamily: 'Manrope, sans-serif' }}
            >
              Register
            </button>
          </div>

          {/* Form */}
          <div className="px-10 py-8">
            {tab === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-5">
                <div className="mb-6">
                  <h2 className="text-2xl font-normal text-[var(--c-primary)]" style={{ fontFamily: 'Playfair Display, serif' }}>
                    Welcome back
                  </h2>
                  <p className="text-xs text-[var(--c-secondary)] mt-1" style={{ fontFamily: 'Manrope, sans-serif' }}>
                    Sign in to your team account
                  </p>
                </div>
                <div>
                  <label
                    className={labelClass}
                    style={{ fontFamily: 'Manrope, sans-serif', color: 'var(--c-tertiary)' }}
                  >Email</label>
                  <input
                    name="email"
                    type="email"
                    placeholder="team@agency.com"
                    required
                    data-testid="login-email-input"
                    className={inputClass}
                    style={{
                      background: 'var(--c-surface-input)',
                      borderColor: 'var(--c-border)',
                      color: 'var(--c-primary)',
                      fontFamily: 'Manrope, sans-serif',
                    }}
                  />
                </div>
                <div>
                  <label
                    className={labelClass}
                    style={{ fontFamily: 'Manrope, sans-serif', color: 'var(--c-tertiary)' }}
                  >Password</label>
                  <input
                    name="password"
                    type="password"
                    placeholder="Enter password"
                    required
                    data-testid="login-password-input"
                    className={inputClass}
                    style={{
                      background: 'var(--c-surface-input)',
                      borderColor: 'var(--c-border)',
                      color: 'var(--c-primary)',
                      fontFamily: 'Manrope, sans-serif',
                    }}
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  data-testid="login-submit-btn"
                  className="w-full h-12 bg-[#4f46e5] hover:bg-[#4338ca] text-white text-sm font-semibold transition-colors disabled:opacity-50 mt-2"
                  style={{ fontFamily: 'Manrope, sans-serif' }}
                >
                  {loading ? 'Signing in...' : 'Sign In'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-5">
                <div className="mb-6">
                  <h2 className="text-2xl font-normal text-[var(--c-primary)]" style={{ fontFamily: 'Playfair Display, serif' }}>
                    Create account
                  </h2>
                  <p className="text-xs text-[var(--c-secondary)] mt-1" style={{ fontFamily: 'Manrope, sans-serif' }}>
                    Join your team on ClientFlow
                  </p>
                </div>
                <div>
                  <label
                    className={labelClass}
                    style={{ fontFamily: 'Manrope, sans-serif', color: 'var(--c-tertiary)' }}
                  >Full Name</label>
                  <input
                    name="name"
                    placeholder="Jane Smith"
                    required
                    data-testid="register-name-input"
                    className={inputClass}
                    style={{
                      background: 'var(--c-surface-input)',
                      borderColor: 'var(--c-border)',
                      color: 'var(--c-primary)',
                      fontFamily: 'Manrope, sans-serif',
                    }}
                  />
                </div>
                <div>
                  <label
                    className={labelClass}
                    style={{ fontFamily: 'Manrope, sans-serif', color: 'var(--c-tertiary)' }}
                  >Email</label>
                  <input
                    name="email"
                    type="email"
                    placeholder="team@agency.com"
                    required
                    data-testid="register-email-input"
                    className={inputClass}
                    style={{
                      background: 'var(--c-surface-input)',
                      borderColor: 'var(--c-border)',
                      color: 'var(--c-primary)',
                      fontFamily: 'Manrope, sans-serif',
                    }}
                  />
                </div>
                <div>
                  <label
                    className={labelClass}
                    style={{ fontFamily: 'Manrope, sans-serif', color: 'var(--c-tertiary)' }}
                  >Password</label>
                  <input
                    name="password"
                    type="password"
                    placeholder="Min 6 characters"
                    required
                    minLength={6}
                    data-testid="register-password-input"
                    className={inputClass}
                    style={{
                      background: 'var(--c-surface-input)',
                      borderColor: 'var(--c-border)',
                      color: 'var(--c-primary)',
                      fontFamily: 'Manrope, sans-serif',
                    }}
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  data-testid="register-submit-btn"
                  className="w-full h-12 bg-[#4f46e5] hover:bg-[#4338ca] text-white text-sm font-semibold transition-colors disabled:opacity-50 mt-2"
                  style={{ fontFamily: 'Manrope, sans-serif' }}
                >
                  {loading ? 'Creating account...' : 'Create Account'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
