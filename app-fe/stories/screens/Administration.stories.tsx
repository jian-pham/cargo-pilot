import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, userEvent, waitFor } from 'storybook/test';
import { ADMINISTRATION, BACKUP } from './administration';
import { ok, refusal } from './data';
import { at, ScreenInShell } from './ScreenInShell';

const meta = { title: 'Administration', component: ScreenInShell, parameters: { ...at('ADM_ORG_OFC'), backend: ADMINISTRATION } } satisfies Meta<typeof ScreenInShell>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Offices: Story = {};
export const Office: Story = { parameters: at('ADM_ORG_OFC', { open: '2' }) };
export const OfficeInUse: Story = {
  parameters: {
    ...at('ADM_ORG_OFC', { open: '2' }),
    backend: { ...ADMINISTRATION, 'PUT /offices/2': refusal(409, 'officeInUse', 'This office still has active users (3). Move them to another office first.') },
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByTestId('action-edit'));
    await userEvent.click(await canvas.findByTestId('field-active'));
    await userEvent.click(canvas.getByTestId('action-submit'));
    await userEvent.click(await canvas.findByTestId('action-confirm'));
    await expect(await canvas.findByText(/still has active users/)).toBeVisible();
  },
};

export const PeopleOfAnOffice: Story = {
  parameters: at('ADM_ORG_OFC', { open: '2' }),
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByTestId('view-users'));
    await expect(await canvas.findByText('Paul Left')).toBeVisible();
  },
};

export const Users: Story = { parameters: at('ADM_ORG_USR') };
export const NewUser: Story = { parameters: at('ADM_ORG_USR', { open: 'new' }) };
export const User: Story = { parameters: at('ADM_ORG_USR', { open: '2' }) };
export const InactiveUser: Story = { parameters: at('ADM_ORG_USR', { open: '3' }) };
export const LinkShownOnce: Story = {
  parameters: at('ADM_ORG_USR', { open: '2' }),
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByTestId('action-password-link'));
    await userEvent.click(await screen.findByTestId('action-confirm'));
    await expect(await canvas.findByTestId('one-time-link')).toBeVisible();
  },
};

export const Roles: Story = { parameters: at('ADM_ORG_ROL') };
export const NewRole: Story = { parameters: at('ADM_ORG_ROL_new') };
export const Role: Story = { parameters: at('ADM_ORG_ROL_3') };
export const SystemRole: Story = { parameters: at('ADM_ORG_ROL_2') };

export const Options: Story = {
  parameters: at('ADM_SYS_OPT'),
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByTestId('screens-page-size'));
    await expect(await canvas.findByTestId('option-page-size-MDM_CMP_PTN')).toHaveTextContent('100');
    await expect(canvas.getByTestId('option-page-size-ADM_ORG_USR')).toHaveTextContent('As above (20)');
  },
};
export const OptionsOfFields: Story = {
  parameters: at('ADM_SYS_OPT'),
  play: async ({ canvas }) => {
    await expect(await canvas.findByTestId('option-field.taxId.use-MDM_CMP_PTN')).toHaveTextContent('Required');
    await expect(canvas.getByTestId('option-field.address.use-MDM_CMP_PTN')).toHaveTextContent('Default (Optional)');
    await expect(canvas.getByTestId('option-field.timeZone.initial-MDM_LOC_LCN')).toHaveValue('Default (nothing)');
    const country = canvas.getByTestId('option-field.country.initial-MDM_LOC_LCN');
    await expect(country).toHaveValue('Vietnam (VN)');
    await userEvent.clear(country);
    await userEvent.type(country, 'norw');
    await userEvent.click(await screen.findByRole('option', { name: 'Norway (NO)' }));
    await expect(await canvas.findByText(/subscription has ended/)).toBeVisible();
    await waitFor(() => expect(country).toHaveValue('Vietnam (VN)'));
  },
};
export const OptionRefused: Story = {
  parameters: { ...at('ADM_SYS_OPT'), backend: { ...ADMINISTRATION, 'PUT /options/block%3Alist/page-size': refusal(403, 'subscriptionReadOnly', 'The subscription has ended. You can read, but not change anything.') } },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByTestId('option-page-size-block:list'));
    await userEvent.click(await screen.findByRole('option', { name: '200' }));
    await expect(await canvas.findByText(/subscription has ended/)).toBeVisible();
    await expect(canvas.getByTestId('option-page-size-block:list')).toHaveTextContent('20');
  },
};

export const Backup: Story = { parameters: at('ADM_SYS_OPT', { open: '2' }) };
export const BackupWithOldOptions: Story = {
  parameters: { ...at('ADM_SYS_OPT', { open: '2' }), backend: { ...ADMINISTRATION, 'GET /options/backups/2': ok({ ...BACKUP, compared: { version: 12, differences: [], leftOut: ['block:list first-currency'] } }) } },
};
const choose = async (canvas: { findByTestId: (id: string) => Promise<HTMLElement> }, content: string) =>
  userEvent.upload(await canvas.findByTestId('option-file'), new File([content], 'options-demo-9.json', { type: 'application/json' }));
export const FileToLoad: Story = {
  parameters: at('ADM_SYS_OPT'),
  play: async ({ canvas }) => {
    await choose(canvas, '{"format":1}');
    await waitFor(() => expect(screen.getByTestId('action-confirm-load')).toBeVisible());
  },
};
export const WrongFile: Story = {
  parameters: {
    ...at('ADM_SYS_OPT'),
    backend: { ...ADMINISTRATION, 'POST /options/file/differences': refusal(400, 'validation', 'Some fields are not right.', [{ name: 'sections.block:list.page-size', code: 'invalid', message: 'This value is not allowed.' }]) },
  },
  play: async ({ canvas }) => {
    await choose(canvas, '{"format":1}');
    await waitFor(() => expect(screen.getByText(/block:list.page-size/)).toBeVisible());
  },
};
export const NoConfigurationFile: Story = {
  parameters: at('ADM_SYS_OPT'),
  play: async ({ canvas }) => {
    await choose(canvas, 'a picture');
    await waitFor(() => expect(screen.getByText(/not a configuration file/)).toBeVisible());
  },
};
