import { useState, useEffect, useCallback } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, UserPlus, Bell, LogOut, FileText, Shield, ChevronDown } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import api from '@/lib/api';

function NavItem({ to, icon: Icon, label, badge }) {
  return (
    <NavLink
      to={to}
      end
      className={({ isActive }) =>
        `nav-link flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
          isActive ? 'active bg-indigo-50 text-indigo-700' : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100/80'
        }`
      }
      data-testid={`nav-${label.toLowerCase().replace(/\s/g, '-')}`}
    >
      <Icon size={17} strokeWidth={1.8} />
      <span className="flex-1">{label}</span>
      {badge && <span className="bg-indigo-100 text-indigo-700 text-[10px] font-bold rounded-full px-1.5 py-0.5 min-w-[18px] text-center">{badge}</span>}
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
        <button data-testid="notifications-bell" className="relative p-2 rounded-lg hover:bg-zinc-100 transition-colors">
          <Bell size={18} strokeWidth={1.8} className="text-zinc-500" />
          {unread > 0 && (
            <span className="absolute top-1 right-1 min-w-[16px] h-4 bg-rose-500 rounded-full text-white text-[10px] font-bold flex items-center justify-center px-1 animate-pulse">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <div className="flex items-center justify-between p-3 border-b border-zinc-100">
          <span className="text-sm font-semibold text-zinc-900">Notifications</span>
          {unread > 0 && (
            <button onClick={markAllRead} className="text-xs text-indigo-600 hover:text-indigo-700 font-medium" data-testid="mark-all-read-btn">
              Mark all read
            </button>
          )}
        </div>
        <ScrollArea className="max-h-72">
          {notifications.length === 0 ? (
            <div className="p-8 text-center text-sm text-zinc-400">No notifications</div>
          ) : (
            notifications.slice(0, 15).map((n) => (
              <button
                key={n.id}
                onClick={() => !n.is_read && markRead(n.id)}
                className={`w-full text-left p-3 border-b border-zinc-50 hover:bg-zinc-50 transition-colors ${!n.is_read ? 'bg-indigo-50/40' : ''}`}
                data-testid={`notification-${n.id}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-zinc-900 leading-tight">{n.title}</p>
                    <p className="text-xs text-zinc-500 mt-0.5 line-clamp-2">{n.message}</p>
                  </div>
                  <span className="text-[10px] text-zinc-400 shrink-0">{timeAgo(n.created_at)}</span>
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
  const isAdmin = user?.role === 'admin';

  return (
    <div className="flex h-screen" data-testid="app-layout">
      <aside className="w-[260px] bg-white border-r border-zinc-200/70 flex flex-col shrink-0">
        <div className="px-5 py-5 border-b border-zinc-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-indigo-700 flex items-center justify-center shadow-sm shadow-indigo-200">
              <FileText size={17} className="text-white" />
            </div>
            <span className="text-lg font-bold tracking-tight text-zinc-900" style={{ fontFamily: 'Outfit, sans-serif' }}>
              ClientFlow
            </span>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          <p className="text-[10px] font-semibold text-zinc-400 uppercase tracking-[0.1em] px-3 mb-2">Main</p>
          <NavItem to="/" icon={LayoutDashboard} label="Dashboard" />
          <NavItem to="/clients" icon={Users} label="Clients" />
          <NavItem to="/clients/new" icon={UserPlus} label="Add Client" />

          {isAdmin && (
            <>
              <Separator className="my-3" />
              <p className="text-[10px] font-semibold text-zinc-400 uppercase tracking-[0.1em] px-3 mb-2">Admin</p>
              <NavItem to="/admin" icon={Shield} label="Admin Panel" />
            </>
          )}
        </nav>

        <div className="p-3 border-t border-zinc-100">
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-zinc-50 transition-colors">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-indigo-600 flex items-center justify-center text-white text-sm font-semibold shadow-sm">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-zinc-900 truncate">{user?.name}</p>
              <p className="text-[11px] text-zinc-400 truncate flex items-center gap-1">
                {user?.email}
                {isAdmin && <span className="bg-indigo-100 text-indigo-700 text-[9px] font-bold rounded px-1 py-px">ADMIN</span>}
              </p>
            </div>
            <button
              onClick={() => { logout(); navigate('/login'); }}
              className="p-1.5 rounded-md hover:bg-zinc-200/80 transition-colors"
              data-testid="logout-btn"
            >
              <LogOut size={15} className="text-zinc-400" />
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 overflow-auto bg-zinc-50/60">
        <header className="sticky top-0 z-10 bg-white/90 backdrop-blur-lg border-b border-zinc-100 px-8 py-2.5 flex items-center justify-end gap-2">
          <NotificationsDropdown />
        </header>
        <div className="p-6 md:p-8 max-w-7xl">
          {children}
        </div>
      </main>
    </div>
  );
}
