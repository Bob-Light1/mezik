import type { ReactNode } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import messages from '@/i18n/messages/en.json';
import { UserMenu } from './UserMenu';

// jest hoists these above the imports; names prefixed with `mock` are allowed
// inside the (SWC-hoisted) factory bodies.
const mockMutate = jest.fn();
const mockUseCurrentUser = jest.fn(() => ({
  data: { displayName: 'Ada', username: 'ada', avatarUrl: null },
}));
const mockUseLogout = jest.fn(() => ({ mutate: mockMutate, isPending: false }));
const mockUseIsAdmin = jest.fn(() => false);

jest.mock('../../lib/hooks/useAuth', () => ({
  useCurrentUser: () => mockUseCurrentUser(),
  useLogout: () => mockUseLogout(),
}));
jest.mock('../../lib/hooks/useAdmin', () => ({
  useIsAdmin: () => mockUseIsAdmin(),
}));
jest.mock('../../i18n/navigation', () => ({
  Link: ({
    href,
    children,
    ...rest
  }: { href: string; children: ReactNode } & Record<string, unknown>) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

function renderMenu() {
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <UserMenu />
    </NextIntlClientProvider>,
  );
}

const openMenu = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole('button', { name: 'Account' }));
};

describe('UserMenu', () => {
  beforeEach(() => {
    mockUseIsAdmin.mockReturnValue(false);
  });

  it('keeps the menu items hidden until the trigger is clicked', () => {
    renderMenu();
    expect(screen.queryByRole('menuitem', { name: 'Settings' })).not.toBeInTheDocument();
  });

  it('reveals Settings but not Admin for a non-admin user', async () => {
    const user = userEvent.setup();
    renderMenu();

    await openMenu(user);

    // findBy* awaits the open-state update inside act().
    expect(await screen.findByRole('menuitem', { name: 'Settings' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Admin' })).not.toBeInTheDocument();
  });

  it('reveals the Admin link only when the user is an admin', async () => {
    mockUseIsAdmin.mockReturnValue(true);
    const user = userEvent.setup();
    renderMenu();

    await openMenu(user);

    expect(await screen.findByRole('menuitem', { name: 'Admin' })).toBeInTheDocument();
  });

  it('triggers logout when the action is selected', async () => {
    const user = userEvent.setup();
    renderMenu();

    await openMenu(user);
    await user.click(await screen.findByRole('menuitem', { name: 'Sign out' }));

    await waitFor(() => expect(mockMutate).toHaveBeenCalledTimes(1));
  });
});
