import type { LogicOption } from '@/common/logic/types';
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
/** `version` is that of the tenant. */
export type TenantLogic = { code: string; version: number; options: LogicOption[] };
export type PackageChoice = { code: string; name: string };
