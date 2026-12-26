import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { LetterTile } from '../../../core/miniGamesEngine';

export const LETTER_FLIGHT_DURATION_MS = 1000;

export interface FlyingLetter {
  id: string;
  tile: LetterTile;
  targetSlotIdx: number;
  variantClass: string;
  fromX: number;
  fromY: number;
  fromW: number;
  fromH: number;
  toX: number;
  toY: number;
  toW: number;
  toH: number;
  launched: boolean;
}

export function useFlyingLetters() {
  const [flyingLetters, setFlyingLetters] = useState<FlyingLetter[]>([]);
  const flightTimersRef = useRef<number[]>([]);
  const flightRafsRef = useRef<number[]>([]);

  const clearInFlightAnimations = useCallback(() => {
    for (const id of flightTimersRef.current) {
      window.clearTimeout(id);
    }
    flightTimersRef.current = [];
    for (const id of flightRafsRef.current) {
      window.cancelAnimationFrame(id);
    }
    flightRafsRef.current = [];
    setFlyingLetters([]);
  }, []);

  useEffect(() => {
    return () => clearInFlightAnimations();
  }, [clearInFlightAnimations]);

  const inFlightTileIds = useMemo(
    () => new Set(flyingLetters.map((f) => f.tile.tileId)),
    [flyingLetters],
  );

  const inFlightSlotIndices = useMemo(
    () => new Set(flyingLetters.map((f) => f.targetSlotIdx)),
    [flyingLetters],
  );

  const startLetterFlight = useCallback(
    (params: {
      tile: LetterTile;
      targetSlotIdx: number;
      variantClass: string;
      sourceEl: HTMLElement | null | undefined;
      targetEl: HTMLElement | null | undefined;
      onLand: () => void;
    }) => {
      const { tile, targetSlotIdx, variantClass, sourceEl, targetEl, onLand } = params;
      const sourceRect = sourceEl?.getBoundingClientRect();
      const targetRect = targetEl?.getBoundingClientRect();
      const hasMeasurableGeometry =
        Boolean(sourceRect && targetRect) &&
        (sourceRect!.width > 0 || targetRect!.width > 0);

      const flightId = `${tile.tileId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

      if (hasMeasurableGeometry && sourceRect && targetRect) {
        setFlyingLetters((prev) => [
          ...prev,
          {
            id: flightId,
            tile,
            targetSlotIdx,
            variantClass,
            fromX: sourceRect.left,
            fromY: sourceRect.top,
            fromW: sourceRect.width,
            fromH: sourceRect.height,
            toX: targetRect.left,
            toY: targetRect.top,
            toW: targetRect.width,
            toH: targetRect.height,
            launched: false,
          },
        ]);

        const raf1 = window.requestAnimationFrame(() => {
          const raf2 = window.requestAnimationFrame(() => {
            setFlyingLetters((prev) =>
              prev.map((item) => (item.id === flightId ? { ...item, launched: true } : item)),
            );
          });
          flightRafsRef.current.push(raf2);
        });
        flightRafsRef.current.push(raf1);
      } else {
        setFlyingLetters((prev) => [
          ...prev,
          {
            id: flightId,
            tile,
            targetSlotIdx,
            variantClass,
            fromX: 0,
            fromY: 0,
            fromW: 48,
            fromH: 48,
            toX: 0,
            toY: 0,
            toW: 48,
            toH: 48,
            launched: true,
          },
        ]);
      }

      const landTimer = window.setTimeout(() => {
        setFlyingLetters((prev) => prev.filter((item) => item.id !== flightId));
        onLand();
      }, LETTER_FLIGHT_DURATION_MS);

      flightTimersRef.current.push(landTimer);
    },
    [],
  );

  return {
    flyingLetters,
    inFlightTileIds,
    inFlightSlotIndices,
    startLetterFlight,
    clearInFlightAnimations,
  };
}

export function FlyingLetterOverlay({ flyingLetters }: { flyingLetters: readonly FlyingLetter[] }) {
  return (
    <>
      {flyingLetters.map((flight) => {
        const dx = flight.launched ? flight.toX - flight.fromX : 0;
        const dy = flight.launched ? flight.toY - flight.fromY : 0;
        return (
          <div
            key={flight.id}
            aria-hidden="true"
            data-testid="flying-letter-tile"
            style={{
              position: 'fixed',
              left: `${flight.fromX}px`,
              top: `${flight.fromY}px`,
              width: `${flight.launched ? flight.toW : flight.fromW}px`,
              height: `${flight.launched ? flight.toH : flight.fromH}px`,
              transform: `translate3d(${dx}px, ${dy}px, 0) scale(${flight.launched ? 1 : 1.08})`,
              transition: `transform ${LETTER_FLIGHT_DURATION_MS}ms cubic-bezier(0.22, 1, 0.36, 1), width ${LETTER_FLIGHT_DURATION_MS}ms ease, height ${LETTER_FLIGHT_DURATION_MS}ms ease`,
              zIndex: 60,
              pointerEvents: 'none',
            }}
            className={`flex items-center justify-center rounded-2xl text-xl font-black shadow-lg sm:text-2xl ${flight.variantClass}`}
          >
            {flight.tile.letter}
          </div>
        );
      })}
    </>
  );
}
