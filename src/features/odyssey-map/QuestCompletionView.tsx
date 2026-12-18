import { Gamepad2, Gift, Sparkles, Star } from 'lucide-react';
import { BilingualLabel, MythButton } from '../../components/ui/MythPrimitives';
import type { IslandQuestDef } from '../../core/islandQuests';
import type { ChildProfile, CurriculumLevel } from '../../core/types';
import { stopGreekAudio } from '../../services/mythAudio';

interface QuestCompletionViewProps {
  challengeLevel: CurriculumLevel;
  activeQuest: IslandQuestDef;
  activeChild: ChildProfile;
  earnedStars: 1 | 2 | 3;
  onPracticeMiniGames: (url: string) => void;
  onOpenVillage: () => void;
  onStayOnMap: () => void;
}

export function QuestCompletionView({
  challengeLevel,
  activeQuest,
  activeChild,
  earnedStars,
  onPracticeMiniGames,
  onOpenVillage,
  onStayOnMap,
}: QuestCompletionViewProps) {
  return (
    <div className="mt-5 text-center">
      {/* 1-3 Earned Stars Display */}
      <div className="mb-3 flex items-center justify-center gap-2">
        {[1, 2, 3].map((starNum) => {
          const lit = starNum <= earnedStars;
          return (
            <div
              key={starNum}
              className={`flex h-12 w-12 items-center justify-center rounded-2xl border-2 ${
                lit
                  ? 'border-olympus-gold-border bg-olympus-gold text-aegean-navy'
                  : 'border-aegean-border bg-aegean-mist text-locked-text opacity-45'
              }`}
            >
              <Star
                className={`h-7 w-7 ${
                  lit ? 'fill-aegean-navy text-aegean-navy' : 'text-locked-text'
                }`}
              />
            </div>
          );
        })}
      </div>

      <div className="mx-auto inline-flex items-center gap-2 rounded-full border-2 border-olympus-gold-border bg-olympus-gold px-5 py-2 text-lg font-black text-aegean-navy">
        <Sparkles className="h-5 w-5" />
        <span>+{earnedStars} ★ Κέρδισες! • Earned!</span>
      </div>

      <h3 className="mt-3 text-2xl font-black text-aegean-navy">
        Μπράβο, {activeChild.displayName}!
      </h3>
      <p className="mt-2 text-sm font-extrabold text-aegean-navy">
        Ολοκλήρωσες το «{challengeLevel.titleEl}» ({challengeLevel.islandNameEl})!
      </p>
      <p className="mt-0.5 text-xs font-bold text-aegean-navy-muted">
        You completed {challengeLevel.islandName}, {activeChild.displayName}! ({challengeLevel.title})
      </p>

      {challengeLevel.rewardGiftLabel ? (
        <div className="mt-4 flex items-center justify-center gap-2.5 rounded-2xl border-2 border-olive-green bg-olive-tint px-4 py-3 text-left text-olive-green">
          <Gift className="h-5 w-5 shrink-0" />
          <div>
            <div className="text-sm font-black">
              Δώρο Χωριού: {challengeLevel.rewardGiftLabelEl ?? challengeLevel.rewardGiftLabel}!
            </div>
            <div className="text-xs font-bold">
              Village Gift Unlocked: {challengeLevel.rewardGiftLabel}
            </div>
          </div>
        </div>
      ) : null}

      <div className="mt-5 flex flex-col gap-2.5">
        <MythButton
          variant="cobalt"
          size="kid"
          icon={<Gamepad2 className="h-5 w-5" />}
          onClick={() => {
            stopGreekAudio();
            onPracticeMiniGames(
              `/kid/games?theme=${activeQuest.themeKey}&game=${activeQuest.recommendedMiniGame}`,
            );
          }}
          className="w-full"
        >
          <BilingualLabel
            el="Εξάσκηση στα Παιχνίδια"
            en="Practice Theme in Mini-Games"
            primary="el"
            dark
            primaryClassName="text-[15.5px]"
            secondaryClassName="text-[11.5px]"
          />
        </MythButton>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <MythButton
            variant="gold"
            size="portal"
            icon={<Gift className="h-5 w-5" />}
            onClick={() => {
              stopGreekAudio();
              onOpenVillage();
            }}
            className="flex-1"
          >
            <BilingualLabel
              el="Άνοιξε το Χωριό"
              en="Open Village"
              primary="el"
              primaryClassName="text-[14.5px]"
              secondaryClassName="text-[11.5px] !text-aegean-navy/90"
            />
          </MythButton>
          <MythButton
            variant="olive"
            size="portal"
            onClick={onStayOnMap}
            className="flex-1"
          >
            <BilingualLabel
              el="Μείνε στον Χάρτη"
              en="Stay on Map"
              primary="el"
              dark
              primaryClassName="text-[14.5px]"
              secondaryClassName="text-[11.5px]"
            />
          </MythButton>
        </div>
      </div>
    </div>
  );
}
