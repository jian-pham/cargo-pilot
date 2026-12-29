'use client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { type ReactNode, useEffect, useState } from 'react';
import { api } from '@/common/api/client';
import { ConfirmDialog } from '@/common/components/feedback/ConfirmDialog';
import { Loading } from '@/common/components/feedback/Loading';
import { isSetup, withSetup } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import type { Page } from '@/common/navigation/page';
import type { Tab } from '@/common/navigation/tabs';
import { useUnsaved } from '@/common/navigation/unsaved';
import { settingsQuery } from '@/common/settings/queries';
import { ScreenNames } from '@/common/settings/ScreenNames';
import { useCanSetUp } from '@/common/settings/setup';
import { SetupScreen } from '@/modules/platform/setup/screens/SetupScreen';

const OURS = {};
type Props = { tab: Tab; code: string; title: string; page: Page & { names: NonNullable<Page['names']> };
  /** The page with this search. */
  draw: (search: string, inSetup: boolean) => ReactNode;
};

/** No name changes before the eyes of the user, so the page waits once until they are `known`. Its data is asked for meanwhile. */
function useNames(code: string, page: Page, search: string) {
  const client = useQueryClient();
  const { data, isError } = useQuery(settingsQuery(api.get, code));
  const [known, setKnown] = useState(data !== undefined || isError);
  if (!known && (data !== undefined || isError)) setKnown(true);
  useEffect(() => {
    if (known) return;
    for (const query of page.queries?.(api.get, '', search) ?? []) if (query.queryKey[0] !== 'settings') void client.prefetchQuery(query);
  }, [known, page, client, search]);
  return { labels: data?.data.labels, known };
}

/** A screen that a company can set up (02-design/screen-setup.md): it has the names of the company, and `setup=1` in the address turns it into the mode for that. */
export function CompanyScreen({ tab, code, title, page, draw }: Props) {
  const common = useTranslations('common');
  const nav = useNavigate();
  const { labels, known } = useNames(code, page, tab.search);

  const canSetUp = useCanSetUp()(code);
  const inSetup = (search: string) => canSetUp && isSetup(search);
  const unsaved = useUnsaved(({ forms }) => Object.values(forms).some((place) => place.tab === tab.key));
  /** What is drawn. It stays behind the address while the user is asked whether to give up what is not saved. */
  const [search, setSearch] = useState(tab.search);
  /** "Done" added an entry to the history. Whoever stays gives it back, or the next Back would lead nowhere. */
  const [byDone, setByDone] = useState(false);
  const turns = inSetup(tab.search) !== inSetup(search);
  if (search !== tab.search && !(turns && unsaved)) setSearch(tab.search);

  // However the question ended, also by Back while it was open.
  useEffect(() => {
    if (turns) return () => setByDone(false);
  }, [turns]);

  if (!known) return <Loading />;
  return (
    <ScreenNames names={page.names} labels={labels ?? OURS}>
      {inSetup(search) ? <SetupScreen place={code} title={title} list={draw('', true)} form={page.form} onDone={() => { setByDone(unsaved); nav.push(tab.path + withSetup(search, false)); }} /> : draw(search, false)}
      <ConfirmDialog open={turns && unsaved} title={common('leaveTitle')} text={common('leaveText')} action={common('leave')}
        onCancel={() => { if (byDone) window.history.back(); else nav.replace(tab.path + search); }}
        onConfirm={() => setSearch(tab.search)} />
    </ScreenNames>
  );
}
