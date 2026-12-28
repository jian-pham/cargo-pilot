'use client';
import { useTranslations } from 'next-intl';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import { useRecordActions } from '@/common/grid/useRecordActions';
import { cargoColumns } from '@/common/grid/columns';
import { PageButtons, useRowButtons } from '@/common/buttons/PageButtons';
import { NewButton } from '@/common/components/NewButton';
import { ListWithPanel } from '@/common/components/RecordPanel';
import { SearchForm } from '@/common/form/SearchForm';
import { formatFilters, tabName, withOpen } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import type { ScreenProps } from '@/common/navigation/page';
import { useRecordPanel } from '@/common/navigation/useRecordPanel';
import { choiceName } from '@/common/settings/fields';
import { useChoices } from '@/common/settings/hooks';
import { usePartnerList } from '../hooks';
import { PartnerFilter } from '../components/PartnerFilter';
import { PartnerPanel } from '../components/PartnerPanel';
import { parsePartnerSearch } from '../queries';
import type { Partner } from '../types';

export function PartnerList({ search: address, can, buttons }: Pick<ScreenProps, 'search' | 'can' | 'buttons'>) {
  const t = useTranslations('partner');
  const nav = useNavigate();
  const fields = useChoices('MDM_CMP_PTN');
  const groups = fields.choices('partnerGroup');
  const hidden = fields.hidden('partnerGroup');
  const asked = parsePartnerSearch(address);
  // Nobody could see or take away a filter by a field that the company hides.
  const search = hidden ? { ...asked, partnerGroup: '' } : asked;
  const panel = useRecordPanel('MDM_CMP_PTN', address);
  const change = (part: Partial<typeof search>) => nav.push(tabName('MDM_CMP_PTN') + withOpen(formatFilters({ ...search, page: 0, ...part }), panel.id));
  const make = cargoColumns<Partner>(t);
  const columns: ListColumn<Partner>[] = [
    make.record('code'),
    make.text('name'),
    { key: 'partnerGroup', header: t('partnerGroup'), cell: (p) => p.partnerGroup && choiceName(groups, p.partnerGroup) },
    make.text('taxId'),
    make.text('email'),
    make.active((p) => p.active),
  ];
  const actions = useRecordActions<Partner>(panel, { id: (p) => p.id, more: useRowButtons(buttons) });
  return (
    <ListWithPanel panel={panel} record={<PartnerPanel panel={panel} can={can} buttons={buttons} />}>
      <SearchForm q={search.q} onSearch={(q) => change({ q: q.trim() })}>
        {!hidden && <PartnerFilter groups={groups} value={search.partnerGroup} onChange={(partnerGroup) => change({ partnerGroup })} />}
        <PageButtons place="LIST" buttons={buttons} />
        {can('partner:write') && <NewButton onClick={() => panel.open('new')} />}
      </SearchForm>
      <CargoListGrid arrangeable columns={columns} query={usePartnerList(search)} rowKey={(p) => p.id} actions={actions} onPage={change}
        empty={search.q ? t('noMatch', { q: search.q }) : t(search.partnerGroup ? 'noneInGroup' : 'empty')} />
    </ListWithPanel>
  );
}
