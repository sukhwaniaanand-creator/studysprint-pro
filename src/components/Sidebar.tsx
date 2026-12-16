import {
  BarChart3,
  CalendarClock,
  CheckSquare,
  History,
  LayoutDashboard,
  Moon,
  PlusCircle,
  Settings,
  Sun,
  Timer,
  X,
} from 'lucide-react';
import type { NavTab, ThemeMode } from '../types/study';
import { BrandMark } from './MotionPrimitives';

interface SidebarProps {
  activeTab: NavTab;
  themeMode: ThemeMode;
  onSelectTab: (tab: NavTab) => void;
  onToggleTheme: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  sessionCount: number;
  upcomingExamCount: number;
  pendingTodoCount?: number;
  timerRunning?: boolean;
}

const PRIMARY_NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'add-session', label: 'Add Session', icon: PlusCircle },
  { id: 'history', label: 'Study History', icon: History },
  { id: 'timer', label: 'Focus Timer', icon: Timer },
  { id: 'todos', label: 'To-Do List', icon: CheckSquare },
  { id: 'exams', label: 'Exams', icon: CalendarClock },
];

export function Sidebar({
  activeTab,
  themeMode,
  onSelectTab,
  onToggleTheme,
  mobileOpen,
  onCloseMobile,
  sessionCount,
  upcomingExamCount,
  pendingTodoCount = 0,
  timerRunning = false,
}: SidebarProps) {
  const handleSelect = (tab: NavTab) => {
    onSelectTab(tab);
    onCloseMobile();
  };

  return (
    <>
      {/* Desktop Slim Editorial Icon Rail matching reference composition */}
      <aside className="hidden lg:z-30 lg:flex lg:w-[78px] lg:shrink-0 lg:flex-col lg:items-center lg:justify-between lg:border-r lg:border-[#E4E6E0] dark:lg:border-slate-800 lg:bg-white dark:lg:bg-[#141A17] lg:py-5">
        <div className="sticky top-5 flex flex-col items-center gap-6">
          <a
            href="#dashboard"
            onClick={(e) => {
              e.preventDefault();
              handleSelect('dashboard');
            }}
            aria-label="StudySprint Pro Dashboard"
            title="StudySprint Pro"
            className="rounded-full transition-transform duration-150 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
          >
            <BrandMark />
          </a>

          <nav aria-label="Main navigation" className="flex flex-col items-center gap-2">
            {PRIMARY_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              const count =
                item.id === 'history' && sessionCount > 0
                  ? sessionCount
                  : item.id === 'todos' && pendingTodoCount > 0
                    ? pendingTodoCount
                    : item.id === 'exams' && upcomingExamCount > 0
                      ? upcomingExamCount
                      : null;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  aria-label={item.label}
                  aria-current={isActive ? 'page' : undefined}
                  title={count !== null ? `${item.label} (${count})` : item.label}
                  className={`group relative flex h-11 w-11 items-center justify-center rounded-xl transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C] ${
                    isActive
                      ? 'bg-[#E6EFEA] text-[#2D5E4C] dark:bg-[#2D5E4C]/35 dark:text-[#8BF5CA]'
                      : 'text-slate-500 hover:bg-[#F3F4F0] hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {count !== null && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#2D5E4C] px-1 text-[10px] font-semibold text-white tabular-nums">
                      {count > 99 ? '99+' : count}
                    </span>
                  )}
                  {item.id === 'timer' && timerRunning && (
                    <span
                      aria-hidden="true"
                      className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#45CE9A] ring-2 ring-white dark:ring-[#141A17]"
                    />
                  )}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-14 z-50 hidden rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-medium text-white shadow-md whitespace-nowrap group-hover:block dark:bg-slate-700"
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="sticky bottom-5 flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              themeMode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
            }
            title={themeMode === 'dark' ? 'Light mode' : 'Dark mode'}
            className="group relative flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-[#F3F4F0] hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
          >
            {themeMode === 'dark' ? (
              <Sun className="h-[18px] w-[18px]" />
            ) : (
              <Moon className="h-[18px] w-[18px]" />
            )}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-14 z-50 hidden rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-medium text-white shadow-md whitespace-nowrap group-hover:block dark:bg-slate-700"
            >
              {themeMode === 'dark' ? 'Light Mode' : 'Dark Mode'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleSelect('settings')}
            aria-label="Settings"
            aria-current={activeTab === 'settings' ? 'page' : undefined}
            title="Settings & Goals"
            className={`group relative flex h-11 w-11 items-center justify-center rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C] ${
              activeTab === 'settings'
                ? 'bg-[#E6EFEA] text-[#2D5E4C] dark:bg-[#2D5E4C]/35 dark:text-[#8BF5CA]'
                : 'text-slate-500 hover:bg-[#F3F4F0] hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
            }`}
          >
            <Settings className="h-5 w-5" />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-14 z-50 hidden rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-medium text-white shadow-md whitespace-nowrap group-hover:block dark:bg-slate-700"
            >
              Settings
            </span>
          </button>
        </div>
      </aside>

      {/* Mobile Full Labeled Navigation Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div
            className="animate-backdrop-fade fixed inset-0 bg-slate-950/45"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="animate-drawer-enter fixed inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col justify-between border-r border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#141A17] shadow-xl">
            <div>
              <div className="flex h-16 items-center justify-between border-b border-[#E4E6E0] dark:border-slate-800 px-5">
                <a
                  href="#dashboard"
                  onClick={(e) => {
                    e.preventDefault();
                    handleSelect('dashboard');
                  }}
                  className="flex items-center gap-2.5 font-display text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
                >
                  <BrandMark size="sm" />
                  <span>StudySprint Pro</span>
                </a>
                <button
                  type="button"
                  onClick={onCloseMobile}
                  aria-label="Close navigation menu"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav aria-label="Mobile menu" className="px-3 py-4 space-y-1">
                {[
                  ...PRIMARY_NAV_ITEMS,
                  { id: 'settings' as NavTab, label: 'Settings', icon: Settings },
                ].map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  const countText =
                    item.id === 'history' && sessionCount > 0
                      ? String(sessionCount)
                      : item.id === 'todos' && pendingTodoCount > 0
                        ? String(pendingTodoCount)
                        : item.id === 'exams' && upcomingExamCount > 0
                          ? String(upcomingExamCount)
                          : null;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`w-full flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-[#E6EFEA] text-[#2D5E4C] dark:bg-[#2D5E4C]/35 dark:text-[#8BF5CA]'
                          : 'text-slate-600 hover:bg-[#F3F4F0] hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {countText !== null && (
                        <span className="tabular-nums text-xs font-semibold">
                          {countText}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="border-t border-[#E4E6E0] dark:border-slate-800 px-5 py-4 space-y-3">
              <button
                type="button"
                onClick={onToggleTheme}
                className="flex w-full items-center justify-between rounded-xl border border-[#E4E6E0] dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-[#F5F6F2] dark:hover:bg-slate-800"
              >
                <span>Appearance</span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#2D5E4C] dark:text-[#8BF5CA]">
                  {themeMode === 'dark' ? (
                    <>
                      <Moon className="h-3.5 w-3.5" /> Dark
                    </>
                  ) : (
                    <>
                      <Sun className="h-3.5 w-3.5" /> Light
                    </>
                  )}
                </span>
              </button>
              <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Saved locally in this browser. Your study records remain on this device.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
