// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const stubs = vi.hoisted(() => ({
  BilingualLabel: () => null,
  GreekWordChip: () => null,
  MythBadge: () => null,
  MythButton: () => null,
  MythCard: () => null,
  MythToggle: () => null,
  MythAvatar: () => null,
  MythCrest: () => null,
  getCompanionLabel: () => 'companion',
  getCompanionLabelEl: () => 'σύντροφος',
  getWearableLabel: () => 'wearable',
  MythModal: () => null,
  ParentGateModal: () => null,
}));

vi.mock('../primitives/MythControls', () => ({
  BilingualLabel: stubs.BilingualLabel,
  GreekWordChip: stubs.GreekWordChip,
  MythBadge: stubs.MythBadge,
  MythButton: stubs.MythButton,
  MythCard: stubs.MythCard,
  MythToggle: stubs.MythToggle,
}));

vi.mock('../primitives/MythAvatar', () => ({
  MythAvatar: stubs.MythAvatar,
  MythCrest: stubs.MythCrest,
  getCompanionLabel: stubs.getCompanionLabel,
  getCompanionLabelEl: stubs.getCompanionLabelEl,
  getWearableLabel: stubs.getWearableLabel,
}));

vi.mock('../primitives/MythModal', () => ({
  MythModal: stubs.MythModal,
}));

vi.mock('../primitives/ParentGateModal', () => ({
  ParentGateModal: stubs.ParentGateModal,
}));

import {
  BilingualLabel,
  GreekWordChip,
  MythAvatar,
  MythBadge,
  MythButton,
  MythCard,
  MythCrest,
  MythModal,
  MythToggle,
  ParentGateModal,
  getCompanionLabel,
  getCompanionLabelEl,
  getWearableLabel,
} from '../MythPrimitives';

describe('MythPrimitives barrel exports', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('re-exports every primitive component and helper from its dedicated module', () => {
    expect(BilingualLabel).toBe(stubs.BilingualLabel);
    expect(GreekWordChip).toBe(stubs.GreekWordChip);
    expect(MythBadge).toBe(stubs.MythBadge);
    expect(MythButton).toBe(stubs.MythButton);
    expect(MythCard).toBe(stubs.MythCard);
    expect(MythToggle).toBe(stubs.MythToggle);
    expect(MythAvatar).toBe(stubs.MythAvatar);
    expect(MythCrest).toBe(stubs.MythCrest);
    expect(getCompanionLabel).toBe(stubs.getCompanionLabel);
    expect(getCompanionLabelEl).toBe(stubs.getCompanionLabelEl);
    expect(getWearableLabel).toBe(stubs.getWearableLabel);
    expect(MythModal).toBe(stubs.MythModal);
    expect(ParentGateModal).toBe(stubs.ParentGateModal);
  });
});
