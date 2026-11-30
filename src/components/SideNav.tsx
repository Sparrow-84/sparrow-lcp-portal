import { Wordmark } from './Wordmark';
import { TABS, type Tab } from './BottomNav';
import { AccountIcon } from './NavIcons';

/** Desktop-only left nav (md+). Mobile uses BottomNav instead. */
export function SideNav({
  tab,
  onChange,
  unread = 0,
  hidden = [],
}: {
  tab: Tab;
  onChange: (t: Tab) => void;
  unread?: number;
  /** Tabs an admin has hidden from participants (lcp_portal_sections). */
  hidden?: Tab[];
}) {
  return (
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-sparrow-rule bg-white px-4 py-5 md:flex">
      <div className="px-2">
        <Wordmark />
      </div>

      <nav className="mt-6 flex flex-1 flex-col gap-1">
        {TABS.filter((t) => !hidden.includes(t.key)).map((t) => {
          const active = t.key === tab;
          return (
            <button
              key={t.key}
              onClick={() => onChange(t.key)}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium transition ${
                active
                  ? 'bg-sparrow-sage text-sparrow-green'
                  : 'text-sparrow-gray hover:bg-sparrow-mist hover:text-sparrow-ink'
              }`}
            >
              <t.Icon className="h-5 w-5" />
              <span className="flex-1">{t.label}</span>
              {t.key === 'messages' && unread > 0 && (
                <span className="rounded-full bg-red-600 px-1.5 text-[10px] font-semibold text-white">{unread}</span>
              )}
            </button>
          );
        })}
      </nav>

      <button
        onClick={() => onChange('settings')}
        className={`flex items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium transition ${
          tab === 'settings'
            ? 'bg-sparrow-sage text-sparrow-green'
            : 'text-sparrow-gray hover:bg-sparrow-mist hover:text-sparrow-ink'
        }`}
      >
        <AccountIcon className="h-5 w-5" />
        Account
      </button>
    </aside>
  );
}
