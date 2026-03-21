import { useState, useEffect, useCallback } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, UserPlus, Bell, LogOut, ChevronRight, FileText } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import api from '@/lib/api';

function NavItem({ to, icon: Icon, label }) {
  return (
    <NavLink
      to={to}
      end
      className={({ isActive }) =>
        `nav-link flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
          isActive ? 'active' : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
        }`
      }
      data-testid={`nav-${label.toLowerCase().replace(/\s/g, '-')}`}
    >
      <Icon size={18} strokeWidth={1.5} />
      {label}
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
    const interval = setInterval(fetchNotifications, 30000);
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
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button data-testid="notifications-bell" className="relative p-2 rounded-md hover:bg-zinc-100 transition-colors">
          <Bell size={18} strokeWidth={1.5} className="text-zinc-500" />
          {unread > 0 && (
            <span className="absolute top-1 right-1 min-w-[16px] h-4 bg-rose-500 rounded-full text-white text-[10px] font-semibold flex items-center justify-center px-1">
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
        <ScrollArea className="max-h-80">
          {notifications.length === 0 ? (
            <div className="p-6 text-center text-sm text-zinc-400">No notifications</div>
          ) : (
            notifications.slice(0, 20).map((n) => (
              <button
                key={n.id}
                onClick={() => !n.is_read && markRead(n.id)}
                className={`w-full text-left p-3 border-b border-zinc-50 hover:bg-zinc-50 transition-colors ${!n.is_read ? 'bg-indigo-50/30' : ''}`}
                data-testid={`notification-${n.id}`}
              >
                <p className="text-sm font-medium text-zinc-900 leading-tight">{n.title}</p>
                <p className="text-xs text-zinc-500 mt-0.5">{n.message}</p>
                <p className="text-[10px] text-zinc-400 mt-1">{timeAgo(n.created_at)}</p>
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

  return (
    <div className="flex h-screen" data-testid="app-layout">
      <aside className="w-64 bg-white/80 backdrop-blur-xl border-r border-zinc-200 flex flex-col shrink-0">
        <div className="px-6 py-5 border-b border-zinc-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
              <FileText size={16} className="text-white" />
            </div>
            <span className="text-lg font-semibold tracking-tight text-zinc-900" style={{ fontFamily: 'Outfit, sans-serif' }}>
              ClientFlow
            </span>
          </div>
        </div>
        <nav className="flex-1 p-3 space-y-0.5">
          <NavItem to="/" icon={LayoutDashboard} label="Dashboard" />
          <NavItem to="/clients" icon={Users} label="Clients" />
          <NavItem to="/clients/new" icon={UserPlus} label="Add Client" />
        </nav>
        <div className="p-3 border-t border-zinc-100">
          <div className="flex items-center gap-3 px-3 py-2">
            <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xs font-semibold">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-zinc-900 truncate">{user?.name}</p>
              <p className="text-xs text-zinc-500 truncate">{user?.email}</p>
            </div>
            <button
              onClick={() => { logout(); navigate('/login'); }}
              className="p-1.5 rounded-md hover:bg-zinc-100 transition-colors"
              data-testid="logout-btn"
            >
              <LogOut size={16} className="text-zinc-400" />
            </button>
          </div>
        </div>
      </aside>
      <main className="flex-1 overflow-auto bg-zinc-50/50">
        <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-md border-b border-zinc-100 px-8 py-3 flex items-center justify-end gap-2">
          <NotificationsDropdown />
        </header>
        <div className="p-6 md:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
