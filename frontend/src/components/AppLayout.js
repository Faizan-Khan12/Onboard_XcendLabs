import { useState, useEffect, useCallback } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, UserPlus, Bell, LogOut, FileText, Shield, Sun, Moon, BookOpen } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useTheme } from '@/lib/theme';
import api from '@/lib/api';

function NavItem({ to, icon: Icon, label, badge }) {
  return (
    <NavLink
      to={to}
      end
      className={({ isActive }) =>
        `flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium transition-all duration-150 ${
          isActive
            ? 'bg-[#4f46e5]/10 text-[var(--c-primary)] border-l-2 border-[#4f46e5]'
            : 'text-[var(--c-tertiary)] hover:text-[var(--c-primary)] hover:bg-[var(--c-hover-strong)] border-l-2 border-transparent'
        }`
      }
      data-testid={`nav-${label.toLowerCase().replace(/\s/g, '-')}`}
    >
      <Icon size={16} strokeWidth={1.5} />
      <span className="flex-1" style={{ fontFamily: 'Manrope, sans-serif' }}>{label}</span>
      {badge && (
        <span className="bg-[#4f46e5]/20 text-indigo-400 text-[10px] font-bold px-1.5 py-0.5 min-w-[18px] text-center">
          {badge}
        </span>
      )}
    </NavLink>
  );
}

function NotificationsDropdown() {
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);

  const fetchNotifications = useCallback(async () => {
    try {
      const [notifRes, countRes] = await Promise.all([
        api.get('/notifications'),
        api.get('/notifications/unread-count'),
      ]);
      setNotifications(notifRes.data);
      setUnread(countRes.data.count);
    } catch {}
  }, []);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 10000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  const markRead = async (id) => {
    await api.put(`/notifications/${id}/read`);
    fetchNotifications();
  };

  const markAllRead = async () => {
    await api.put('/notifications/read-all');
    fetchNotifications();
  };

  const timeAgo = (ts) => {
    const diff = Date.now() - new Date(ts).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'now';
    if (mins < 60) return `${mins}m`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h`;
    return `${Math.floor(hrs / 24)}d`;
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          data-testid="notifications-bell"
          className="relative p-2 hover:bg-[var(--c-hover-strong)] transition-colors rounded-sm"
        >
          <Bell size={17} strokeWidth={1.5} className="text-[var(--c-secondary)]" />
          {unread > 0 && (
            <span className="absolute top-1 right-1 min-w-[16px] h-4 bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center px-1 animate-pulse">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="w-80 p-0 border-[var(--c-border)]"
        style={{ background: 'var(--c-surface)' }}
        align="end"
      >
        <div className="flex items-center justify-between p-3 border-b border-[var(--c-border)]">
          <span className="text-sm font-semibold text-[var(--c-primary)]" style={{ fontFamily: 'Playfair Display, serif' }}>Notifications</span>
          {unread > 0 && (
            <button onClick={markAllRead} className="text-xs text-indigo-400 hover:text-indigo-300 font-medium" data-testid="mark-all-read-btn">
              Mark all read
            </button>
          )}
        </div>
        <ScrollArea className="max-h-72">
          {notifications.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--c-muted)]">No notifications</div>
          ) : (
            notifications.slice(0, 15).map((n) => (
              <button
                key={n.id}
                onClick={() => !n.is_read && markRead(n.id)}
                className={`w-full text-left p-3 border-b border-[var(--c-border)] hover:bg-[var(--c-hover)] transition-colors ${!n.is_read ? 'bg-[#4f46e5]/5' : ''}`}
                data-testid={`notification-${n.id}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--c-primary)] leading-tight">{n.title}</p>
                    <p className="text-xs text-[var(--c-tertiary)] mt-0.5 line-clamp-2">{n.message}</p>
                  </div>
                  <span className="text-[10px] text-[var(--c-muted)] shrink-0">{timeAgo(n.created_at)}</span>
                </div>
              </button>
            ))
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}

export default function AppLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { theme, toggle } = useTheme();
  const isAdmin = user?.role === 'admin';

  return (
    <div className="flex h-screen bg-[var(--c-bg)]" data-testid="app-layout">
      {/* Sidebar */}
      <aside className="w-[260px] border-r border-[var(--c-border)] flex flex-col shrink-0" style={{ background: 'var(--c-surface)' }}>
        {/* Logo */}
        <div className="px-5 py-5 border-b border-[var(--c-border)]">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-[#4f46e5] flex items-center justify-center shrink-0">
              <FileText size={16} className="text-white" />
            </div>
            <span className="text-lg font-semibold text-[var(--c-primary)]" style={{ fontFamily: 'Playfair Display, serif' }}>
              ClientFlow
            </span>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 space-y-0.5">
          <p className="text-[9px] font-semibold text-[var(--c-muted)] uppercase tracking-[0.15em] px-5 mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
            Main
          </p>
          <NavItem to="/" icon={LayoutDashboard} label="Dashboard" />
          <NavItem to="/clients" icon={Users} label="Clients" />
          <NavItem to="/clients/new" icon={UserPlus} label="Add Client" />
          <NavItem to="/templates" icon={BookOpen} label="Templates" />

          {isAdmin && (
            <>
              <div className="my-3 border-t border-[var(--c-border)]" />
              <p className="text-[9px] font-semibold text-[var(--c-muted)] uppercase tracking-[0.15em] px-5 mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
                Admin
              </p>
              <NavItem to="/admin" icon={Shield} label="Admin Panel" />
            </>
          )}
        </nav>

        {/* User footer */}
        <div className="border-t border-[var(--c-border)]">
          <div className="flex items-center gap-3 px-4 py-3.5">
            <div className="w-8 h-8 bg-[#4f46e5] flex items-center justify-center text-white text-sm font-semibold shrink-0">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-[var(--c-primary)] truncate" style={{ fontFamily: 'Manrope, sans-serif' }}>{user?.name}</p>
              <p className="text-[11px] text-[var(--c-tertiary)] truncate" style={{ fontFamily: 'Manrope, sans-serif' }}>
                {isAdmin ? 'Admin' : 'Member'}
              </p>
            </div>
            <button
              onClick={() => { logout(); navigate('/login'); }}
              className="p-1.5 hover:bg-[var(--c-hover-strong)] transition-colors"
              data-testid="logout-btn"
            >
              <LogOut size={14} className="text-[var(--c-muted)]" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto bg-[var(--c-bg)]">
        <header
          className="sticky top-0 z-10 backdrop-blur-lg border-b border-[var(--c-border)] px-8 py-2.5 flex items-center justify-end gap-1"
          style={{ background: 'var(--c-surface-top)' }}
        >
          <button
            onClick={toggle}
            className="p-2 hover:bg-[var(--c-hover-strong)] transition-colors rounded-sm"
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark'
              ? <Sun size={16} strokeWidth={1.5} className="text-[var(--c-secondary)]" />
              : <Moon size={16} strokeWidth={1.5} className="text-[var(--c-secondary)]" />
            }
          </button>
          <NotificationsDropdown />
        </header>
        <div className="p-8 max-w-7xl">
          {children}
        </div>
      </main>
    </div>
  );
}
