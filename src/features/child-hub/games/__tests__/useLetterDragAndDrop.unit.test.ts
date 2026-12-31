// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { LetterTile } from '../../../../core/miniGamesEngine';
import { resolveDropTarget, useLetterDragAndDrop } from '../useLetterDragAndDrop';

function makeRect(left: number, top: number, width: number, height: number): DOMRect {
  return {
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    x: left,
    y: top,
    toJSON: () => ({}),
  };
}

const tileA: LetterTile = { tileId: 't0', letter: 'α' };
const tileB: LetterTile = { tileId: 't1', letter: 'β' };

describe('resolveDropTarget', () => {
  const boxRect = makeRect(100, 100, 300, 100);
  const slot0Rect = makeRect(120, 120, 50, 50);
  const slot1Rect = makeRect(190, 120, 50, 50);
  const slot2Rect = makeRect(260, 120, 50, 50);

  it('returns not over drop zone when boxRect is missing, empty, or pointer is outside generous padding', () => {
    expect(
      resolveDropTarget({
        clientX: 150,
        clientY: 150,
        slots: [null, null],
        inFlightSlotIndices: new Set(),
        slotBoxRect: null,
        slotRects: [],
      }),
    ).toEqual({ isOverDropZone: false, targetSlotIdx: null });

    expect(
      resolveDropTarget({
        clientX: 150,
        clientY: 150,
        slots: [null, null],
        inFlightSlotIndices: new Set(),
        slotBoxRect: makeRect(0, 0, 0, 0),
        slotRects: [],
      }),
    ).toEqual({ isOverDropZone: false, targetSlotIdx: null });

    expect(
      resolveDropTarget({
        clientX: 10,
        clientY: 10,
        slots: [null, null],
        inFlightSlotIndices: new Set(),
        slotBoxRect: boxRect,
        slotRects: [slot0Rect, slot1Rect],
      }),
    ).toEqual({ isOverDropZone: false, targetSlotIdx: null });
  });

  it('prioritizes the next available empty slot inside the generous drop zone and allows direct empty slot hover', () => {
    // Dropped in generous margin (20px above box top) -> snaps to slot 0 (next available)
    expect(
      resolveDropTarget({
        clientX: 150,
        clientY: 80,
        slots: [null, null, null],
        inFlightSlotIndices: new Set(),
        slotBoxRect: boxRect,
        slotRects: [slot0Rect, slot1Rect, slot2Rect],
      }),
    ).toEqual({ isOverDropZone: true, targetSlotIdx: 0 });

    // Slot 0 filled, dropped over filled slot 0 -> snaps to next empty slot (slot 1)
    expect(
      resolveDropTarget({
        clientX: 140,
        clientY: 140,
        slots: [tileA, null, null],
        inFlightSlotIndices: new Set(),
        slotBoxRect: boxRect,
        slotRects: [slot0Rect, slot1Rect, slot2Rect],
      }),
    ).toEqual({ isOverDropZone: true, targetSlotIdx: 1 });

    // Directly hovering empty slot 2 -> targets slot 2
    expect(
      resolveDropTarget({
        clientX: 280,
        clientY: 140,
        slots: [tileA, null, null],
        inFlightSlotIndices: new Set(),
        slotBoxRect: boxRect,
        slotRects: [slot0Rect, slot1Rect, slot2Rect],
      }),
    ).toEqual({ isOverDropZone: true, targetSlotIdx: 2 });

    // All slots full -> isOverDropZone true, targetSlotIdx null
    expect(
      resolveDropTarget({
        clientX: 140,
        clientY: 140,
        slots: [tileA, tileB],
        inFlightSlotIndices: new Set(),
        slotBoxRect: boxRect,
        slotRects: [slot0Rect, slot1Rect],
      }),
    ).toEqual({ isOverDropZone: true, targetSlotIdx: null });
  });
});

describe('useLetterDragAndDrop', () => {
  function setup(slots: (LetterTile | null)[], disabled = false) {
    const slotBoxEl = document.createElement('div');
    slotBoxEl.getBoundingClientRect = () => makeRect(100, 100, 300, 100);
    const slot0El = document.createElement('button');
    slot0El.getBoundingClientRect = () => makeRect(120, 120, 50, 50);
    const slot1El = document.createElement('button');
    slot1El.getBoundingClientRect = () => makeRect(190, 120, 50, 50);

    const onTapLetter = vi.fn<(letter: string) => void>();
    const onDropTileToSlot = vi.fn<(tile: LetterTile, idx: number) => void>();
    const onMoveSlotToSlot = vi.fn<(from: number, to: number) => void>();
    const onRemoveFromSlot = vi.fn<(slotIdx: number) => void>();

    const hook = renderHook(
      ({ isDisabled }) =>
        useLetterDragAndDrop({
          disabled: isDisabled,
          slots,
          inFlightSlotIndices: new Set(),
          slotBoxRef: { current: slotBoxEl },
          slotRefs: { current: [slot0El, slot1El] },
          onTapLetter,
          onDropTileToSlot,
          onMoveSlotToSlot,
          onRemoveFromSlot,
        }),
      { initialProps: { isDisabled: disabled } },
    );

    return { hook, onTapLetter, onDropTileToSlot, onMoveSlotToSlot, onRemoveFromSlot };
  }

  function fakePointerDownEvent(x: number, y: number, pointerId = 1) {
    return {
      pointerId,
      pointerType: 'touch',
      button: 0,
      clientX: x,
      clientY: y,
      currentTarget: { getBoundingClientRect: () => makeRect(x - 20, y - 20, 48, 48) },
    } as unknown as React.PointerEvent<HTMLButtonElement>;
  }

  it('plays sound on tap without placing or removing letters', () => {
    const { hook, onTapLetter, onDropTileToSlot } = setup([null, null]);

    act(() => {
      hook.result.current.startTilePointerDown(fakePointerDownEvent(150, 300), tileA, 0, 'myth-btn-cobalt');
      window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, clientX: 152, clientY: 301 }));
    });

    expect(onTapLetter).toHaveBeenCalledWith('α');
    expect(onDropTileToSlot).not.toHaveBeenCalled();
  });

  it('drags a tray tile into the generous drop zone and places it into the next empty slot', () => {
    const { hook, onDropTileToSlot, onTapLetter } = setup([null, null]);

    act(() => {
      hook.result.current.startTilePointerDown(fakePointerDownEvent(150, 300), tileA, 0, 'myth-btn-cobalt');
      window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, clientX: 150, clientY: 130 }));
    });

    expect(hook.result.current.activeDrag?.isDragging).toBe(true);
    expect(hook.result.current.activeDrag?.targetSlotIdx).toBe(0);

    act(() => {
      window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, clientX: 150, clientY: 130 }));
    });

    expect(onDropTileToSlot).toHaveBeenCalledWith(tileA, 0);
    expect(onTapLetter).not.toHaveBeenCalled();
    expect(hook.result.current.activeDrag).toBeNull();
  });

  it('drags a placed letter out of the drop zone to remove it, or into another empty slot to move it', () => {
    const { hook, onRemoveFromSlot, onMoveSlotToSlot } = setup([tileA, null]);

    // Drag outside -> removes
    act(() => {
      hook.result.current.startSlotPointerDown(fakePointerDownEvent(140, 140, 2), tileA, 0);
      window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 2, clientX: 140, clientY: 320 }));
      window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 2, clientX: 140, clientY: 320 }));
    });
    expect(onRemoveFromSlot).toHaveBeenCalledWith(0);

    // Drag onto slot 1 -> moves
    act(() => {
      hook.result.current.startSlotPointerDown(fakePointerDownEvent(140, 140, 3), tileA, 0);
      window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 3, clientX: 210, clientY: 140 }));
      window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 3, clientX: 210, clientY: 140 }));
    });
    expect(onMoveSlotToSlot).toHaveBeenCalledWith(0, 1);
  });

  it('cancels drag on pointercancel or when disabled changes to true', () => {
    const { hook } = setup([null, null]);

    act(() => {
      hook.result.current.startTilePointerDown(fakePointerDownEvent(150, 300, 4), tileA, 0, 'myth-btn-cobalt');
      window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 4, clientX: 150, clientY: 200 }));
    });
    expect(hook.result.current.activeDrag?.isDragging).toBe(true);

    act(() => {
      window.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 4 }));
    });
    expect(hook.result.current.activeDrag).toBeNull();

    act(() => {
      hook.result.current.startTilePointerDown(fakePointerDownEvent(150, 300, 5), tileA, 0, 'myth-btn-cobalt');
      window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 5, clientX: 150, clientY: 200 }));
    });
    hook.rerender({ isDisabled: true });
    expect(hook.result.current.activeDrag).toBeNull();
  });
});
