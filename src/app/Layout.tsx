import { useEffect, type ReactElement } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import {
  BookOpen,
  Compass,
  FlaskConical,
  Moon,
  Search,
  Settings,
  Sparkles,
  Sun,
  User,
  Video,
} from 'lucide-react';
import { useTheme } from './theme';

interface NavItem {
  to: string;
  label: string;
  subtitle: string;
  icon: typeof Compass;
  end?: boolean;
  matchPrefixes?: string[];
}

const PRIMARY_NAV: NavItem[] = [
  { to: '/', label: '今日', subtitle: '习舞计划', icon: Compass, end: true },
  {
    to: '/learn',
    label: '学习',
    subtitle: '北舞体系',
    icon: BookOpen,
    matchPrefixes: ['/learn', '/library', '/motion'],
  },
  {
    to: '/coach',
    label: '陪练',
    subtitle: 'AI 镜面',
    icon: Video,
    matchPrefixes: ['/coach'],
  },
  {
    to: '/lab',
    label: '实验室',
    subtitle: '身韵微练',
    icon: FlaskConical,
    matchPrefixes: ['/lab'],
  },
  {
    to: '/me',
    label: '我的',
    subtitle: '段位舞谱',
    icon: User,
    matchPrefixes: ['/me'],
  },
];

function isNavActive(pathname: string, item: NavItem): boolean {
  if (item.end) return pathname === item.to;
  if (item.matchPrefixes) {
    return item.matchPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  }
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
}

export function Layout(): ReactElement {
  const { theme, toggleTheme } = useTheme();
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);

  return (
    <div className="min-h-dvh bg-paper text-ink lg:flex">
      {/* Desktop Left Sidebar (>=1024px) */}
      <aside
        aria-label="主导航"
        className="hidden lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-border lg:bg-paper-elevated/90 lg:backdrop-blur-md"
      >
        <div className="flex items-center justify-between px-5 pt-6 pb-5">
          <Link to="/" className="group flex items-center gap-3 focus-visible:rounded-lg">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-vermilion font-serif text-lg font-bold text-white shadow-sm ring-1 ring-inset ring-white/30 transition-transform group-hover:scale-[1.03]">
              舞
            </span>
            <div>
              <div className="font-serif text-lg font-semibold tracking-wider text-ink">
                舞韵
              </div>
              <div className="text-[11px] tracking-[0.14em] text-ink-muted">
                成人中国舞 · 习舞室
              </div>
            </div>
          </Link>
        </div>

        {/* Quick Search Link */}
        <div className="px-4 pb-4">
          <Link
            to="/library/search"
            className="flex min-h-11 items-center gap-2.5 rounded-xl border border-border bg-paper px-3.5 text-sm text-ink-muted transition-colors hover:border-vermilion/40 hover:text-ink"
          >
            <Search className="h-4 w-4 shrink-0" />
            <span className="truncate">搜索课程、动作、术语…</span>
          </Link>
        </div>

        {/* Main Navigation */}
        <nav className="flex-1 space-y-1 px-3">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(pathname, item);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={`group relative flex min-h-12 items-center gap-3 overflow-hidden rounded-xl px-3.5 py-2.5 transition-all ${
                  active
                    ? 'bg-vermilion-soft font-medium text-vermilion'
                    : 'text-ink-muted hover:bg-paper-subtle/80 hover:text-ink'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-2.5 bottom-2.5 w-1 rounded-r-full bg-vermilion"
                  />
                )}
                <Icon
                  className={`h-5 w-5 shrink-0 transition-transform ${
                    active ? 'scale-105 text-vermilion' : 'text-ink-faint group-hover:text-ink'
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <div className="text-sm leading-tight">{item.label}</div>
                  <div className="text-[11px] text-ink-faint">{item.subtitle}</div>
                </div>
              </NavLink>
            );
          })}
        </nav>

        {/* Secondary Links & Theme Toggle */}
        <div className="border-t border-border p-4 space-y-1.5">
          <Link
            to="/library/glossary"
            className={`flex min-h-11 items-center gap-2.5 rounded-xl px-3 text-sm transition-colors ${
              pathname.startsWith('/library/glossary')
                ? 'bg-indigo-soft text-indigo font-medium'
                : 'text-ink-muted hover:bg-paper-subtle hover:text-ink'
            }`}
          >
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>专业术语辞典</span>
          </Link>

          <Link
            to="/me/settings"
            className={`flex min-h-11 items-center gap-2.5 rounded-xl px-3 text-sm transition-colors ${
              pathname.startsWith('/me/settings')
                ? 'bg-indigo-soft text-indigo font-medium'
                : 'text-ink-muted hover:bg-paper-subtle hover:text-ink'
            }`}
          >
            <Settings className="h-4 w-4 shrink-0" />
            <span>偏好与数据</span>
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? '切换为宣纸浅色主题' : '切换为宿墨深色主题'}
            className="mt-1 flex min-h-11 w-full items-center justify-between rounded-xl border border-border bg-paper px-3.5 text-sm text-ink-muted transition-colors hover:border-ink/25 hover:text-ink cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-gold" />
              ) : (
                <Moon className="h-4 w-4 text-indigo" />
              )}
              <span>{theme === 'dark' ? '宣纸浅色' : '宿墨深色'}</span>
            </span>
            <span className="rounded-md bg-paper-subtle px-2 py-0.5 text-[11px] text-ink-faint">
              {theme === 'dark' ? '夜' : '昼'}
            </span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Top Bar (<1024px) */}
        <header className="pt-safe sticky top-0 z-30 flex items-center justify-between border-b border-border bg-paper/90 px-4 py-1.5 backdrop-blur-md lg:hidden">
          <Link to="/" className="flex min-h-11 items-center gap-2.5 pr-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-vermilion font-serif text-sm font-bold text-white shadow-xs ring-1 ring-inset ring-white/30">
              舞
            </span>
            <div className="leading-none">
              <span className="font-serif text-base font-semibold tracking-wider text-ink">
                舞韵
              </span>
              <span className="ml-2 text-[11px] text-ink-faint">成人中国舞</span>
            </div>
          </Link>

          <div className="flex items-center gap-1">
            <Link
              to="/library/search"
              aria-label="全站搜索"
              className="flex h-11 w-11 items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-paper-subtle hover:text-ink"
            >
              <Search className="h-5 w-5" />
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? '切换为浅色主题' : '切换为深色主题'}
              className="flex h-11 w-11 items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-paper-subtle hover:text-ink cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="h-5 w-5 text-gold" />
              ) : (
                <Moon className="h-5 w-5 text-indigo" />
              )}
            </button>
          </div>
        </header>

        {/* Page Outlet */}
        <main className="flex-1 pb-[calc(4.75rem+env(safe-area-inset-bottom,0px))] lg:pb-10">
          <Outlet />
        </main>

        {/* Mobile Bottom Tab Bar (<1024px) */}
        <nav
          aria-label="底部导航"
          className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-border bg-paper-elevated/95 backdrop-blur-md lg:hidden"
        >
          <div className="mx-auto grid max-w-lg grid-cols-5">
            {PRIMARY_NAV.map((item) => {
              const Icon = item.icon;
              const active = isNavActive(pathname, item);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={`relative flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] transition-colors ${
                    active ? 'font-semibold text-vermilion' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute top-0 h-0.5 w-8 rounded-full bg-vermilion"
                    />
                  )}
                  <Icon className={`h-5 w-5 ${active ? 'stroke-[2.25]' : 'stroke-[1.75]'}`} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
