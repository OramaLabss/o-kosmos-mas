import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { AesopFable } from '../../core/types';
import { StoryHeader } from './StoryHeader';
import { StoryLibraryDesktopShelf, StoryLibraryModal } from './StoryLibraryView';
import { StoryDimOverlay, StoryPlayerFooter } from './StoryPlayerFooter';
import { StoryReaderView } from './StoryReaderView';
import { StorySkyBackdrop } from './StorySkyBackdrop';
import { StoryStageMedia } from './StoryStageMedia';
import { getInitialNavHidden } from './storyTimeHelpers';
import { useStoryPlayback } from './useStoryPlayback';

export function StoryTimeScreen({ guestPreview = false }: { guestPreview?: boolean } = {}) {
  const navigate = useNavigate();
  const [screenDimmed, setScreenDimmed] = useState<boolean>(false);
  const [fableDrawerOpen, setFableDrawerOpen] = useState<boolean>(false);
  const [navHidden, setNavHidden] = useState<boolean>(getInitialNavHidden);

  const playback = useStoryPlayback(guestPreview);
  const {
    fables,
    activeChild,
    activeFable,
    activeNode,
    activeHotspots,
    chapterWords,
    highlightCandidateWordIds,
    discoveredWordsByFable,
    discoveredSetForActiveFable,
    uniqueFableHotspotWords,
    discoveredHotspotCount,
    completedStoriesInSession,
    nodeHistory,
    soundMuted,
    autoPlay,
    isPlaying,
    duration,
    displayTime,
    progressPercent,
    sleepTimerOption,
    sleepRemainingSeconds,
    totalChapters,
    chapterNumber,
    isMoralNode,
    storyTokens,
    wordResolution,
    activeWordRef,
    visibleCallout,
    stopAllPlayback,
    selectFable,
  } = playback;

  const handleBackHome = useCallback(() => {
    stopAllPlayback();
    navigate(guestPreview ? '/welcome' : '/kid/home');
  }, [guestPreview, navigate, stopAllPlayback]);

  const handleGoToWelcome = useCallback(() => {
    stopAllPlayback();
    navigate('/welcome');
  }, [navigate, stopAllPlayback]);

  const handleSelectFable = (fable: AesopFable) => {
    selectFable(fable);
    setFableDrawerOpen(false);
  };

  const activeImageSrc = activeNode.imageSrc || activeFable.imageSrc;
  const chapterBadgeText = isMoralNode
    ? `Δίδαγμα ${chapterNumber}/${totalChapters}`
    : `Κεφ. ${chapterNumber}/${totalChapters}`;

  const highlightedTextProps = {
    tokens: storyTokens,
    candidateIds: highlightCandidateWordIds,
    activeWordIndex: wordResolution.activeWordIndex,
    spokenThroughIndex: wordResolution.spokenThroughIndex,
    inPromptOrOutro: wordResolution.inPromptOrOutro,
    activeWordRef,
    onVocabWordClick: playback.handleStoryWordClick,
    onSeekToWord: playback.handleSeekToWord,
  };

  return (
    <div
      className="relative flex h-[100dvh] w-full flex-col overflow-hidden pt-[env(safe-area-inset-top)] text-[#F8FAFC]"
      style={{
        background: 'radial-gradient(ellipse at 50% 8%, #1B3670 0%, #0D1B3E 58%, #071026 100%)',
      }}
    >
      <StorySkyBackdrop />

      <StoryHeader
        navHidden={navHidden}
        guestPreview={guestPreview}
        isPlaying={isPlaying}
        duration={duration}
        progressPercent={progressPercent}
        fablesCount={fables.length}
        autoPlay={autoPlay}
        sleepTimerOption={sleepTimerOption}
        sleepRemainingSeconds={sleepRemainingSeconds}
        onBackHome={handleBackHome}
        onGoToWelcome={handleGoToWelcome}
        onTogglePlay={playback.handleTogglePlay}
        onToggleAutoPlay={playback.handleToggleAutoPlay}
        onCycleSleepTimer={playback.handleCycleSleepTimer}
        onOpenFableDrawer={() => setFableDrawerOpen(true)}
        onSetNavHidden={setNavHidden}
      />

      <main
        className={`relative z-10 min-h-0 flex-1 overflow-hidden ${
          navHidden
            ? 'px-1.5 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] sm:px-2.5 sm:pt-2 sm:pb-[max(0.5rem,env(safe-area-inset-bottom))]'
            : 'px-2 py-1.5 sm:px-3 sm:py-2 md:px-5 md:py-2.5'
        }`}
      >
        <div className="mx-auto flex h-full w-full max-w-[1344px] flex-col gap-3 xl:grid xl:grid-cols-12 xl:gap-4">
          <section
            aria-label="Story Stage"
            className="myth-book-spread min-h-0 flex-1 overflow-hidden rounded-[22px] border-[2.5px] border-olympus-gold bg-[#14254E] sm:rounded-[26px] sm:border-[3px] min-[700px]:max-lg:p-2 [@media(orientation:landscape)_and_(max-height:540px)]:p-2 [@media(horizontal-viewport-segments:2)]:p-2 xl:col-span-8"
          >
            <StoryStageMedia
              activeFable={activeFable}
              activeImageSrc={activeImageSrc}
              activeHotspots={activeHotspots}
              discoveredSet={discoveredSetForActiveFable}
              readPromptWordId={activeNode.readPromptWordId}
              chapterNumber={chapterNumber}
              totalChapters={totalChapters}
              chapterBadgeText={chapterBadgeText}
              navHidden={navHidden}
              progressPercent={progressPercent}
              visibleCallout={visibleCallout}
              onHotspotClick={playback.handleHotspotClick}
              onReplayCalloutWord={playback.handleReplayCalloutWord}
              onDismissCallout={playback.dismissWordCallout}
            />

            <StoryReaderView
              activeFable={activeFable}
              activeNode={activeNode}
              activeChild={activeChild}
              guestPreview={guestPreview}
              navHidden={navHidden}
              chapterNumber={chapterNumber}
              totalChapters={totalChapters}
              chapterBadgeText={chapterBadgeText}
              isMoralNode={isMoralNode}
              nodeHistoryLength={nodeHistory.length}
              chapterWords={chapterWords}
              discoveredSet={discoveredSetForActiveFable}
              discoveredHotspotCount={discoveredHotspotCount}
              totalHotspotWordsCount={uniqueFableHotspotWords.length}
              highlightedTextProps={highlightedTextProps}
              onChooseBranch={playback.handleChooseBranch}
              onPreviousChapter={playback.handlePreviousChapter}
              onNextChapter={playback.handleNextChapter}
              onReplayIntro={playback.handleReplayIntro}
              onGoToWelcome={handleGoToWelcome}
              onNextFable={playback.handleNextFable}
              onReadingPromptClick={playback.handleReadingPromptClick}
              onWordChipActivated={playback.handleWordChipActivated}
              onWordStripCapture={playback.handleWordStripCapture}
            />
          </section>

          <StoryLibraryDesktopShelf
            fables={fables}
            activeFableId={activeFable.id}
            completedStoriesInSession={completedStoriesInSession}
            discoveredWordsByFable={discoveredWordsByFable}
            guestPreview={guestPreview}
            onSelectFable={handleSelectFable}
            onGoToWelcome={handleGoToWelcome}
          />
        </div>
      </main>

      {!navHidden ? (
        <StoryPlayerFooter
          isPlaying={isPlaying}
          chapterBadgeText={chapterBadgeText}
          displayTime={displayTime}
          duration={duration}
          progressPercent={progressPercent}
          soundMuted={soundMuted}
          onTogglePlay={playback.handleTogglePlay}
          onSeek={playback.handleSeek}
          onToggleMute={playback.handleToggleMute}
          onDimScreen={() => setScreenDimmed(true)}
        />
      ) : null}

      <StoryLibraryModal
        open={fableDrawerOpen}
        fables={fables}
        activeFableId={activeFable.id}
        completedStoriesInSession={completedStoriesInSession}
        discoveredWordsByFable={discoveredWordsByFable}
        onClose={() => setFableDrawerOpen(false)}
        onSelectFable={handleSelectFable}
      />

      {screenDimmed ? (
        <StoryDimOverlay
          activeFable={activeFable}
          isPlaying={isPlaying}
          onBrighten={() => setScreenDimmed(false)}
        />
      ) : null}
    </div>
  );
}
