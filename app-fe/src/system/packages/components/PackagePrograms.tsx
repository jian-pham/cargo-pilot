'use client';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import { useMenuNodes } from '@/common/menu/hooks';
import { holding, programKey, type ProgramRow, programRows } from '@/common/menu/program-tree';
import { keyOf } from '@/common/menu/tree';
import { TreeName } from '@/common/menu/TreeName';
import { shownCode } from '@/common/navigation/address';
import type { MenuNode } from '@/common/menu/types';
import { useProgramNames } from '../../programs/hooks';
import { systemApi } from '../../session/client';

type Row = ProgramRow<{ code: string; name: string }>;

/** What a package sells, below its area and group in the standard menu, only to read. Everything is open at first. */
export function PackagePrograms({ codes }: { codes: string[] }) {
  const t = useTranslations('packages');
  const system = useTranslations('system');
  const nameOf = useProgramNames();
  const menu = useMenuNodes(systemApi);
  const [closed, setClosed] = useState<ReadonlySet<string>>(() => new Set());
  const data = useMemo(() => {
    // Without the menu the programs are still there, only not as a tree.
    const nodes = menu.data?.data ?? (menu.isError ? [] : undefined);
    if (!nodes) return undefined;
    const programs = codes.map((code) => ({ code, name: nameOf(code) }));
    const shown = holding(nodes, programs);
    return programRows(programs, shown, new Set(shown.map(keyOf).filter((key) => !closed.has(key))), '');
  }, [codes, menu.data, menu.isError, nameOf, closed]);
  const flip = (node: MenuNode) => setClosed((now) => { const next = new Set(now); if (!next.delete(keyOf(node))) next.add(keyOf(node)); return next; });
  const columns: ListColumn<Row>[] = [
    { key: 'name', header: t('programs'), minWidth: 220, cell: (row) => <TreeName row={row} onFlip={flip} /> },
    { key: 'code', header: system('code'), width: 150, cell: ({ node }) => shownCode(node) },
  ];
  return <CargoListGrid columns={columns} query={{ ...menu, data: data && { data, meta: null } }} rowKey={programKey} empty={t('noPrograms')} />;
}
