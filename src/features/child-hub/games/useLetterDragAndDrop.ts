import { useCallback, useEffect, useRef, useState } from 'react';
import type { LetterTile } from '../../../core/miniGamesEngine';

const DRAG_THRESHOLD_PX = 8;
const DROP_ZONE_PADDING_PX = 28;

export interface ActiveLetterDrag {
  source: 'tile' | 'slot';
  tile: LetterTile;
  tileIdx?: number;
  slotIdx?: number;
  variantClass: string;
  pointerId: number;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  width: number;
  height: number;
  isDragging: boolean;
  isOverDropZone: boolean;
  targetSlotIdx: number | null;
}

export interface UseLetterDragAndDropParams {
  disabled: boolean;
  slots: readonly (LetterTile | null)[];
  inFlightSlotIndices: ReadonlySet<number>;
  slotBoxRef: React.RefObject<HTMLDivElement | null>;
  slotRefs: React.RefObject<(HTMLButtonElement | null)[]>;
  onTapLetter: (letter: string) => void;
  onDropTileToSlot: (tile: LetterTile, targetSlotIdx: number) => void;
  onMoveSlotToSlot: (fromSlotIdx: number, toSlotIdx: number) => void;
  onRemoveFromSlot: (slotIdx: number) => void;
}

function isPointInsideRect(x: number, y: number, rect: DOMRect, padding = 0): boolean {
  return (
    x >= rect.left - padding &&
    x <= rect.right + padding &&
    y >= rect.top - padding &&
    y <= rect.bottom + padding
  );
}

/**
 * Resolves the best drop slot inside the generous word-slots drop zone.
 * Prioritizes the next available empty slot by default so young children
 * can drop letters anywhere in the word box in order, while still allowing
 * an explicit drop directly onto a specific empty slot.
 */
export function resolveDropTarget(params: {
  clientX: number;
  clientY: number;
  slots: readonly (LetterTile | null)[];
  inFlightSlotIndices: ReadonlySet<number>;
  slotBoxRect: DOMRect | null;
  slotRects: readonly (DOMRect | null)[];
  excludeSlotIdx?: number;
}): { isOverDropZone: boolean; targetSlotIdx: number | null } {
  const {
    clientX,
    clientY,
    slots,
    inFlightSlotIndices,
    slotBoxRect,
    slotRects,
    excludeSlotIdx,
  } = params;

  if (!slotBoxRect) {
    return { isOverDropZone: false, targetSlotIdx: null };
  }

  const hasGeometry = slotBoxRect.width > 0 || slotBoxRect.height > 0;
  if (!hasGeometry || !isPointInsideRect(clientX, clientY, slotBoxRect, DROP_ZONE_PADDING_PX)) {
    return { isOverDropZone: false, targetSlotIdx: null };
  }

  const isSlotAvailable = (idx: number): boolean =>
    idx !== excludeSlotIdx && slots[idx] === null && !inFlightSlotIndices.has(idx);

  // Next available empty slot takes priority if pointer is over the general zone
  // or over an already-filled slot; if directly hovering a specific empty slot, use it.
  const nextEmptyIdx = slots.findIndex((_, idx) => isSlotAvailable(idx));
  if (nextEmptyIdx === -1) {
    return { isOverDropZone: true, targetSlotIdx: null };
  }

  for (let i = 0; i < slotRects.length; i += 1) {
    const rect = slotRects[i];
    if (rect && isSlotAvailable(i) && isPointInsideRect(clientX, clientY, rect, 6)) {
      return { isOverDropZone: true, targetSlotIdx: i };
    }
  }

  return { isOverDropZone: true, targetSlotIdx: nextEmptyIdx };
}

export function useLetterDragAndDrop({
  disabled,
  slots,
  inFlightSlotIndices,
  slotBoxRef,
  slotRefs,
  onTapLetter,
  onDropTileToSlot,
  onMoveSlotToSlot,
  onRemoveFromSlot,
}: UseLetterDragAndDropParams) {
  const [activeDrag, setActiveDrag] = useState<ActiveLetterDrag | null>(null);
  const dragRef = useRef<ActiveLetterDrag | null>(null);
  const callbacksRef = useRef({
    slots,
    inFlightSlotIndices,
    onTapLetter,
    onDropTileToSlot,
    onMoveSlotToSlot,
    onRemoveFromSlot,
  });

  useEffect(() => {
    callbacksRef.current = {
      slots,
      inFlightSlotIndices,
      onTapLetter,
      onDropTileToSlot,
      onMoveSlotToSlot,
      onRemoveFromSlot,
    };
  }, [slots, inFlightSlotIndices, onTapLetter, onDropTileToSlot, onMoveSlotToSlot, onRemoveFromSlot]);

  const cancelDrag = useCallback(() => {
    dragRef.current = null;
    setActiveDrag(null);
  }, []);

  useEffect(() => {
    if (disabled && dragRef.current) {
      cancelDrag();
    }
  }, [disabled, cancelDrag]);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const current = dragRef.current;
      if (!current || e.pointerId !== current.pointerId) return;

      const dx = e.clientX - current.startX;
      const dy = e.clientY - current.startY;
      const movedEnough = current.isDragging || Math.hypot(dx, dy) >= DRAG_THRESHOLD_PX;

      if (!movedEnough) return;

      const { slots: curSlots, inFlightSlotIndices: curInFlight } = callbacksRef.current;
      const slotBoxRect = slotBoxRef.current?.getBoundingClientRect() ?? null;
      const slotRects = curSlots.map((_, idx) => slotRefs.current?.[idx]?.getBoundingClientRect() ?? null);

      const { isOverDropZone, targetSlotIdx } = resolveDropTarget({
        clientX: e.clientX,
        clientY: e.clientY,
        slots: curSlots,
        inFlightSlotIndices: curInFlight,
        slotBoxRect,
        slotRects,
        excludeSlotIdx: current.source === 'slot' ? current.slotIdx : undefined,
      });

      const updated: ActiveLetterDrag = {
        ...current,
        currentX: e.clientX,
        currentY: e.clientY,
        isDragging: true,
        isOverDropZone,
        targetSlotIdx,
      };
      dragRef.current = updated;
      setActiveDrag(updated);
    };

    const handlePointerUp = (e: PointerEvent) => {
      const current = dragRef.current;
      if (!current || e.pointerId !== current.pointerId) return;

      dragRef.current = null;
      setActiveDrag(null);

      const cb = callbacksRef.current;
      if (!current.isDragging) {
        cb.onTapLetter(current.tile.letter);
        return;
      }

      const slotBoxRect = slotBoxRef.current?.getBoundingClientRect() ?? null;
      const slotRects = cb.slots.map((_, idx) => slotRefs.current?.[idx]?.getBoundingClientRect() ?? null);
      const { isOverDropZone, targetSlotIdx } = resolveDropTarget({
        clientX: e.clientX,
        clientY: e.clientY,
        slots: cb.slots,
        inFlightSlotIndices: cb.inFlightSlotIndices,
        slotBoxRect,
        slotRects,
        excludeSlotIdx: current.source === 'slot' ? current.slotIdx : undefined,
      });

      if (current.source === 'tile') {
        if (isOverDropZone && targetSlotIdx !== null) {
          cb.onDropTileToSlot(current.tile, targetSlotIdx);
        }
      } else if (current.slotIdx !== undefined) {
        if (!isOverDropZone) {
          cb.onRemoveFromSlot(current.slotIdx);
        } else if (targetSlotIdx !== null && targetSlotIdx !== current.slotIdx) {
          cb.onMoveSlotToSlot(current.slotIdx, targetSlotIdx);
        }
      }
    };

    const handlePointerCancel = (e: PointerEvent) => {
      const current = dragRef.current;
      if (!current || e.pointerId !== current.pointerId) return;
      cancelDrag();
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerCancel);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerCancel);
    };
  }, [slotBoxRef, slotRefs, cancelDrag]);

  const startTilePointerDown = useCallback(
    (
      e: React.PointerEvent<HTMLButtonElement>,
      tile: LetterTile,
      tileIdx: number,
      variantClass: string,
    ) => {
      if (disabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const next: ActiveLetterDrag = {
        source: 'tile',
        tile,
        tileIdx,
        variantClass,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        currentX: e.clientX,
        currentY: e.clientY,
        width: rect.width || 56,
        height: rect.height || 56,
        isDragging: false,
        isOverDropZone: false,
        targetSlotIdx: null,
      };
      dragRef.current = next;
    },
    [disabled],
  );

  const startSlotPointerDown = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>, tile: LetterTile, slotIdx: number) => {
      if (disabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const next: ActiveLetterDrag = {
        source: 'slot',
        tile,
        slotIdx,
        variantClass: 'myth-btn-white',
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        currentX: e.clientX,
        currentY: e.clientY,
        width: rect.width || 56,
        height: rect.height || 56,
        isDragging: false,
        isOverDropZone: true,
        targetSlotIdx: null,
      };
      dragRef.current = next;
    },
    [disabled],
  );

  return {
    activeDrag,
    startTilePointerDown,
    startSlotPointerDown,
    cancelDrag,
  };
}
