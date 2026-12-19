import { useState } from 'react';
import {
  Check,
  Cloud,
  Compass,
  Mic,
  RefreshCw,
  Settings,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { MythModal } from '../../components/ui/MythPrimitives';
import { ParentAuthModal } from '../../components/ui/ParentAuthModal';
import {
  GREEK_THEMES,
  GREEK_WEARABLES,
  useVoiceRoomControl,
} from '../../components/ui/kidControlsShared';
import { playGreekAudio, playTactileSfx } from '../../services/mythAudio';
import { usePlatformStore } from '../../store/usePlatformStore';
import { useRoomStore } from '../../store/useRoomStore';

interface VillageSettingsModalProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Settings modal for 3D Aegean Village customization:
 * Character wearables, village decoration/theme switcher, voice customize,
 * camera reset, audio mute, and parent cloud sync.
 */
export function VillageSettingsModal({ open, onClose }: VillageSettingsModalProps) {
  const activeTheme = useRoomStore((s) => s.currentState.theme);
  const currentHat = useRoomStore((s) => s.currentState.character.hat);
  const previousState = useRoomStore((s) => s.previousState);
  const isCustomizingRoom = useRoomStore((s) => s.isCustomizingRoom);
  const authUserId = useRoomStore((s) => s.authUserId);
  const syncStatus = useRoomStore((s) => s.syncStatus);
  const soundMuted = useRoomStore((s) => s.soundMuted);

  const applyTheme = useRoomStore((s) => s.applyTheme);
  const equipHat = useRoomStore((s) => s.equipHat);
  const toggleSoundMuted = useRoomStore((s) => s.toggleSoundMuted);
  const resetCameraView = useRoomStore((s) => s.resetCameraView);
  const undo = useRoomStore((s) => s.undo);

  const [parentModalOpen, setParentModalOpen] = useState(false);

  const { isListening, statusBubble, handleMicPointerDown, handleMicPointerUp } =
    useVoiceRoomControl();

  const handleToggleSound = () => {
    const nextMuted = !soundMuted;
    toggleSoundMuted();
    const platformStore = usePlatformStore.getState();
    if (platformStore.soundMuted !== nextMuted) {
      platformStore.toggleSoundMuted();
    }
  };

  return (
    <>
      <MythModal
        open={open}
        onClose={onClose}
        ariaLabelledBy="village-settings-title"
        maxWidthClass="max-w-lg"
        panelClassName="p-4 sm:p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border-2 border-aegean-border bg-aegean-mist text-aegean-cobalt">
              <Settings className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="village-settings-title"
                className="text-[18px] font-black leading-tight text-aegean-navy sm:text-[20px]"
              >
                Ρυθμίσεις Χωριού • Village Settings
              </h2>
              <p className="text-[12px] font-bold text-aegean-navy-muted">
                Character, Village Theme &amp; Controls
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close village settings"
            className="myth-tactile myth-btn-white flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-4">
          {/* Character Wearables */}
          <section aria-label="Character Wearables">
            <h3 className="mb-2 text-[11.5px] font-extrabold uppercase tracking-wide text-aegean-navy-muted">
              👑 Χαρακτήρας • Character Wearables
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {GREEK_WEARABLES.map((wearable) => {
                const equipped = currentHat === wearable.id;
                return (
                  <button
                    key={wearable.id}
                    type="button"
                    aria-pressed={equipped}
                    onClick={() => {
                      playGreekAudio(wearable.audioId);
                      equipHat(equipped ? null : wearable.id);
                    }}
                    className={`myth-tactile flex min-h-[44px] items-center justify-center gap-2 rounded-2xl px-3 py-2 text-[13px] font-black ${
                      equipped
                        ? `${wearable.activeClass} ring-2 ring-olympus-gold-border`
                        : 'myth-btn-white'
                    }`}
                  >
                    {wearable.icon}
                    <span className="truncate">{wearable.labelEl}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Village Decoration / Theme Switch */}
          <section aria-label="Village Themes">
            <h3 className="mb-2 text-[11.5px] font-extrabold uppercase tracking-wide text-aegean-navy-muted">
              🎨 Διακόσμηση &amp; Θέμα • Village Theme
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {GREEK_THEMES.map((themeItem) => {
                const isSelected = activeTheme === themeItem.id;
                return (
                  <button
                    key={themeItem.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      playGreekAudio(themeItem.audioId);
                      applyTheme(themeItem.id);
                    }}
                    className={`myth-tactile flex min-h-[44px] items-center justify-center gap-2 rounded-2xl px-3 py-2 text-[13px] font-black ${
                      themeItem.btnClass
                    } ${isSelected ? 'ring-2 ring-olympus-gold ring-offset-1' : 'opacity-95'}`}
                  >
                    {themeItem.icon}
                    <span className="truncate">{themeItem.labelEl}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Voice Customize & Undo */}
          <section aria-label="Voice Customization">
            <h3 className="mb-2 text-[11.5px] font-extrabold uppercase tracking-wide text-aegean-navy-muted">
              🎙️ Φωνή • Voice Customize
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isCustomizingRoom}
                onPointerDown={handleMicPointerDown}
                onPointerUp={handleMicPointerUp}
                className={`myth-tactile relative flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-2xl px-3 py-2 text-[13px] font-black ${
                  isCustomizingRoom
                    ? 'myth-btn-night animate-pulse ring-2 ring-olympus-gold'
                    : isListening
                      ? 'myth-btn-danger ring-2 ring-olympus-gold'
                      : 'myth-btn-danger'
                }`}
              >
                <Mic className="h-4 w-4 shrink-0" strokeWidth={2.6} aria-hidden="true" />
                <span>{isListening ? 'Ακούω...' : 'Κράτα πατημένο • Voice'}</span>
              </button>

              <button
                type="button"
                aria-label="Αναίρεση • Undo"
                title="Undo"
                disabled={!previousState}
                onClick={undo}
                className={`flex min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl px-3 ${
                  previousState
                    ? 'myth-tactile myth-btn-white'
                    : 'myth-locked-flat cursor-not-allowed opacity-60'
                }`}
              >
                <Undo2 className="h-4 w-4" strokeWidth={2.6} aria-hidden="true" />
              </button>
            </div>

            {(statusBubble || isCustomizingRoom) && (
              <div
                role="status"
                className="mt-2 rounded-xl border border-aegean-cobalt/40 bg-aegean-mist px-3 py-1.5 text-center text-[12px] font-black text-aegean-navy"
              >
                {isCustomizingRoom ? '✨ Προσαρμογή χωριού...' : statusBubble}
              </div>
            )}
          </section>

          {/* Utility Controls: Reset Camera, Sound, Cloud Sync */}
          <section aria-label="Village Controls" className="border-t border-aegean-border/70 pt-3">
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  playTactileSfx('pop');
                  resetCameraView();
                  onClose();
                }}
                className="myth-tactile myth-btn-white flex min-h-[42px] items-center justify-center gap-1.5 rounded-2xl px-2.5 text-[12px] font-black"
              >
                <Compass className="h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden="true" />
                <span>Κάμερα</span>
              </button>

              <button
                type="button"
                onClick={handleToggleSound}
                aria-label={soundMuted ? 'Unmute Sounds' : 'Mute Sounds'}
                className={`myth-tactile flex min-h-[42px] items-center justify-center gap-1.5 rounded-2xl px-2.5 text-[12px] font-black ${
                  soundMuted ? 'myth-btn-navy opacity-90' : 'myth-btn-white'
                }`}
              >
                {soundMuted ? (
                  <VolumeX className="h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden="true" />
                ) : (
                  <Volume2 className="h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden="true" />
                )}
                <span>{soundMuted ? 'Κλειστό' : 'Ήχος'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  setParentModalOpen(true);
                }}
                className={`myth-tactile relative flex min-h-[42px] items-center justify-center gap-1.5 rounded-2xl px-2.5 text-[12px] font-black ${
                  authUserId ? 'myth-btn-olive' : 'myth-btn-white'
                }`}
              >
                {syncStatus === 'syncing' ? (
                  <RefreshCw className="h-4 w-4 animate-spin shrink-0" strokeWidth={2.5} aria-hidden="true" />
                ) : (
                  <Cloud className="h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden="true" />
                )}
                <span>Cloud</span>
                {authUserId && syncStatus !== 'syncing' ? (
                  <Check
                    className="h-3.5 w-3.5 shrink-0"
                    strokeWidth={3}
                    aria-hidden="true"
                  />
                ) : null}
              </button>
            </div>
          </section>
        </div>
      </MythModal>

      <ParentAuthModal isOpen={parentModalOpen} onClose={() => setParentModalOpen(false)} />
    </>
  );
}
