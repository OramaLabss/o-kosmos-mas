import { BilingualLabel, MythBadge } from '../../../components/ui/MythPrimitives';
import { playGreekAudio } from '../../../services/mythAudio';

interface ChildActivityGridProps {
  currentLevel: number;
  hasUnplayedUnlockedLevel: boolean;
  hasVillageGifts: boolean;
  onNavigate: (path: string) => void;
}

const CARD_CLASS_NAME =
  'myth-tactile flex w-full flex-col overflow-hidden rounded-[18px] border-[2.5px] border-aegean-cobalt bg-cycladic-white p-1.5 text-left shadow-[0_4px_0_#0B4F9C] hover:bg-[#F8FBFF] active:translate-y-[2px] active:shadow-[0_2px_0_#0B4F9C] sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:rounded-[24px] sm:border-[3px] sm:p-2.5 sm:shadow-[0_6px_0_#0B4F9C]';

const CARD_IMAGE_CLASS_NAME =
  'h-[82px] w-full rounded-[12px] object-cover sm:h-[126px] sm:w-[190px] sm:rounded-[16px] lg:w-[235px]';

export function ChildActivityGrid({
  currentLevel,
  hasUnplayedUnlockedLevel,
  hasVillageGifts,
  onNavigate,
}: ChildActivityGridProps) {
  return (
    <section aria-label="Game destinations" className="grid grid-cols-2 gap-2.5 sm:gap-4">
      {/* 1. Odyssey Map */}
      <button
        type="button"
        onClick={() => {
          playGreekAudio('ui_chartis_odysseias');
          onNavigate('/kid/map');
        }}
        aria-label="Χάρτης Οδύσσειας (Odyssey Map)"
        className={CARD_CLASS_NAME}
      >
        <div className="flex flex-1 flex-col justify-center px-1.5 pt-1.5 pb-1 sm:py-2 sm:pl-4 sm:pr-1">
          <BilingualLabel
            el="Χάρτης Οδύσσειας"
            en={`Odyssey Map • Lvl ${currentLevel}`}
            primary="el"
            primaryClassName="text-[14.5px] leading-tight sm:text-[22px]"
            secondaryClassName="mt-0.5 text-[11px] sm:mt-1 sm:text-[14px]"
          />
        </div>
        <div className="relative order-first shrink-0 overflow-hidden rounded-[12px] sm:order-last sm:rounded-[16px]">
          <img
            src="/images/mythiko/card_odyssey_map.webp"
            alt="Aegean island map with Greek sailboat and dotted adventure path"
            className={CARD_IMAGE_CLASS_NAME}
            draggable={false}
          />
          {hasUnplayedUnlockedLevel ? (
            <div className="absolute top-1.5 right-1.5 sm:top-2 sm:right-2">
              <MythBadge
                tone="olive"
                className="!px-2 !py-0.5 !text-[10.5px] shadow-sm sm:!px-2.5 sm:!text-[12px]"
              >
                Νέο!
              </MythBadge>
            </div>
          ) : null}
        </div>
      </button>

      {/* 2. Open World — My Village */}
      <button
        type="button"
        onClick={() => {
          playGreekAudio('ui_anoichtos_kosmos');
          onNavigate('/kid/village');
        }}
        aria-label="Ανοιχτός Κόσμος (Open World, My Village)"
        className={CARD_CLASS_NAME}
      >
        <div className="flex flex-1 flex-col justify-center px-1.5 pt-1.5 pb-1 sm:py-2 sm:pl-4 sm:pr-1">
          <BilingualLabel
            el="Ανοιχτός Κόσμος"
            en="3D Aegean Village"
            primary="el"
            primaryClassName="text-[14.5px] leading-tight sm:text-[22px]"
            secondaryClassName="mt-0.5 text-[11px] sm:mt-1 sm:text-[14px]"
          />
        </div>
        <div className="relative order-first shrink-0 overflow-hidden rounded-[12px] sm:order-last sm:rounded-[16px]">
          <img
            src="/images/mythiko/card_open_world.webp"
            alt="Sunlit Cycladic blue-domed village plaza and olive tree"
            className={CARD_IMAGE_CLASS_NAME}
            draggable={false}
          />
          {hasVillageGifts ? (
            <div className="absolute top-1.5 right-1.5 sm:top-2 sm:right-2">
              <MythBadge
                tone="gold"
                className="!px-2 !py-0.5 !text-[10.5px] shadow-sm sm:!px-2.5 sm:!text-[12px]"
              >
                Δώρο!
              </MythBadge>
            </div>
          ) : null}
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
        className={CARD_CLASS_NAME}
      >
        <div className="flex flex-1 flex-col justify-center px-1.5 pt-1.5 pb-1 sm:py-2 sm:pl-4 sm:pr-1">
          <BilingualLabel
            el="Ώρα Παραμυθιού"
            en="Story Time • Aesop"
            primary="el"
            primaryClassName="text-[14.5px] leading-tight sm:text-[22px]"
            secondaryClassName="mt-0.5 text-[11px] sm:mt-1 sm:text-[14px]"
          />
        </div>
        <div className="relative order-first shrink-0 overflow-hidden rounded-[12px] sm:order-last sm:rounded-[16px]">
          <img
            src="/images/mythiko/card_story_time.webp"
            alt="Moonlit Greek stone amphitheater with Tortoise and Hare around a lantern"
            className={CARD_IMAGE_CLASS_NAME}
            draggable={false}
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
        className={CARD_CLASS_NAME}
      >
        <div className="flex flex-1 flex-col justify-center px-1.5 pt-1.5 pb-1 sm:py-2 sm:pl-4 sm:pr-1">
          <BilingualLabel
            el="Μικρά Παιχνίδια"
            en="Mini Games • +★"
            primary="el"
            primaryClassName="text-[14.5px] leading-tight sm:text-[22px]"
            secondaryClassName="mt-0.5 text-[11px] sm:mt-1 sm:text-[14px]"
          />
          <span className="mt-1.5 hidden self-start items-center gap-1 rounded-full border-2 border-olympus-gold-border bg-olympus-cream px-2.5 py-0.5 text-[11.5px] font-black text-aegean-navy sm:inline-flex">
            Άκου & Βρες • +★
          </span>
        </div>
        <div className="relative order-first shrink-0 overflow-hidden rounded-[12px] sm:order-last sm:rounded-[16px]">
          <img
            src="/images/mythiko/card_mini_games.webp"
            alt="Terracotta ABC Greek amphora, 1-2-3 blocks, and Baby Pegasus puzzle"
            className={CARD_IMAGE_CLASS_NAME}
            draggable={false}
          />
        </div>
      </button>
    </section>
  );
}
