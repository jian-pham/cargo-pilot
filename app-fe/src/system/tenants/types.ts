import type { State } from '../shell/StateLabel';

/** Shapes of app-document/02-design/system-api.md. */
export type SavedConnection = { host: string; port: number; databaseName: string; username: string; poolSize: number };
export type Connection = SavedConnection & { password: string };
export type SubscriptionInput = { packageCode: string; startsOn: string; endsOn: string | null };
export type Subscription = SubscriptionInput & { id: number; packageName: string };

export type TenantRow = { code: string; name: string; customerName: string; country: string; packageName: string | null; endsOn: string | null; state: State };
type Facts = { code: string; name: string; customerCode: string; country: string; currency: string; timeZone: string; language: string };
export type Tenant = Facts & {
  customerName: string; state: State; stateReason: string | null; connection: SavedConnection; subscriptions: Subscription[]; version: number;
};
export type TenantInput = Facts & SubscriptionInput & { connection: Connection };

export type AdministratorInput = { loginId: string; displayName: string; email: string };
export type PasswordLink = { link: string };
export type PackageChoice = { code: string; name: string };
