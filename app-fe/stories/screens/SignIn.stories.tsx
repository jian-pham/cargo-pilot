import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, userEvent } from 'storybook/test';
import { SignInScreen } from '@/modules/platform/sign-in/screens/SignInScreen';
import { BACKEND } from './data';

const anna = { slot: 0, tenant: 'DEMO', loginId: 'anna', displayName: 'Anna Berg', refreshToken: 'story' };
const ben = { slot: 1, tenant: 'NORTH', loginId: 'ben', displayName: 'Ben Okoro', refreshToken: null };

const meta = {
  title: 'Sign in',
  component: SignInScreen,
  args: { redirect: '/', add: false, theme: 'light' },
  parameters: { backend: BACKEND },
} satisfies Meta<typeof SignInScreen>;
export default meta;
type Story = StoryObj<typeof meta>;

export const FirstTime: Story = {};

export const ChooseAccount: Story = { parameters: { accounts: [anna, ben] } };

export const SignedOutAccount: Story = {
  parameters: { accounts: [anna, ben] },
  play: async ({ canvas }) => { await userEvent.click(await canvas.findByTestId('account-NORTH-ben')); },
};

export const RequiredFields: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByTestId('action-submit'));
    await expect((await canvas.findAllByRole('alert')).length).toBe(3);
  },
};

export const WrongPassword: Story = {
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByTestId('field-tenant'), 'DEMO');
    await userEvent.type(canvas.getByTestId('field-loginId'), 'anna');
    await userEvent.type(canvas.getByTestId('field-password'), 'wrong');
    await userEvent.click(canvas.getByTestId('action-submit'));
    await expect(await canvas.findByRole('alert')).toBeVisible();
  },
};
