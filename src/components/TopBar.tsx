import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  Info,
  Menu,
  Moon,
  Palette,
  Search,
  Settings,
  SlidersHorizontal,
  Sun,
  Timer,
} from 'lucide-react';
import type {
  AvatarStyleId,
  NavTab,
  SmartAlert,
  UserProfilePrefs,
} from '../types/study';
import { StudentAvatar } from './Illustrations';

interface TopBarProps {
  activeTab: NavTab;
  profile: UserProfilePrefs;
  alerts: SmartAlert[];
  runningTimerClock?: string | null;
  onOpenMobileNav: () => void;
  onNavigate: (tab: NavTab, subjectId?: string) => void;
  onSearchHistory: (query: string) => void;
  onUpdateProfile: (patch: Partial<UserProfilePrefs>) => void;
}

const VIEW_HEADERS: Record<
  Exclude<NavTab, 'dashboard'>,
  { title: string; subtitle: string }
> = {
  analytics: {
    title: 'Analytics & Insights',
    subtitle: 'Subject distribution, weekly patterns, and confidence trends',
  },
  'add-session': {
    title: 'Add Study Session',
    subtitle: 'Log completed study blocks with confidence and daily capacity checks',
  },
  history: {
    title: 'Study History',
    subtitle: 'Search, filter, edit, and manage all recorded study sessions',
  },
  timer: {
    title: 'Focus Timer',
    subtitle: 'Wall-clock focus blocks with instant session logging',
  },
  todos: {
    title: 'Study To-Do List',
    subtitle: 'Plan study tasks, track completion, and filter by subject',
  },
  exams: {
    title: 'Exam Countdowns',
    subtitle: 'Track upcoming test dates and launch targeted revision',
  },
  settings: {
    title: 'Settings & Personalisation',
    subtitle: 'Weekly goal, subject catalogue, appearance, and JSON backups',
  },
};

const AVATAR_CHOICES: Array<{ id: AvatarStyleId; label: string }> = [
  { id: 'scholar', label: 'Scholar' },
  { id: 'botanist', label: 'Botanist' },
  { id: 'coder', label: 'Coder' },
  { id: 'artist', label: 'Artist' },
];

export function TopBar({
  activeTab,
  profile,
  alerts,
  runningTimerClock = null,
  onOpenMobileNav,
  onNavigate,
  onSearchHistory,
  onUpdateProfile,
}: TopBarProps) {
  const [quickSearch, setQuickSearch] = useState('');
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [draftName, setDraftName] = useState(profile.displayName);

  const alertsRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setDraftName(profile.displayName);
  }, [profile.displayName]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        alertsRef.current &&
        !alertsRef.current.contains(e.target as Node)
      ) {
        setAlertsOpen(false);
      }
      if (
        profileRef.current &&
        !profileRef.current.contains(e.target as Node)
      ) {
        setProfileOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAlertsOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, []);

  const displayName = profile.displayName.trim() || 'Student';
  const actionableAlertCount = alerts.filter((a) => a.type !== 'empty').length;

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSearchHistory(quickSearch);
  };

  const handleSaveName = (e: FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      displayName: draftName.trim().replace(/\s+/g, ' ').slice(0, 36),
    });
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#141A17]">
      <div className="mx-auto flex h-[72px] max-w-[1380px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Left: Mobile Trigger + Greeting / Page Title */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileNav}
            aria-label="Open navigation menu"
            className="lg:hidden inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DCE0D8] dark:border-slate-700 bg-white dark:bg-[#181F1C] text-slate-700 dark:text-slate-200 transition-colors hover:bg-[#F5F6F2] dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
          >
            <Menu className="h-5 w-5" />
          </button>

          {activeTab === 'dashboard' ? (
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Welcome back,
              </p>
              <h1
                data-testid="topbar-display-name"
                className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 truncate"
              >
                {displayName}
              </h1>
            </div>
          ) : (
            <div className="min-w-0">
              <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 truncate">
                {VIEW_HEADERS[activeTab].title}
              </h1>
              <p className="hidden sm:block text-xs text-slate-500 dark:text-slate-400 truncate">
                {VIEW_HEADERS[activeTab].subtitle}
              </p>
            </div>
          )}
        </div>

        {/* Right: Live Timer Pill + Quick Search + Alerts Bell + Student Profile Dropdown */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          {runningTimerClock && activeTab !== 'timer' && (
            <button
              type="button"
              onClick={() => onNavigate('timer')}
              aria-label={`Return to running focus timer (${runningTimerClock} remaining)`}
              data-testid="topbar-running-timer"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#BFE0D0] dark:border-[#2D5E4C] bg-[#ECF5F0] dark:bg-[#2D5E4C]/35 px-3 text-xs font-semibold tabular-nums text-[#1D4033] dark:text-[#8BF5CA] transition-colors hover:bg-[#DCECE4] dark:hover:bg-[#2D5E4C]/50 whitespace-nowrap shrink-0"
            >
              <Timer className="h-3.5 w-3.5" />
              <span>{runningTimerClock}</span>
            </button>
          )}

          <form
            onSubmit={handleSearchSubmit}
            className="hidden md:block relative w-56 lg:w-64"
            role="search"
          >
            <label htmlFor="topbar-search" className="sr-only">
              Search sessions or subjects
            </label>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="topbar-search"
              type="search"
              value={quickSearch}
              onChange={(e) => setQuickSearch(e.target.value)}
              placeholder="Search sessions..."
              className="h-10 w-full rounded-full border border-[#E4E6E0] dark:border-slate-700 bg-[#F5F6F2] dark:bg-[#1C2421] pl-9 pr-4 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 transition-colors focus:border-[#2D5E4C] focus:bg-white dark:focus:bg-[#181F1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]/25"
            />
          </form>

          {/* Smart Alerts Popover Trigger */}
          <div className="relative" ref={alertsRef}>
            <button
              type="button"
              onClick={() => {
                setAlertsOpen((v) => !v);
                setProfileOpen(false);
              }}
              aria-label="Open smart study alerts"
              aria-expanded={alertsOpen}
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E4E6E0] dark:border-slate-700 bg-[#F5F6F2] dark:bg-[#1C2421] text-slate-700 dark:text-slate-200 transition-colors hover:bg-[#ECEEE7] dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
            >
              <Bell className="h-[18px] w-[18px]" />
              {actionableAlertCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E14B65] px-1 text-[10px] font-bold text-white tabular-nums">
                  {actionableAlertCount}
                </span>
              )}
            </button>

            {alertsOpen && (
              <div
                role="dialog"
                aria-label="Smart study reminders"
                className="animate-dropdown-pop absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-[#DCE0D8] dark:border-slate-700 bg-white dark:bg-[#181F1C] p-4 shadow-xl"
              >
                <div className="flex items-center justify-between border-b border-[#EEF0EA] dark:border-slate-800 pb-2.5">
                  <span className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Smart Study Alerts
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {alerts.length} {alerts.length === 1 ? 'item' : 'items'}
                  </span>
                </div>
                <ul className="mt-2 max-h-72 space-y-2.5 overflow-y-auto pr-1">
                  {alerts.map((alert) => (
                    <li
                      key={alert.id}
                      className="rounded-xl border border-[#EEF0EA] dark:border-slate-800 bg-[#F8F9F6] dark:bg-[#141A17] p-3"
                    >
                      <div className="flex items-start gap-2.5">
                        {alert.severity === 'success' ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2D5E4C] dark:text-[#5CE0A8]" />
                        ) : alert.severity === 'warning' ? (
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                        ) : alert.severity === 'danger' ? (
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                        ) : (
                          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2B6FD9]" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                            {alert.message}
                          </p>
                          {alert.detail && (
                            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                              {alert.detail}
                            </p>
                          )}
                          {alert.actionLabel && (
                            <button
                              type="button"
                              onClick={() => {
                                setAlertsOpen(false);
                                onNavigate('add-session', alert.subjectId);
                              }}
                              className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#2D5E4C] dark:text-[#8BF5CA] hover:underline"
                            >
                              <span>{alert.actionLabel}</span>
                              <ArrowRight className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Student Profile & Personalisation Dropdown */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => {
                setProfileOpen((v) => !v);
                setAlertsOpen(false);
              }}
              aria-label="Open profile and personalisation menu"
              aria-expanded={profileOpen}
              data-testid="profile-menu-trigger"
              className="inline-flex items-center gap-2 rounded-full border border-[#E4E6E0] dark:border-slate-700 bg-[#F5F6F2] dark:bg-[#1C2421] py-1 pl-1 pr-2.5 transition-colors hover:bg-[#ECEEE7] dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
            >
              <StudentAvatar avatarId={profile.avatarId} sizeClass="h-8 w-8" />
              <span className="hidden sm:inline max-w-[110px] truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                {displayName}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
            </button>

            {profileOpen && (
              <div
                role="dialog"
                aria-label="Profile and personalisation"
                className="animate-dropdown-pop absolute right-0 mt-2 w-80 rounded-2xl border border-[#DCE0D8] dark:border-slate-700 bg-white dark:bg-[#181F1C] p-4 shadow-xl"
              >
                <div className="flex items-center gap-3 border-b border-[#EEF0EA] dark:border-slate-800 pb-3.5">
                  <StudentAvatar avatarId={profile.avatarId} sizeClass="h-12 w-12" />
                  <div className="min-w-0">
                    <p className="font-display text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                      {displayName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Local workspace · Saved in browser
                    </p>
                  </div>
                </div>

                {/* Display Name Editor */}
                <form onSubmit={handleSaveName} className="mt-3.5 space-y-2">
                  <label
                    htmlFor="profile-display-name"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Display name
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="profile-display-name"
                      type="text"
                      maxLength={36}
                      value={draftName}
                      onChange={(e) => setDraftName(e.target.value)}
                      placeholder="Your name (optional)"
                      className="h-9 flex-1 rounded-xl border border-[#DCE0D8] dark:border-slate-700 bg-[#F8F9F6] dark:bg-[#141A17] px-3 text-xs text-slate-900 dark:text-slate-100 focus:border-[#2D5E4C] focus:bg-white dark:focus:bg-[#181F1C] focus-visible:outline-none"
                    />
                    <button
                      type="submit"
                      aria-label="Save display name"
                      className="inline-flex h-9 items-center gap-1 rounded-xl bg-[#2D5E4C] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#234B3C]"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Save</span>
                    </button>
                  </div>
                </form>

                {/* Avatar Style Picker */}
                <div className="mt-3.5">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    <Palette className="h-3.5 w-3.5 text-[#2D5E4C] dark:text-[#8BF5CA]" />
                    <span>Student Avatar</span>
                  </span>
                  <div className="mt-2 grid grid-cols-4 gap-2">
                    {AVATAR_CHOICES.map((av) => {
                      const active = profile.avatarId === av.id;
                      return (
                        <button
                          key={av.id}
                          type="button"
                          onClick={() => onUpdateProfile({ avatarId: av.id })}
                          aria-pressed={active}
                          className={`flex flex-col items-center gap-1 rounded-xl border p-1.5 text-[11px] font-medium transition-all ${
                            active
                              ? 'border-[#2D5E4C] bg-[#E6EFEA] text-[#1D4033] dark:border-[#5CE0A8] dark:bg-[#2D5E4C]/35 dark:text-[#8BF5CA]'
                              : 'border-[#E4E6E0] dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-[#F5F6F2] dark:hover:bg-slate-800'
                          }`}
                        >
                          <StudentAvatar avatarId={av.id} sizeClass="h-8 w-8" />
                          <span>{av.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Appearance Mode */}
                <div className="mt-3.5 flex items-center justify-between rounded-xl border border-[#EEF0EA] dark:border-slate-800 bg-[#F8F9F6] dark:bg-[#141A17] p-2.5">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Appearance
                  </span>
                  <div
                    role="group"
                    aria-label="Appearance mode"
                    className="inline-flex rounded-lg bg-[#E7EAE2] dark:bg-slate-800 p-0.5"
                  >
                    <button
                      type="button"
                      onClick={() => onUpdateProfile({ themeMode: 'light' })}
                      aria-pressed={profile.themeMode === 'light'}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                        profile.themeMode === 'light'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <Sun className="h-3 w-3" />
                      <span>Light</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateProfile({ themeMode: 'dark' })}
                      aria-pressed={profile.themeMode === 'dark'}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                        profile.themeMode === 'dark'
                          ? 'bg-[#2D5E4C] text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <Moon className="h-3 w-3" />
                      <span>Dark</span>
                    </button>
                  </div>
                </div>

                {/* Quick Menu Links */}
                <div className="mt-3 border-t border-[#EEF0EA] dark:border-slate-800 pt-2.5 space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onNavigate('settings');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors hover:bg-[#F5F6F2] dark:hover:bg-slate-800"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5 text-[#2D5E4C] dark:text-[#8BF5CA]" />
                    <span>Personalisation &amp; Weekly Goal</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onNavigate('settings');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors hover:bg-[#F5F6F2] dark:hover:bg-slate-800"
                  >
                    <Settings className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                    <span>Settings &amp; Data Backups</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
