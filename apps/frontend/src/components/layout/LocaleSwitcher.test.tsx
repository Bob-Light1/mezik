import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import messages from '@/i18n/messages/en.json';
import { LocaleSwitcher } from './LocaleSwitcher';

const mockReplace = jest.fn();

jest.mock('../../i18n/navigation', () => ({
  usePathname: () => '/artists',
  useRouter: () => ({ replace: mockReplace }),
}));

function renderSwitcher() {
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <LocaleSwitcher />
    </NextIntlClientProvider>,
  );
}

describe('LocaleSwitcher', () => {
  it('reflects the active locale', () => {
    renderSwitcher();
    expect(screen.getByRole('combobox', { name: 'Language' })).toHaveValue('en');
  });

  it('navigates to the same route under the chosen locale', async () => {
    const user = userEvent.setup();
    renderSwitcher();

    await user.selectOptions(screen.getByRole('combobox', { name: 'Language' }), 'fr');

    // waitFor flushes the pending transition update inside act().
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/artists', { locale: 'fr' }));
  });
});
