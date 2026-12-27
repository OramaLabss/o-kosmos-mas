// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GreekAudioId } from '../../../../core/greekAudioCatalog';

const playGreekAudioMock = vi.fn<(id: GreekAudioId) => void>();

vi.mock('../../../../services/mythAudio', () => ({
  playGreekAudio: (id: GreekAudioId) => playGreekAudioMock(id),
}));

import {
  MythAvatar,
  MythCrest,
  getCompanionLabel,
  getCompanionLabelEl,
  getWearableLabel,
} from '../MythAvatar';

describe('MythAvatar metadata helpers', () => {
  it('returns English labels for every wearable', () => {
    expect(getWearableLabel('laurel_wreath')).toBe('Laurel Wreath');
    expect(getWearableLabel('hermes_cap')).toBe('Hermes Cap');
    expect(getWearableLabel('sun_crown')).toBe('Helios Crown');
    expect(getWearableLabel('aegean_cap')).toBe('Aegean Sailor');
  });

  it('returns English and Greek labels for every companion', () => {
    expect(getCompanionLabel('athena_owl')).toBe('Athena Owl');
    expect(getCompanionLabel('baby_pegasus')).toBe('Baby Pegasus');
    expect(getCompanionLabel('aegean_dolphin')).toBe('Aegean Dolphin');
    expect(getCompanionLabel('golden_griffin')).toBe('Golden Owl');

    expect(getCompanionLabelEl('athena_owl')).toBe('Κουκουβάγια');
    expect(getCompanionLabelEl('baby_pegasus')).toBe('Πήγασος');
    expect(getCompanionLabelEl('aegean_dolphin')).toBe('Δελφίνι');
    expect(getCompanionLabelEl('golden_griffin')).toBe('Κουκουβάγια');
  });
});

describe('MythAvatar', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it.each([
    ['Elena', 'sun_crown', 'athena_owl', '/images/mythiko/elena.png'],
    ['Ελένη', 'aegean_cap', 'athena_owl', '/images/mythiko/elena.png'],
    ['Nikos', 'sun_crown', 'aegean_dolphin', '/images/mythiko/nikos.png'],
    ['Νίκος', 'aegean_cap', 'baby_pegasus', '/images/mythiko/nikos.png'],
    ['Maria', 'laurel_wreath', 'athena_owl', '/images/mythiko/elena.png'],
    ['Spiros', 'hermes_cap', 'athena_owl', '/images/mythiko/nikos.png'],
    ['Zoe', 'sun_crown', 'aegean_dolphin', '/images/mythiko/dolphin.png'],
  ] as const)('selects expected avatar image for %s / %s / %s', (name, wearable, companion, expectedSrc) => {
    render(<MythAvatar name={name} wearable={wearable} companion={companion} />);
    expect(screen.getByRole('img', { name })).toHaveAttribute('src', expectedSrc);
  });

  it('renders companion badge across sm, md, and lg sizes', () => {
    const { rerender } = render(
      <MythAvatar name="Elena" wearable="laurel_wreath" companion="athena_owl" size="sm" />,
    );
    expect(screen.getByLabelText('Elena (Δάφνινο Στεφάνι • Κουκουβάγια)')).toHaveClass('h-11', 'w-11');
    expect(screen.getByRole('img', { name: 'Athena Owl' })).toBeInTheDocument();

    rerender(<MythAvatar name="Elena" wearable="laurel_wreath" companion="athena_owl" size="md" />);
    expect(screen.getByLabelText('Elena (Δάφνινο Στεφάνι • Κουκουβάγια)')).toHaveClass('h-16', 'w-16');

    rerender(<MythAvatar name="Elena" wearable="laurel_wreath" companion="athena_owl" size="lg" />);
    expect(screen.getByLabelText('Elena (Δάφνινο Στεφάνι • Κουκουβάγια)')).toHaveClass('h-24', 'w-24');
  });

  it('uses companion art and hides corner badge when preferCompanionArt is true', () => {
    render(
      <MythAvatar
        name="Elena"
        wearable="laurel_wreath"
        companion="baby_pegasus"
        preferCompanionArt={true}
      />,
    );

    expect(screen.getByRole('img', { name: 'Elena' })).toHaveAttribute('src', '/images/mythiko/pegasus.png');
    expect(screen.queryByRole('img', { name: 'Baby Pegasus' })).not.toBeInTheDocument();
  });
});

describe('MythCrest', () => {
  beforeEach(() => {
    playGreekAudioMock.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders static light Greek-primary crest by default', () => {
    render(<MythCrest />);
    expect(screen.getByText('Μυθικό Χωριό')).toHaveClass('text-aegean-navy');
    expect(screen.getByText('Mythiko Chorio')).toHaveClass('text-aegean-cobalt');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('renders dark English-primary clickable crest and plays Greek audio on click', () => {
    render(<MythCrest dark={true} primary="en" clickable={true} />);
    expect(screen.getByText('Mythiko Chorio')).toHaveClass('text-cycladic-white');
    expect(screen.getByText('Μυθικό Χωριό')).toHaveClass('text-olympus-gold');

    fireEvent.click(screen.getByRole('button', { name: 'Hear Mythiko Chorio in Greek' }));
    expect(playGreekAudioMock).toHaveBeenCalledTimes(1);
    expect(playGreekAudioMock).toHaveBeenCalledWith('ui_mythiko_chorio');
  });
});
