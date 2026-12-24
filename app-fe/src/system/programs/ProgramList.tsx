'use client';
import { ListTreeIcon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import { useRecordActions } from '@/common/grid/useRecordActions';
import { cargoColumns } from '@/common/grid/columns';
import { ListWithPanel } from '@/common/components/RecordPanel';
import { SearchForm } from '@/common/form/SearchForm';
import { nameIn } from '@/common/menu/names';
import { inOrder, usePlaces } from '@/common/menu/places';
import { idOf, plain, PROGRAM_CODE } from '@/common/menu/tree';
import { withOpen } from '@/common/navigation/address';
import { useErrorText } from '@/common/api/errors';
import { Notice } from '@/common/components/Notice';
import { Switch } from '@/common/ui/switch';
import { systemApi } from '../session/client';
import { useNavigate } from '@/common/navigation/links';
import { useSystemPanel } from '../shell/navigation';
import { Page } from '../shell/Page';
import { useListSearch } from '../shell/useListSearch';
import { usePrograms, useSaveProgram } from './hooks';
import { OffQuestion } from './OffQuestion';
import { ProgramPanel } from './ProgramPanel';
import type { Program } from './types';

/** Every program there is. The list comes whole, so it is searched here. */
export function ProgramList() {
  const t = useTranslations('programs');
  const system = useTranslations('system');
  const [{ q }, change] = useListSearch();
  const common = useTranslations('common');
  const locale = useLocale();
  const errorText = useErrorText();
  const nav = useNavigate();
  const query = usePrograms();
  const places = usePlaces(systemApi);
  const save = useSaveProgram();
  /** The program that shall be turned off, while the question about it is open. It stays for the text while that closes. */
  const [toTurnOff, setToTurnOff] = useState<{ program: Program; asked: boolean } | null>(null);
  const turn = ({ code, version }: Program, active: boolean) => save.mutate({ code, version, active });
  const panel = useSystemPanel('programs', PROGRAM_CODE);
  const all = query.data?.data;
  const found = useMemo(() => all && { data: inOrder(all, places).filter((p) => plain([p.code, p.name, ...Object.values(p.names)].join(' ')).includes(plain(q))), meta: null }, [all, places, q]);
  const make = cargoColumns<Program>(t);
  const columns: ListColumn<Program>[] = [
    { key: 'index', header: common('index'), width: 80, cell: (p) => places?.get(p.code)?.number },
    make.record('code', { header: system('code'), width: 160 }),
    { key: 'name', header: common('name'), cell: (p) => nameIn(p, locale) },
    { key: 'controls', header: t('controls'), wrap: true, cell: (p) => p.controls.map(({ name }) => name).join(', ') },
    { key: 'packages', header: t('packages'), width: 130, cell: (p) => (p.sold ? p.packages : t('everyCompany')) },
    { key: 'state', header: system('state'), width: 110, cell: (p) => (
      <Switch size="sm" checked={p.active} disabled={p.fixed || save.isPending} aria-label={t('turn', { name: nameIn(p, locale) })} data-testid={`on-${p.code}`}
        onCheckedChange={(on) => { if (on) turn(p, true); else setToTurnOff({ program: p, asked: true }); }} />
    ) },
  ];
  const inMenu = ({ code }: Program) => `menu${withOpen('', idOf({ kind: 'PROGRAM', code }))}`;
  const actions = useRecordActions<Program>(panel, { id: (p) => p.code, name: (p) => p.code, canEdit: () => true,
    more: (p) => [{ key: 'menu', label: t('inMenu'), icon: ListTreeIcon, href: nav.href(inMenu(p)), run: () => nav.push(inMenu(p)) }],
  });
  return (
    <ListWithPanel panel={panel} record={<ProgramPanel panel={panel} />}>
      <Page title={system('programs')}>
        <SearchForm q={q} onSearch={(next) => change({ q: next })} />
        {save.isError && <Notice tone="error">{errorText.message(save.error)}</Notice>}
        <CargoListGrid columns={columns} query={{ ...query, data: found }} rowKey={(p) => p.code} actions={actions} empty={t('noMatch', { q })} />
      </Page>
      {toTurnOff && <OffQuestion program={toTurnOff.program} open={toTurnOff.asked} onAnswer={(yes) => { if (yes) turn(toTurnOff.program, false); setToTurnOff({ ...toTurnOff, asked: false }); }} />}
    </ListWithPanel>
  );
}
