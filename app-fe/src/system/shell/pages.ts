import type { ComponentType } from 'react';
import { AdministratorList } from '../administrators/screens/AdministratorList';
import { CustomerList } from '../customers/screens/CustomerList';
import { LogList } from '../log/screens/LogList';
import { SystemMenu } from '../menu/screens/SystemMenu';
import { PackageList } from '../packages/screens/PackageList';
import { ProgramList } from '../programs/screens/ProgramList';
import { StartingRoleList } from '../starting-roles/screens/StartingRoleList';
import { NewTenant } from '../tenants/screens/NewTenant';
import { TenantList } from '../tenants/screens/TenantList';

/** Every page below /system/{language}, by its address. The server reads the names, so this is no 'use client' file. */
export const PAGES = {
  tenants: TenantList,
  'tenants/new': NewTenant,
  customers: CustomerList,
  packages: PackageList,
  programs: ProgramList,
  menu: SystemMenu,
  'starting-roles': StartingRoleList,
  administrators: AdministratorList,
  log: LogList,
} satisfies Record<string, ComponentType>;

export type PageName = keyof typeof PAGES;
export const HOME: PageName = 'tenants';
export const isPage = (name: string): name is PageName => Object.hasOwn(PAGES, name);
