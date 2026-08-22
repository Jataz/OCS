import { Search, Bell, Moon, RefreshCw, ChevronDown, LogOut, UserCircle2, Settings } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { cn, initials } from '@/utils/cn';
import { useAuth } from '@/context/AuthContext';
import { Modal } from '@/components/ui/Modal';

const titles: Record<string, { title: string; description: string }> = {
  '/': { title: 'Dashboard', description: 'Overview of your SigScale OCS charging platform' },
  '/catalog/offerings': { title: 'Product Offerings', description: 'TMF620 product catalog offerings' },
  '/catalog/tariff/rate': { title: 'Tariff Tables - Rate', description: 'Tariff rate tables defining charge rates per unit' },
  '/catalog/tariff/period': { title: 'Tariff Tables - Period', description: 'Time period tables for peak / off-peak rating windows' },
  '/catalog/tariff/roaming': { title: 'Tariff Tables - Roaming', description: 'Roaming zone and partner tariff look-up tables' },
  '/catalog/policy': { title: 'Policy Tables', description: 'Charging policy and rule configuration' },
  '/subscribers/services': { title: 'Subscriber Services', description: 'Subscriber services inventory (TMF637 Product Inventory)' },
  '/subscribers/products': { title: 'Subscriber Products', description: 'Product inventory per subscriber' },
  '/subscribers/balance-buckets': { title: 'Balance Buckets', description: 'Subscriber balance buckets (TMF654 Balance Management)' },
  '/clients': { title: 'Clients', description: 'RADIUS / Diameter client configuration' },
  '/users': { title: 'Users', description: 'Portal user management (Individuals)' },
  '/logs/access': { title: 'Access Logs', description: 'Authentication & authorization events' },
  '/logs/accounting': { title: 'Accounting Logs', description: 'Billing & usage accounting records' },
  '/logs/balance': { title: 'Balance Logs', description: 'Balance management operation events' },
  '/logs/ipdr/wlan': { title: 'IPDR Logs - WLAN', description: 'Internet Protocol Detail Records for WLAN sessions' },
  '/logs/ipdr/voip': { title: 'IPDR Logs - VoIP', description: 'Internet Protocol Detail Records for VoIP calls' },
  '/logs/http': { title: 'HTTP Logs', description: 'REST API request/response access logs' },
  '/sessions': { title: 'Sessions', description: 'Active Diameter and RADIUS sessions' },
  '/transactions': { title: 'Transactions', description: 'Charging transaction records' },
  '/cdrs': { title: 'Rated CDRs', description: 'Charging data records from rated usage events' },
  '/balances': { title: 'Balances', description: 'Balance buckets and top-up history' },
  '/rating': { title: 'Rating', description: 'Rating configuration and performance' },
  '/failed-requests': { title: 'Failed Requests', description: 'Failed charging and auth requests' },
  '/diameter-monitor': { title: 'Diameter Monitor', description: 'Realtime Diameter protocol status' },
  '/ocs-monitoring': { title: 'OCS Monitoring', description: 'System and application health' },
  '/reports': { title: 'Reports', description: 'Statistical reports and exports' },
  '/roles': { title: 'Roles & Permissions', description: 'User roles and access control' },
  '/settings': { title: 'System Settings', description: 'Application configuration' },
};

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [theme, setTheme] = useState<'dark'>('dark');
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const t = titles[location.pathname] ?? {
    title: location.pathname.split('/').slice(-1)[0] || 'OCS',
    description: '',
  };

  const username = user?.id ?? 'Guest';
  const avatarInitials = initials(username);

  return (
    <>
      <header className="sticky top-0 z-30 h-16 bg-surface-950/70 backdrop-blur border-b border-surface-800 px-6 flex items-center gap-4">
        <div className="flex-1 min-w-0">
          <h1 className="text-lg font-semibold text-slate-100 leading-tight truncate">
            {t.title}
          </h1>
          {t.description && (
            <p className="text-xs text-slate-400 truncate">{t.description}</p>
          )}
        </div>

        <div className="hidden md:flex items-center relative w-96 max-w-[40%]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
          <input
            type="search"
            placeholder="Search subscribers, IMSI, MSISDN..."
            className="input pl-9 py-1.5"
          />
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            className="btn-icon relative"
            aria-label="Notifications"
            title="Notifications"
          >
            <Bell className="h-4 w-4" />
            <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-red-500 ring-2 ring-surface-950" />
          </button>
          <button
            type="button"
            className="btn-icon"
            onClick={() => window.location.reload()}
            aria-label="Refresh"
            title="Refresh"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
          <button
            type="button"
            className="btn-icon"
            aria-label="Toggle theme"
            title="Dark mode"
            onClick={() => setTheme(theme === 'dark' ? 'dark' : 'dark')}
          >
            <Moon className="h-4 w-4" />
          </button>
          <button
            type="button"
            className="btn-icon"
            aria-label="Help"
            onClick={() => setHelpOpen(true)}
            title="Help"
          >
            <Settings className="h-4 w-4" />
          </button>

          <div className="relative ml-1">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-lg hover:bg-surface-800 transition-colors"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
            >
              <div className="h-8 w-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white text-xs font-semibold flex items-center justify-center">
                {avatarInitials}
              </div>
              <div className="hidden sm:block text-left leading-tight">
                <div className="text-xs font-semibold text-slate-100 truncate max-w-[120px]">
                  {username}
                </div>
                <div className="text-[10px] text-slate-400 uppercase tracking-wide">
                  {user?.rating ? 'Administrator' : 'Operator'}
                </div>
              </div>
              <ChevronDown className={cn('h-3.5 w-3.5 text-slate-400 transition-transform', menuOpen && 'rotate-180')} />
            </button>

            {menuOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setMenuOpen(false)}
                />
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 card z-40 p-1 shadow-card-hover animate-fade-in"
                >
                  <UserMenuItem
                    icon={<UserCircle2 className="h-4 w-4" />}
                    label="My Profile"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate('/settings');
                    }}
                  />
                  <UserMenuItem
                    icon={<Settings className="h-4 w-4" />}
                    label="Settings"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate('/settings');
                    }}
                  />
                  <div className="divider my-1" />
                  <UserMenuItem
                    icon={<LogOut className="h-4 w-4 text-red-400" />}
                    label="Sign out"
                    danger
                    onClick={() => {
                      setMenuOpen(false);
                      logout();
                    }}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      <Modal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="SigScale OCS Portal Help"
        description="Version 1.0.0"
        size="md"
      >
        <div className="space-y-4 text-sm text-slate-300">
          <div>
            <h4 className="font-semibold text-slate-100 mb-1">Quick Tips</h4>
            <ul className="list-disc list-inside space-y-1 text-slate-400">
              <li>Use the sidebar to navigate between modules.</li>
              <li>Open <b>Catalog</b> to manage <b>Offerings</b>, <b>Tariff</b> tables (Rate / Period / Roaming) and <b>Policy</b> rules.</li>
              <li>Open <b>Subscribers</b> for <b>Services</b>, <b>Products</b> inventory and subscriber <b>Balance Buckets</b>.</li>
              <li>Configure <b>Clients</b> (RADIUS / Diameter) and portal <b>Users</b>.</li>
              <li>Open <b>Logs</b> for Access, Accounting, Balance, IPDR (WLAN/VoIP) and HTTP audit trails.</li>
              <li>Expand the <b>Extras / Operations</b> section for monitoring dashboards: Sessions, Transactions, CDRs, Rating, Diameter Monitor, OCS Monitoring and Reports.</li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-slate-100 mb-1">Support</h4>
            <p className="text-slate-400">
              See the SigScale documentation at <a className="text-accent-blue hover:underline" href="https://docs.sigscale.org" target="_blank" rel="noreferrer">docs.sigscale.org</a>.
            </p>
          </div>
        </div>
      </Modal>
    </>
  );
}

function UserMenuItem({
  icon,
  label,
  onClick,
  danger,
}: {
  icon: ReactNode;
  label: string;
  onClick?: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={cn(
        'w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors',
        danger ? 'text-red-400 hover:bg-red-500/10' : 'text-slate-200 hover:bg-surface-800',
      )}
    >
      {icon}
      {label}
    </button>
  );
}
