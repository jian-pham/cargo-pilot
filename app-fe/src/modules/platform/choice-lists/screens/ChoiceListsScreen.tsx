'use client';
import { useTranslations } from 'next-intl';
import { Loading } from '@/common/components/feedback/Loading';
import { ReadFailure } from '@/common/components/feedback/StatePage';
import type { ScreenProps } from '@/common/navigation/page';
import { Card } from '@/common/ui/card';
import { Empty, EmptyDescription } from '@/common/ui/empty';
import { ChoiceLists } from '../components/ChoiceLists';
import { useChoiceLists } from '../hooks';

/** ADM_SYS_MCD: what the fields of this company offer. The lists come with the product, so only their choices are edited. */
export function ChoiceListsScreen({ can }: Pick<ScreenProps, 'can'>) {
  const t = useTranslations();
  const { data, error, refetch } = useChoiceLists();
  if (!data) {
    return error == null ? <Loading />
      : <ReadFailure error={error} onRetry={refetch} />;
  }
  if (!data.data[0]) return <Card className="py-0"><Empty><EmptyDescription>{t('choiceList.noLists')}</EmptyDescription></Empty></Card>;
  return <ChoiceLists lists={data.data} first={data.data[0]} canWrite={can('choice-list:write')} />;
}
