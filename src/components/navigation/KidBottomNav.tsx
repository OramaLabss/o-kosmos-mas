import { Compass, Home, Landmark } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { GreekAudioId } from '../../core/greekAudioCatalog';
import { getPrefetchProps } from '../../core/routePrefetch';
import { playGreekAudio } from '../../services/mythAudio';

interface NavTab {
  el: string;
  en: string;
  path: string;
  icon: typeof Home;
  audioId: GreekAudioId;
}

const NAV_TABS: NavTab[] = [
  { el: 'Αρχική', en: 'Home', path: '/kid/home', icon: Home, audioId: 'ui_kalos_irthes' },
  { el: 'Χάρτης', en: 'Map', path: '/kid/map', icon: Compass, audioId: 'ui_chartis_odysseias' },
  { el: 'Χωριό', en: 'Village', path: '/kid/village', icon: Landmark, audioId: 'ui_anoichtos_kosmos' },
];

export function KidBottomNav() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return (
    <nav
      aria-label="Child navigation"
      className="shrink-0 z-30 w-full border-t-2 border-aegean-border bg-cycladic-white/95 px-3 py-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] backdrop-blur-xs sm:border-t-[2.5px] sm:px-4 sm:py-2 sm:pb-[max(0.5rem,env(safe-area-inset-bottom))]"
    >
      <div className="mx-auto flex h-[54px] max-w-md items-center justify-around gap-2.5 sm:h-[60px] sm:gap-4">
        {NAV_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = pathname === tab.path || pathname.startsWith(`${tab.path}/`);

          return (
            <button
              key={tab.path}
              type="button"
              {...getPrefetchProps(tab.path)}
              onClick={() => {
                playGreekAudio(tab.audioId);
                navigate(tab.path);
              }}
              aria-label={`${tab.el} (${tab.en})`}
              aria-current={isActive ? 'page' : undefined}
              className={`myth-tactile flex h-[48px] flex-1 max-w-[124px] flex-col items-center justify-center gap-0.5 rounded-2xl px-2 py-1 sm:h-[54px] sm:max-w-[138px] sm:flex-row sm:gap-2 sm:rounded-full sm:px-3.5 ${
                isActive ? 'myth-btn-cobalt' : 'myth-btn-white'
              }`}
            >
              <Icon className="h-5 w-5 shrink-0 stroke-[2.6]" aria-hidden="true" />
              <span className="flex flex-col items-center leading-none sm:items-start">
                <span className="text-[11.5px] font-black tracking-tight sm:text-[13px]">
                  {tab.el}
                </span>
                <span
                  aria-hidden="true"
                  className={`hidden text-[10px] font-bold sm:inline ${
                    isActive ? 'text-cycladic-white/85' : 'text-aegean-navy-muted'
                  }`}
                >
                  {tab.en}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
