// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { FormEvent, ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GreekWearable, MythicCompanion } from '../../../core/types';

vi.mock('lucide-react', () => ({
  Plus: () => <span data-testid="icon-plus" />,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythButton: ({
    children,
    type = 'button',
    disabled,
    onClick,
  }: {
    children: ReactNode;
    type?: 'button' | 'submit';
    disabled?: boolean;
    onClick?: () => void;
  }) => (
    <button type={type} disabled={disabled} onClick={onClick}>
      {children}
    </button>
  ),
}));

vi.mock('../parentPortalConstants', () => ({
  WEARABLE_OPTIONS: [
    { id: 'laurel_wreath', label: 'Laurel Wreath', labelEl: 'Δάφνινο Στεφάνι', emoji: '🌿' },
    { id: 'hermes_cap', label: 'Hermes Cap', labelEl: 'Καπέλο Ερμή', emoji: '🪽' },
  ],
  COMPANION_OPTIONS: [
    { id: 'athena_owl', label: 'Athena Owl', labelEl: 'Κουκουβάγια', emoji: '🦉' },
    { id: 'baby_pegasus', label: 'Baby Pegasus', labelEl: 'Πήγασος', emoji: '🦄' },
  ],
}));

import { AddChildFormFields, type AddChildFormFieldsProps } from '../AddChildFormFields';

function createProps(overrides: Partial<AddChildFormFieldsProps> = {}): AddChildFormFieldsProps {
  return {
    childName: 'Sophia',
    setChildName: vi.fn<(v: string) => void>(),
    childAge: 6,
    setChildAge: vi.fn<(v: number) => void>(),
    childWearable: 'laurel_wreath',
    setChildWearable: vi.fn<(v: GreekWearable) => void>(),
    childCompanion: 'athena_owl',
    setChildCompanion: vi.fn<(v: MythicCompanion) => void>(),
    childClassCode: '',
    setChildClassCode: vi.fn<(v: string) => void>(),
    pendingInviteCode: null,
    submitting: false,
    onSubmit: vi.fn<(e: FormEvent) => void>((e) => e.preventDefault()),
    ...overrides,
  };
}

describe('AddChildFormFields', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('updates name, age, wearable, companion, uppercased class code, and submits form', () => {
    const props = createProps();
    render(<AddChildFormFields {...props} />);

    fireEvent.change(screen.getByLabelText(/Child Name/i), { target: { value: 'Nikos' } });
    expect(props.setChildName).toHaveBeenCalledWith('Nikos');

    fireEvent.change(screen.getByLabelText(/Age \(4–12\)/i), { target: { value: '9' } });
    expect(props.setChildAge).toHaveBeenCalledWith(9);

    const laurelBtn = screen.getByRole('button', { name: /Laurel Wreath/i });
    const hermesBtn = screen.getByRole('button', { name: /Hermes Cap/i });
    expect(laurelBtn).toHaveClass('myth-btn-cobalt');
    expect(hermesBtn).toHaveClass('myth-btn-white');
    fireEvent.click(hermesBtn);
    expect(props.setChildWearable).toHaveBeenCalledWith('hermes_cap');

    const owlBtn = screen.getByRole('button', { name: /Athena Owl/i });
    const pegasusBtn = screen.getByRole('button', { name: /Baby Pegasus/i });
    expect(owlBtn).toHaveClass('myth-btn-gold');
    expect(pegasusBtn).toHaveClass('myth-btn-white');
    fireEvent.click(pegasusBtn);
    expect(props.setChildCompanion).toHaveBeenCalledWith('baby_pegasus');

    fireEvent.change(screen.getByLabelText(/Class or Invite Code/i), {
      target: { value: 'myt-4821' },
    });
    expect(props.setChildClassCode).toHaveBeenCalledWith('MYT-4821');

    expect(screen.queryByRole('button', { name: /Use /i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument();

    const submitBtn = screen.getByRole('button', { name: 'Create Child Profile' });
    expect(submitBtn).not.toBeDisabled();
    fireEvent.click(submitBtn);
    expect(props.onSubmit).toHaveBeenCalledTimes(1);
  });

  it('renders pending invite quick-fill, cancel button, and submitting disabled state', () => {
    const onCancel = vi.fn<() => void>();
    const props = createProps({
      pendingInviteCode: 'INV-9K2P',
      submitting: true,
      onCancel,
    });
    render(<AddChildFormFields {...props} />);

    fireEvent.click(screen.getByRole('button', { name: 'Use INV-9K2P' }));
    expect(props.setChildClassCode).toHaveBeenCalledWith('INV-9K2P');

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledTimes(1);

    const submitBtn = screen.getByRole('button', { name: 'Creating Profile...' });
    expect(submitBtn).toBeDisabled();
  });
});
