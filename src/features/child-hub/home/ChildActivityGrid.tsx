import { BilingualLabel, MythBadge } from '../../../components/ui/MythPrimitives';
import { playGreekAudio } from '../../../services/mythAudio';

interface ChildActivityGridProps {
  currentLevel: number;
  hasUnplayedUnlockedLevel: boolean;
  hasVillageGifts: boolean;
  onNavigate: (path: string) => void;
}

const SECONDARY_CARD_CLASS_NAME =
  'myth-tactile flex w-full flex-col overflow-hidden rounded-[18px] border-[2.5px] border-aegean-cobalt bg-cycladic-white p-1.5 text-left shadow-[0_4px_0_#0B4F9C] hover:bg-[#F8FBFF] active:translate-y-[2px] active:shadow-[0_2px_0_#0B4F9C] sm:rounded-[22px] sm:border-[3px] sm:p-2.5 sm:shadow-[0_5px_0_#0B4F9C]';

const SECONDARY_IMAGE_CLASS_NAME =
  'h-[84px] w-full rounded-[12px] object-cover sm:h-[112px] sm:rounded-[15px]';

export function ChildActivityGrid({
  currentLevel,
  hasUnplayedUnlockedLevel,
  hasVillageGifts,
  onNavigate,
}: ChildActivityGridProps) {
  return (
    <section aria-label="Game destinations" className="flex flex-col gap-2.5 sm:gap-3.5">
      {/* 1. Dominant Top Hero Tile: Open World — 3D Aegean Village */}
      <button
        type="button"
        onClick={() => {
          playGreekAudio('ui_anoichtos_kosmos');
          onNavigate('/kid/village');
        }}
        aria-label="Ανοιχτός Κόσμος (Open World, My Village)"
        className="myth-tactile flex w-full flex-col overflow-hidden rounded-[22px] border-[3px] border-aegean-cobalt bg-cycladic-white p-2 text-left shadow-[0_5px_0_#0B4F9C] hover:bg-[#F8FBFF] active:translate-y-[2px] active:shadow-[0_2px_0_#0B4F9C] sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:rounded-[28px] sm:p-3.5 sm:shadow-[0_6px_0_#0B4F9C]"
      >
        <div className="flex flex-1 flex-col justify-center px-2 pt-2 pb-1 sm:py-3 sm:pl-5 sm:pr-2">
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <MythBadge tone="cobalt" className="!px-2.5 !py-0.5 !text-[11px]">
              3D Κόσμος • Explore
            </MythBadge>
            {hasVillageGifts ? (
              <MythBadge tone="gold" className="!px-2.5 !py-0.5 !text-[11px]">
                Δώρο! • Gift
              </MythBadge>
            ) : null}
          </div>
          <BilingualLabel
            el="Ανοιχτός Κόσμος"
            en="3D Aegean Village • Explore & Play"
            primary="el"
            primaryClassName="text-[20px] leading-tight sm:text-[30px]"
            secondaryClassName="mt-1 text-[12.5px] sm:text-[15.5px]"
          />
        </div>
        <div className="relative order-first shrink-0 overflow-hidden rounded-[16px] sm:order-last sm:w-[48%] sm:rounded-[20px]">
          <img
            src="/images/mythiko/card_open_world.webp"
            alt="Sunlit Cycladic blue-domed village plaza and olive tree"
            className="h-[132px] w-full object-cover sm:h-[176px]"
            draggable={false}
          />
        </div>
      </button>

      {/* Secondary Activity Tiles Row: Odyssey Map, Story Time, Mini Games */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3.5">
        {/* 2. Odyssey Map */}
        <button
          type="button"
          onClick={() => {
            playGreekAudio('ui_chartis_odysseias');
            onNavigate('/kid/map');
          }}
          aria-label="Χάρτης Οδύσσειας (Odyssey Map)"
          className={SECONDARY_CARD_CLASS_NAME}
        >
          <div className="relative shrink-0 overflow-hidden rounded-[12px] sm:rounded-[15px]">
            <img
              src="/images/mythiko/card_odyssey_map.webp"
              alt="Aegean island map with Greek sailboat and dotted adventure path"
              className={SECONDARY_IMAGE_CLASS_NAME}
              draggable={false}
            />
            {hasUnplayedUnlockedLevel ? (
              <div className="absolute top-1.5 right-1.5 sm:top-2 sm:right-2">
                <MythBadge
                  tone="olive"
                  className="!px-2 !py-0.5 !text-[10.5px] shadow-sm sm:!px-2.5 sm:!text-[11.5px]"
                >
                  Νέο!
                </MythBadge>
              </div>
            ) : null}
          </div>
          <div className="flex flex-1 flex-col justify-center px-2 pt-2 pb-1">
            <BilingualLabel
              el="Χάρτης Οδύσσειας"
              en={`Odyssey Map • Lvl ${currentLevel}`}
              primary="el"
              primaryClassName="text-[15.5px] leading-tight sm:text-[18px]"
              secondaryClassName="mt-0.5 text-[11.5px] sm:text-[13px]"
            />
          </div>
        </button>

        {/* 3. Story Time — Aesop's Fables */}
        <button
          type="button"
          onClick={() => {
            playGreekAudio('ui_ora_paramythiou');
            onNavigate('/kid/stories');
          }}
          aria-label="Ώρα Παραμυθιού (Story Time, Aesop's Fables)"
          className={SECONDARY_CARD_CLASS_NAME}
        >
          <div className="relative shrink-0 overflow-hidden rounded-[12px] sm:rounded-[15px]">
            <img
              src="/images/mythiko/card_story_time.webp"
              alt="Moonlit Greek stone amphitheater with Tortoise and Hare around a lantern"
              className={SECONDARY_IMAGE_CLASS_NAME}
              draggable={false}
            />
          </div>
          <div className="flex flex-1 flex-col justify-center px-2 pt-2 pb-1">
            <BilingualLabel
              el="Ώρα Παραμυθιού"
              en="Story Time • Aesop"
              primary="el"
              primaryClassName="text-[15.5px] leading-tight sm:text-[18px]"
              secondaryClassName="mt-0.5 text-[11.5px] sm:text-[13px]"
            />
          </div>
        </button>

        {/* 4. Mini Games — Quick Quests */}
        <button
          type="button"
          onClick={() => {
            playGreekAudio('ui_mikra_paichnidia');
            onNavigate('/kid/games');
          }}
          aria-label="Μικρά Παιχνίδια (Mini Games, Quick Quests)"
          className={SECONDARY_CARD_CLASS_NAME}
        >
          <div className="relative shrink-0 overflow-hidden rounded-[12px] sm:rounded-[15px]">
            <img
              src="/images/mythiko/card_mini_games.webp"
              alt="Terracotta ABC Greek amphora, 1-2-3 blocks, and Baby Pegasus puzzle"
              className={SECONDARY_IMAGE_CLASS_NAME}
              draggable={false}
            />
          </div>
          <div className="flex flex-1 flex-col justify-center px-2 pt-2 pb-1">
            <BilingualLabel
              el="Μικρά Παιχνίδια"
              en="Mini Games • +★"
              primary="el"
              primaryClassName="text-[15.5px] leading-tight sm:text-[18px]"
              secondaryClassName="mt-0.5 text-[11.5px] sm:text-[13px]"
            />
          </div>
        </button>
      </div>
    </section>
  );
}
