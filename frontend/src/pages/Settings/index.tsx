import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Settings,
  User,
  Server,
  Globe,
  Moon,
  Save,
  Sun,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Cpu,
  Monitor,
  Clock,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { useAuth } from '@/context/AuthContext';
import { logsApi } from '@/api/logs';
import type { HealthCheck } from '@/types';
import { cn } from '@/utils/cn';

const metaEnv = (import.meta as unknown as { env: Record<string, string> }).env || {};

type Theme = 'light' | 'dark';

const LOCALES = [
  { value: 'en-US', label: 'English (United States)' },
  { value: 'en-GB', label: 'English (United Kingdom)' },
  { value: 'es-ES', label: 'Español (España)' },
  { value: 'fr-FR', label: 'Français (France)' },
  { value: 'de-DE', label: 'Deutsch (Deutschland)' },
  { value: 'pt-BR', label: 'Português (Brasil)' },
  { value: 'zh-CN', label: '简体中文' },
  { value: 'ja-JP', label: '日本語' },
];

const TIMEZONES = [
  { value: 'UTC', label: 'UTC (Coordinated Universal Time)' },
  { value: 'America/New_York', label: 'Eastern Time (ET)' },
  { value: 'America/Chicago', label: 'Central Time (CT)' },
  { value: 'America/Denver', label: 'Mountain Time (MT)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
  { value: 'America/Sao_Paulo', label: 'São Paulo (BRT)' },
  { value: 'Europe/London', label: 'London (GMT/BST)' },
  { value: 'Europe/Paris', label: 'Paris (CET)' },
  { value: 'Europe/Berlin', label: 'Berlin (CET)' },
  { value: 'Europe/Moscow', label: 'Moscow (MSK)' },
  { value: 'Africa/Johannesburg', label: 'Johannesburg (SAST)' },
  { value: 'Africa/Harare', label: 'Harare (CAT)' },
  { value: 'Asia/Dubai', label: 'Dubai (GST)' },
  { value: 'Asia/Kolkata', label: 'India (IST)' },
  { value: 'Asia/Singapore', label: 'Singapore (SGT)' },
  { value: 'Asia/Shanghai', label: 'Shanghai (CST)' },
  { value: 'Asia/Tokyo', label: 'Tokyo (JST)' },
  { value: 'Australia/Sydney', label: 'Sydney (AEST)' },
];

interface ProfileForm {
  displayName: string;
  email: string;
  locale: string;
  timezone: string;
  theme: Theme;
}

const STORAGE_KEY = 'ocs-user-profile';

function loadStoredProfile(): ProfileForm | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as ProfileForm;
  } catch {
    // ignore
  }
  return null;
}

function saveStoredProfile(p: ProfileForm) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    // ignore
  }
}

function detectBrowser(): string {
  const ua = navigator.userAgent;
  if (/Edg\//.test(ua)) return 'Microsoft Edge';
  if (/OPR\//.test(ua) || /Opera/.test(ua)) return 'Opera';
  if (/Chrome\//.test(ua)) return 'Google Chrome';
  if (/Safari\//.test(ua) && /Version\//.test(ua)) return 'Apple Safari';
  if (/Firefox\//.test(ua)) return 'Mozilla Firefox';
  return 'Unknown browser';
}

function detectPlatform(): string {
  const p = navigator.platform;
  if (/Win/i.test(p)) return 'Windows';
  if (/Mac/i.test(p)) return 'macOS';
  if (/Linux/i.test(p)) return 'Linux';
  if (/Android/i.test(p)) return 'Android';
  if (/iPhone|iPad|iPod/i.test(p)) return 'iOS';
  return p || 'Unknown';
}

export default function SettingsPage() {
  const { user } = useAuth();
  const stored = loadStoredProfile();

  const [form, setForm] = useState<ProfileForm>(() => ({
    displayName: stored?.displayName ?? user?.name ?? '',
    email: stored?.email ?? user?.id ?? '',
    locale: stored?.locale ?? (user?.locale || 'en-US'),
    timezone: stored?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
    theme: stored?.theme ?? 'dark',
  }));
  const [saving, setSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const original = useMemo(() => ({ ...form }), []);

  useEffect(() => {
    setHasChanges(
      original.displayName !== form.displayName ||
        original.email !== form.email ||
        original.locale !== form.locale ||
        original.timezone !== form.timezone ||
        original.theme !== form.theme,
    );
  }, [form, original]);

  const health = useQuery<HealthCheck>({
    queryKey: ['health-settings'],
    queryFn: () => logsApi.health(),
    staleTime: 30_000,
    retry: 1,
  });

  const apiBaseUrl = metaEnv.VITE_API_BASE_URL || window.location.origin;

  const handleSave = async () => {
    setSaving(true);
    try {
      await new Promise((r) => setTimeout(r, 350));
      saveStoredProfile(form);
      toast.success('Profile preferences saved', {
        description: 'Your local settings have been updated.',
      });
      setHasChanges(false);
    } finally {
      setSaving(false);
    }
  };

  const healthStatus = health.data?.status;
  const healthBadgeTone =
    healthStatus === 'pass' ? 'success' : healthStatus === 'warn' ? 'warning' : healthStatus === 'fail' ? 'danger' : 'default';
  const healthLabel =
    healthStatus === 'pass' ? 'Healthy' : healthStatus === 'warn' ? 'Degraded' : healthStatus === 'fail' ? 'Unhealthy' : 'Unknown';
  const healthIcon =
    healthStatus === 'pass' ? (
      <CheckCircle2 className="h-4 w-4" />
    ) : healthStatus === 'warn' ? (
      <AlertTriangle className="h-4 w-4" />
    ) : healthStatus === 'fail' ? (
      <XCircle className="h-4 w-4" />
    ) : (
      <AlertTriangle className="h-4 w-4" />
    );

  const browserInfo = useMemo(
    () => ({
      name: detectBrowser(),
      version: (navigator.userAgent.match(/(?:Firefox|Chrome|Edg|Safari|OPR)\/(\d+[.\d]*)/)?.[1]) || 'unknown',
      platform: detectPlatform(),
      language: navigator.language,
      cores: (navigator as unknown as { hardwareConcurrency?: number }).hardwareConcurrency,
      screen: `${window.screen.width} \u00d7 ${window.screen.height}`,
    }),
    [],
  );

  const nodeInfo = useMemo(() => {
    const checks = health.data?.checks ?? {};
    const uptimeCheck = checks.uptime?.[0];
    const appChecks = checks.application ?? [];
    const diameter = (checks['diameter-base:counters'] ?? [])[0];
    const radiusConnected = appChecks.find((a) => a.componentId === 'radius');
    const diameterConnected = appChecks.find((a) => a.componentId === 'diameter');
    return {
      serviceId: health.data?.serviceId ?? 'sigscale-ocs',
      description: health.data?.description ?? 'SigScale OCS - Online Charging System',
      uptime: uptimeCheck ? Number(uptimeCheck.observedValue) : null,
      diameterCounters: diameter?.observedValue ?? null,
      radiusStatus: radiusConnected?.status ?? 'unknown',
      diameterStatus: diameterConnected?.status ?? 'unknown',
      nodeName: appChecks.find((a) => a.componentId === 'ocs')?.componentId ?? 'ocs-0',
    };
  }, [health.data]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
            <Settings className="h-5 w-5 text-accent-blue" />
            Settings
          </h2>
          <p className="text-sm text-slate-400">
            User preferences and system information
          </p>
        </div>
      </div>

      <div
        className={cn(
          'rounded-xl border p-4 flex items-start gap-3',
          'bg-blue-500/5 border-blue-500/20 text-blue-200',
        )}
      >
        <div className="shrink-0 mt-0.5">
          <Info className="h-5 w-5 text-blue-400" />
        </div>
        <div className="text-sm leading-relaxed">
          <div className="font-semibold text-blue-200 mb-0.5">
            Server-side configuration notice
          </div>
          <div className="text-blue-300/80">
            System settings modification is restricted to server-side configuration. This page
            provides a read-only overview and local profile preferences.
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <div className="lg:col-span-3 space-y-5">
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="h-9 w-9 rounded-lg bg-blue-500/15 text-blue-400 flex items-center justify-center">
                  <User className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-100 text-sm">
                    Profile
                  </h3>
                  <p className="text-xs text-slate-500">
                    Local profile and display preferences
                  </p>
                </div>
              </div>
              <Badge tone="info" className="text-[10px] uppercase tracking-wider">
                Local only
              </Badge>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="label">Display Name</label>
                  <input
                    type="text"
                    className="input"
                    value={form.displayName}
                    placeholder="e.g. Admin User"
                    onChange={(e) =>
                      setForm((f) => ({ ...f, displayName: e.target.value }))
                    }
                  />
                </div>
                <div>
                  <label className="label">Email</label>
                  <input
                    type="email"
                    className="input"
                    value={form.email}
                    placeholder="user@example.com"
                    onChange={(e) =>
                      setForm((f) => ({ ...f, email: e.target.value }))
                    }
                  />
                </div>
                <div>
                  <label className="label">
                    <Globe className="h-3.5 w-3.5 inline mr-1 -mt-0.5" />
                    Locale
                  </label>
                  <select
                    className="input"
                    value={form.locale}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, locale: e.target.value }))
                    }
                  >
                    {LOCALES.map((l) => (
                      <option key={l.value} value={l.value}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">
                    <Clock className="h-3.5 w-3.5 inline mr-1 -mt-0.5" />
                    Timezone
                  </label>
                  <select
                    className="input"
                    value={form.timezone}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, timezone: e.target.value }))
                    }
                  >
                    {TIMEZONES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="border-t border-surface-700/60 pt-4">
                <label className="label mb-2">
                  <Moon className="h-3.5 w-3.5 inline mr-1 -mt-0.5" />
                  Theme
                </label>
                <div className="grid grid-cols-2 gap-3 max-w-md">
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, theme: 'light' }))}
                    className={cn(
                      'rounded-lg border p-3 flex items-center gap-3 transition-all text-left',
                      form.theme === 'light'
                        ? 'border-accent-blue/50 bg-accent-blue/10 ring-2 ring-accent-blue/30'
                        : 'border-surface-700/60 bg-surface-900/50 hover:border-surface-600',
                    )}
                  >
                    <div
                      className={cn(
                        'h-9 w-9 rounded-lg flex items-center justify-center shrink-0',
                        form.theme === 'light'
                          ? 'bg-amber-100 text-amber-600'
                          : 'bg-surface-800 text-slate-400',
                      )}
                    >
                      <Sun className="h-5 w-5" />
                    </div>
                    <div>
                      <div
                        className={cn(
                          'text-sm font-medium',
                          form.theme === 'light'
                            ? 'text-white'
                            : 'text-slate-300',
                        )}
                      >
                        Light
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Bright theme
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, theme: 'dark' }))}
                    className={cn(
                      'rounded-lg border p-3 flex items-center gap-3 transition-all text-left',
                      form.theme === 'dark'
                        ? 'border-accent-blue/50 bg-accent-blue/10 ring-2 ring-accent-blue/30'
                        : 'border-surface-700/60 bg-surface-900/50 hover:border-surface-600',
                    )}
                  >
                    <div
                      className={cn(
                        'h-9 w-9 rounded-lg flex items-center justify-center shrink-0',
                        form.theme === 'dark'
                          ? 'bg-indigo-500/20 text-indigo-400'
                          : 'bg-surface-800 text-slate-400',
                      )}
                    >
                      <Moon className="h-5 w-5" />
                    </div>
                    <div>
                      <div
                        className={cn(
                          'text-sm font-medium',
                          form.theme === 'dark'
                            ? 'text-white'
                            : 'text-slate-300',
                        )}
                      >
                        Dark
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Navy theme
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                {hasChanges ? (
                  <span className="text-xs text-amber-400 flex items-center gap-1">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    You have unsaved changes
                  </span>
                ) : (
                  <span className="text-xs text-slate-500">
                    Preferences are stored in your browser
                  </span>
                )}
                <button
                  type="button"
                  className="btn-primary"
                  onClick={handleSave}
                  disabled={saving}
                >
                  <Save className={cn('h-4 w-4', saving && 'opacity-60')} />
                  {saving ? 'Saving...' : 'Save changes'}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-5">
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-4">
              <div className="h-9 w-9 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
                <Server className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-100 text-sm">
                  OCS Health Status
                </h3>
                <p className="text-xs text-slate-500">
                  From <code className="font-mono">/health</code> endpoint
                </p>
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400 uppercase tracking-wide">
                  Status
                </span>
                <Badge tone={healthBadgeTone}>
                  {healthIcon}
                  {health.isLoading && !health.data ? 'Checking...' : healthLabel}
                </Badge>
              </div>
              <InfoRow label="Service ID" value={nodeInfo.serviceId} mono />
              <InfoRow label="Description" value={nodeInfo.description} />
              <InfoRow
                label="Uptime"
                value={
                  nodeInfo.uptime !== null
                    ? formatUptimeShort(nodeInfo.uptime)
                    : health.isLoading
                    ? '...'
                    : 'n/a'
                }
                mono
              />
              <div className="divider" />
              <InfoRow
                label="RADIUS"
                value={
                  nodeInfo.radiusStatus === 'up' ? (
                    <Badge tone="success">Online</Badge>
                  ) : nodeInfo.radiusStatus === 'down' ? (
                    <Badge tone="danger">Offline</Badge>
                  ) : (
                    <Badge tone="default">{nodeInfo.radiusStatus}</Badge>
                  )
                }
              />
              <InfoRow
                label="DIAMETER"
                value={
                  nodeInfo.diameterStatus === 'up' ? (
                    <Badge tone="success">Online</Badge>
                  ) : nodeInfo.diameterStatus === 'down' ? (
                    <Badge tone="danger">Offline</Badge>
                  ) : (
                    <Badge tone="default">{nodeInfo.diameterStatus}</Badge>
                  )
                }
              />
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center gap-2 mb-4">
              <div className="h-9 w-9 rounded-lg bg-cyan-500/15 text-cyan-400 flex items-center justify-center">
                <Settings className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-100 text-sm">
                  API Configuration
                </h3>
                <p className="text-xs text-slate-500">
                  Vite environment variables
                </p>
              </div>
            </div>
            <div className="space-y-3">
              <InfoRow
                label="API Base URL"
                value={apiBaseUrl}
                mono
                copy
              />
              <InfoRow
                label="App Title"
                value={metaEnv.VITE_APP_TITLE || 'SigScale OCS Portal'}
              />
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center gap-2 mb-4">
              <div className="h-9 w-9 rounded-lg bg-purple-500/15 text-purple-400 flex items-center justify-center">
                <Cpu className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-100 text-sm">
                  Node / Runtime
                </h3>
                <p className="text-xs text-slate-500">
                  OCS application runtime
                </p>
              </div>
            </div>
            <div className="space-y-3">
              <InfoRow label="Node Name" value={nodeInfo.nodeName} mono />
              <InfoRow
                label="Erlang / OTP"
                value="Erlang/OTP (sigscale)"
              />
              <InfoRow
                label="Diameter Counters"
                value={
                  nodeInfo.diameterCounters !== null
                    ? String(nodeInfo.diameterCounters)
                    : 'n/a'
                }
                mono
              />
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center gap-2 mb-4">
              <div className="h-9 w-9 rounded-lg bg-amber-500/15 text-amber-400 flex items-center justify-center">
                <Monitor className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-100 text-sm">
                  Browser Environment
                </h3>
                <p className="text-xs text-slate-500">
                  Client runtime detected locally
                </p>
              </div>
            </div>
            <div className="space-y-3">
              <InfoRow label="Browser" value={`${browserInfo.name} ${browserInfo.version}`} />
              <InfoRow label="Platform" value={browserInfo.platform} />
              <InfoRow label="Language" value={browserInfo.language} mono />
              <InfoRow
                label="CPU Cores"
                value={browserInfo.cores ? `${browserInfo.cores} logical` : 'n/a'}
              />
              <InfoRow label="Screen" value={browserInfo.screen} mono />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoRow({
  label,
  value,
  mono,
  copy,
}: {
  label: string;
  value: React.ReactNode;
  mono?: boolean;
  copy?: boolean;
}) {
  const handleCopy = () => {
    if (typeof value === 'string') {
      void navigator.clipboard?.writeText(value);
      toast.success('Copied to clipboard');
    }
  };
  return (
    <div className="flex items-start justify-between gap-3 py-1">
      <span className="text-xs text-slate-400 shrink-0 mt-0.5">{label}</span>
      <div
        className={cn(
          'text-xs text-slate-200 text-right max-w-[60%] truncate flex items-center gap-1',
          mono && 'font-mono',
        )}
      >
        <span className="truncate">{value}</span>
        {copy && typeof value === 'string' && (
          <button
            type="button"
            onClick={handleCopy}
            className="text-slate-500 hover:text-slate-300 shrink-0"
            title="Copy"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
              <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}

function formatUptimeShort(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '-';
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const parts: string[] = [];
  if (d) parts.push(`${d}d`);
  if (h || d) parts.push(`${h}h`);
  parts.push(`${m}m`);
  return parts.join(' ');
}

function Info(props: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={props.className}
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </svg>
  );
}
