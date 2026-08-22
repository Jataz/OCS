import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  FolderTree,
  Gauge,
  CalendarClock,
  Globe2,
  ShieldCheck,
  Users2,
  MonitorSmartphone,
  Tag,
  WalletCards,
  RadioTower,
  UserCog,
  ScrollText,
  History,
  ReceiptText,
  Database,
  Wifi,
  PhoneCall,
  Globe,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Radio,
  Network,
  MonitorCog,
  BarChart3,
  Shield,
  Settings,
  AlertTriangle,
  Scale,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/utils/cn';

type CollapseKey = 'catalog' | 'tariff' | 'subscribers' | 'logs' | 'ipdr' | 'operations';

interface LeafItem {
  kind: 'leaf';
  label: string;
  to: string;
  icon: LucideIcon;
  end?: boolean;
}

interface CollapseItem {
  kind: 'collapse';
  key: CollapseKey;
  label: string;
  icon: LucideIcon;
  children: MenuNode[];
}

type MenuNode = LeafItem | CollapseItem;

const iconClasses = 'h-4 w-4 shrink-0';

function activeForPath(to: string, pathname: string, end?: boolean) {
  if (end) return pathname === to || pathname === to.replace(/\/$/, '');
  return pathname === to || pathname.startsWith(to.replace(/\/$/, '') + '/');
}

function someChildActive(nodes: MenuNode[], pathname: string): boolean {
  return nodes.some((n) => {
    if (n.kind === 'leaf') return activeForPath(n.to, pathname, n.end);
    return someChildActive(n.children, pathname);
  });
}

const legacyMenu: MenuNode[] = [
  { kind: 'leaf', label: 'Dashboard', to: '/', icon: LayoutDashboard, end: true },
  {
    kind: 'collapse',
    key: 'catalog',
    label: 'Catalog',
    icon: Package,
    children: [
      { kind: 'leaf', label: 'Offerings', to: '/catalog/offerings', icon: Tag },
      {
        kind: 'collapse',
        key: 'tariff',
        label: 'Tariff',
        icon: FolderTree,
        children: [
          { kind: 'leaf', label: 'Rate', to: '/catalog/tariff/rate', icon: Gauge },
          { kind: 'leaf', label: 'Period', to: '/catalog/tariff/period', icon: CalendarClock },
          { kind: 'leaf', label: 'Roaming', to: '/catalog/tariff/roaming', icon: Globe2 },
        ],
      },
      { kind: 'leaf', label: 'Policy', to: '/catalog/policy', icon: ShieldCheck },
    ],
  },
  {
    kind: 'collapse',
    key: 'subscribers',
    label: 'Subscribers',
    icon: Users2,
    children: [
      { kind: 'leaf', label: 'Services', to: '/subscribers/services', icon: MonitorSmartphone },
      { kind: 'leaf', label: 'Products', to: '/subscribers/products', icon: Package },
      { kind: 'leaf', label: 'Balance Buckets', to: '/subscribers/balance-buckets', icon: WalletCards },
    ],
  },
  { kind: 'leaf', label: 'Clients', to: '/clients', icon: RadioTower },
  { kind: 'leaf', label: 'Users', to: '/users', icon: UserCog },
  {
    kind: 'collapse',
    key: 'logs',
    label: 'Logs',
    icon: ScrollText,
    children: [
      { kind: 'leaf', label: 'Access', to: '/logs/access', icon: History },
      { kind: 'leaf', label: 'Accounting', to: '/logs/accounting', icon: ReceiptText },
      { kind: 'leaf', label: 'Balance', to: '/logs/balance', icon: WalletCards },
      {
        kind: 'collapse',
        key: 'ipdr',
        label: 'IPDR',
        icon: Database,
        children: [
          { kind: 'leaf', label: 'WLAN', to: '/logs/ipdr/wlan', icon: Wifi },
          { kind: 'leaf', label: 'VoIP', to: '/logs/ipdr/voip', icon: PhoneCall },
        ],
      },
      { kind: 'leaf', label: 'HTTP', to: '/logs/http', icon: Globe },
    ],
  },
];

const operationsMenu: MenuNode[] = [
  {
    kind: 'collapse',
    key: 'operations',
    label: 'Operations',
    icon: Radio,
    children: [
      { kind: 'leaf', label: 'Sessions', to: '/sessions', icon: RadioTower },
      { kind: 'leaf', label: 'Transactions', to: '/transactions', icon: ReceiptText },
      { kind: 'leaf', label: 'CDRs (Rated)', to: '/cdrs', icon: Database },
      { kind: 'leaf', label: 'Balances', to: '/balances', icon: WalletCards },
      { kind: 'leaf', label: 'Rating', to: '/rating', icon: Scale },
      { kind: 'leaf', label: 'Failed Requests', to: '/failed-requests', icon: AlertTriangle },
      { kind: 'leaf', label: 'Diameter Monitor', to: '/diameter-monitor', icon: Network },
      { kind: 'leaf', label: 'OCS Monitoring', to: '/ocs-monitoring', icon: MonitorCog },
      { kind: 'leaf', label: 'Reports', to: '/reports', icon: BarChart3 },
      { kind: 'leaf', label: 'Roles & Permissions', to: '/roles', icon: Shield },
      { kind: 'leaf', label: 'Settings', to: '/settings', icon: Settings },
    ],
  },
];

function LeafLink({
  item,
  collapsed,
  indent,
  activeOverride,
}: {
  item: LeafItem;
  collapsed: boolean;
  indent: 0 | 1 | 2;
  activeOverride?: boolean;
}) {
  const location = useLocation();
  const active = activeOverride ?? activeForPath(item.to, location.pathname, item.end);
  const Icon = item.icon;
  const pl = indent === 0 ? 'pl-3' : indent === 1 ? 'pl-9' : 'pl-16';

  return (
    <NavLink
      key={item.to}
      to={item.to}
      title={collapsed ? item.label : undefined}
      className={cn(
        'menu-item group relative',
        active && 'menu-item-active',
        collapsed && 'justify-center px-0',
        !collapsed && pl,
      )}
    >
      <Icon className={cn(iconClasses, active && 'text-accent-blue')} />
      {!collapsed && <span className="truncate">{item.label}</span>}
      {collapsed && (
        <span className="absolute left-full ml-2 px-2 py-1 rounded bg-surface-800 text-xs text-slate-100 whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 border border-surface-700">
          {item.label}
        </span>
      )}
    </NavLink>
  );
}

function CollapseGroup({
  node,
  collapsed,
  indent,
  openMap,
  toggle,
}: {
  node: CollapseItem;
  collapsed: boolean;
  indent: 0 | 1 | 2;
  openMap: Record<CollapseKey, boolean>;
  toggle: (k: CollapseKey) => void;
}) {
  const location = useLocation();
  const open = openMap[node.key];
  const hasActive = someChildActive(node.children, location.pathname);
  const Icon = node.icon;
  const pl = indent === 0 ? 'pl-3' : indent === 1 ? 'pl-9' : 'pl-16';

  return (
    <div key={node.key}>
      <button
        type="button"
        onClick={() => !collapsed && toggle(node.key)}
        className={cn(
          'menu-item group relative w-full text-left',
          hasActive && !collapsed && 'text-slate-100',
          collapsed && 'justify-center px-0',
          !collapsed && pl,
        )}
        title={collapsed ? node.label : undefined}
      >
        <Icon className={cn(iconClasses, hasActive && !collapsed && 'text-accent-blue')} />
        {!collapsed && (
          <>
            <span className="truncate flex-1">{node.label}</span>
            <ChevronDown
              className={cn(
                'h-3.5 w-3.5 text-slate-500 transition-transform',
                open && 'rotate-180 text-slate-300',
              )}
            />
          </>
        )}
        {collapsed && (
          <span className="absolute left-full ml-2 px-2 py-1 rounded bg-surface-800 text-xs text-slate-100 whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 border border-surface-700">
            {node.label}
          </span>
        )}
      </button>
      {!collapsed && open && (
        <div className="mt-0.5 space-y-0.5">
          {node.children.map((child) =>
            child.kind === 'leaf' ? (
              <LeafLink
                key={child.to}
                item={child}
                collapsed={collapsed}
                indent={(indent + 1) as 0 | 1 | 2}
              />
            ) : (
              <CollapseGroup
                key={child.key}
                node={child}
                collapsed={collapsed}
                indent={(indent + 1) as 0 | 1 | 2}
                openMap={openMap}
                toggle={toggle}
              />
            ),
          )}
        </div>
      )}
      {collapsed && open && (
        <div className="absolute left-full top-0 ml-2 py-1 rounded-lg bg-surface-900 border border-surface-700 shadow-xl z-50 w-56 animate-fade-in">
          <div className="px-3 py-2 border-b border-surface-800 text-[11px] uppercase tracking-wide text-slate-500 font-semibold">
            {node.label}
          </div>
          <div className="p-1 space-y-0.5">
            {node.children.map((child) =>
              child.kind === 'leaf' ? (
                <LeafLink
                  key={child.to}
                  item={child}
                  collapsed={false}
                  indent={0}
                />
              ) : (
                <CollapseGroup
                  key={child.key}
                  node={child}
                  collapsed={false}
                  indent={0}
                  openMap={openMap}
                  toggle={toggle}
                />
              ),
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();

  const [openMap, setOpenMap] = useState<Record<CollapseKey, boolean>>(() => ({
    catalog: someChildActive(legacyMenu[1]!.kind === 'collapse' ? legacyMenu[1].children : [], location.pathname),
    tariff: someChildActive(
      legacyMenu[1]!.kind === 'collapse'
        ? (legacyMenu[1].children[1] as CollapseItem | undefined)?.children ?? []
        : [],
      location.pathname,
    ),
    subscribers: someChildActive(legacyMenu[2]!.kind === 'collapse' ? legacyMenu[2].children : [], location.pathname),
    logs: someChildActive(legacyMenu[5]!.kind === 'collapse' ? legacyMenu[5].children : [], location.pathname),
    ipdr: someChildActive(
      legacyMenu[5]!.kind === 'collapse'
        ? (legacyMenu[5].children[3] as CollapseItem | undefined)?.children ?? []
        : [],
      location.pathname,
    ),
    operations: false,
  }));

  const toggle = (k: CollapseKey) =>
    setOpenMap((prev) => ({ ...prev, [k]: !prev[k] }));

  return (
    <aside
      className={cn(
        'flex flex-col border-r border-surface-800 bg-surface-950/80 backdrop-blur-sm h-screen sticky top-0 transition-all duration-200 shrink-0',
        collapsed ? 'w-[72px]' : 'w-64',
      )}
    >
      <div className="flex items-center gap-2.5 h-16 px-4 border-b border-surface-800 shrink-0">
        <div className="h-9 w-9 shrink-0 rounded-lg bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white font-bold shadow-glow">
          S
        </div>
        {!collapsed && (
          <div className="flex-1 min-w-0">
            <div className="text-[15px] font-bold text-slate-100 leading-tight">SigScale OCS</div>
            <div className="text-[10px] text-slate-500 uppercase tracking-wider">
              Charging Portal
            </div>
          </div>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto py-2 px-2 space-y-0.5">
        {legacyMenu.map((node) =>
          node.kind === 'leaf' ? (
            <LeafLink key={node.to} item={node} collapsed={collapsed} indent={0} />
          ) : (
            <CollapseGroup
              key={node.key}
              node={node}
              collapsed={collapsed}
              indent={0}
              openMap={openMap}
              toggle={toggle}
            />
          ),
        )}

        {!collapsed && <div className="nav-section-label mt-3">Extras</div>}
        {operationsMenu.map((node) =>
          node.kind === 'leaf' ? (
            <LeafLink key={node.to} item={node} collapsed={collapsed} indent={0} />
          ) : (
            <CollapseGroup
              key={node.key}
              node={node}
              collapsed={collapsed}
              indent={0}
              openMap={openMap}
              toggle={toggle}
            />
          ),
        )}
      </nav>

      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        className="m-2 p-2 rounded-lg text-slate-400 hover:bg-surface-800 hover:text-white transition-colors flex items-center justify-center"
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
      </button>
    </aside>
  );
}
