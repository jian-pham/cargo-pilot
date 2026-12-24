import type { ComponentType } from 'react';
import { AdministratorList } from '../administrators/AdministratorList';
import { CustomerList } from '../customers/CustomerList';
import { LogList } from '../log/LogList';
import { SystemMenu } from '../menu/SystemMenu';
import { PackageList } from '../packages/PackageList';
import { ProgramList } from '../programs/ProgramList';
import { StartingRoleList } from '../starting-roles/StartingRoleList';
import { NewTenant } from '../tenants/NewTenant';
import { TenantList } from '../tenants/TenantList';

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
