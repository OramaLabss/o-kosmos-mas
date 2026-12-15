import { Compass, Home, Landmark } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { GreekAudioId } from '../../core/greekAudioCatalog';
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
      className="shrink-0 z-30 w-full border-t-[2.5px] border-aegean-border bg-cycladic-white px-4 pt-2.5 pb-[max(0.65rem,env(safe-area-inset-bottom))]"
    >
      <div className="mx-auto flex max-w-md items-center justify-around gap-4">
        {NAV_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = pathname === tab.path || pathname.startsWith(`${tab.path}/`);

          return (
            <div key={tab.path} className="flex flex-col items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  playGreekAudio(tab.audioId);
                  navigate(tab.path);
                }}
                aria-label={`${tab.el} (${tab.en})`}
                aria-current={isActive ? 'page' : undefined}
                className={`myth-tactile flex h-14 w-14 items-center justify-center rounded-full ${
                  isActive ? 'myth-btn-cobalt' : 'myth-btn-white'
                }`}
              >
                <Icon className="h-6 w-6 stroke-[2.6]" aria-hidden="true" />
              </button>
              <div aria-hidden="true" className="flex flex-col items-center leading-tight">
                <span
                  className={`text-[12.5px] font-black ${
                    isActive ? 'text-aegean-cobalt' : 'text-aegean-navy'
                  }`}
                >
                  {tab.el}
                </span>
                <span className="text-[11px] font-bold text-aegean-navy-muted">{tab.en}</span>
              </div>
            </div>
          );
        })}
      </div>
    </nav>
  );
}
