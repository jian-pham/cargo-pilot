import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, userEvent, waitFor } from 'storybook/test';
import type { Backend } from '../../.storybook/screens/backend';
import { ADMINISTRATION, ADMINISTRATOR, BACKUP, OPERATOR_RIGHTS } from './administration';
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
/** The box of an area or group ticks what is below, and shows when that is only partly ticked. */
export const RightsOfAnArea: Story = {
  parameters: at('ADM_ORG_ROL_3'),
  play: async ({ canvas }) => {
    const box = (name: string) => canvas.getByRole('checkbox', { name });
    await waitFor(() => expect(box('All rights in Master data')).toBeVisible());
    await expect(box('All rights in Administration')).not.toBeChecked();
    await userEvent.click(canvas.getByTestId('right-user:write'));
    await expect(canvas.getByTestId('right-user:read')).toBeChecked();
    await expect(box('All rights in Administration')).toBePartiallyChecked();
    await expect(box('All rights in Organisation')).toBePartiallyChecked();
    await expect(box('All rights in System')).not.toBeChecked();
    // By keyboard, and what was ticked partly becomes ticked.
    box('All rights in Organisation').focus();
    await userEvent.keyboard(' ');
    await expect(box('All rights in Organisation')).toBeChecked();
    await expect(box('All rights in Organisation')).toHaveFocus();
    await expect(canvas.getByTestId('right-office:write')).toBeChecked();
    await expect(canvas.getByTestId('right-option:read')).not.toBeChecked();
    await userEvent.click(box('All rights in Administration'));
    await expect(canvas.getByTestId('right-option:write')).toBeChecked();
    await userEvent.click(box('All rights in Administration'));
    await expect(canvas.getByTestId('right-office:read')).not.toBeChecked();
    await expect(canvas.getByTestId('right-partner:write')).toBeChecked();
  },
};
/** This user cannot open the options and lists, so nothing says where those stand in the menu. They come last, and are ticked one by one. */
export const RightsOutsideTheMenu: Story = {
  parameters: { ...at('ADM_ORG_ROL_3'), backend: { ...ADMINISTRATION, 'GET /context': ok({ ...ADMINISTRATOR, programs: ADMINISTRATOR.programs.filter(({ group }) => group.code !== 'SYS') }) } },
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByRole('checkbox', { name: 'All rights in Administration' })).toBeVisible());
    await expect(canvas.queryByRole('checkbox', { name: 'All rights in System' })).toBeNull();
    await userEvent.click(canvas.getByRole('checkbox', { name: 'All rights in Administration' }));
    await expect(canvas.getByTestId('right-user:write')).toBeChecked();
    await expect(canvas.getByTestId('right-option:read')).not.toBeChecked();
  },
};
/** A colleague was faster. Their version comes after a question, and what was typed goes. */
const faster = { asked: 0 };
export const RoleChangedMeanwhile: Story = {
  beforeEach: () => { faster.asked = 0; },
  parameters: {
    ...at('ADM_ORG_ROL_3'),
    backend: {
      ...ADMINISTRATION,
      'GET /roles/3/controls': () => { const table = OPERATOR_RIGHTS; return ok(faster.asked++ === 0 ? table : { ...table, role: { ...table.role, name: 'Operation, renamed', version: 2 } }); },
      'PUT /roles/3/controls': refusal(409, 'staleVersion', 'Someone else changed this record. Reload it and try again.'),
    } satisfies Backend,
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByTestId('right-user:write'));
    await userEvent.click(canvas.getByTestId('action-submit'));
    await userEvent.click(await canvas.findByTestId('action-confirm'));
    await userEvent.click(await canvas.findByTestId('action-reload'));
    await userEvent.click(await canvas.findByTestId('action-confirm'));
    await waitFor(() => expect(canvas.getByTestId('field-name')).toHaveValue('Operation, renamed'));
    await expect(canvas.getByTestId('right-user:write')).not.toBeChecked();
    await expect(canvas.getByTestId('right-partner:write')).toBeChecked();
    await expect(canvas.queryByTestId('action-reload')).toBeNull();
  },
};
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
/** Set by the administrators of the system, so there is nothing to press. */
export const LogicToRead: Story = {
  parameters: at('ADM_SYS_OPT'),
  play: async ({ canvas }) => {
    const vat = await canvas.findByTestId('logic-bill.vat');
    await expect(vat).toHaveTextContent('Worked out, as one VAT line for each percentage');
    await expect(vat.querySelector('button, input')).toBeNull();
    await expect(canvas.getByTestId('logic-bill.credit-limit')).toHaveTextContent('Default: 0');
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
