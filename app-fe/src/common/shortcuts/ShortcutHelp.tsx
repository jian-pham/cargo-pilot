'use client';
import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import { useEffect, useLayoutEffect } from 'react';
import { create } from 'zustand';
import { DetailList } from '@/common/components/record/DetailList';
import { Loading } from '@/common/components/feedback/Loading';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/common/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/common/ui/tabs';
import { useShortcuts } from '.';
import { type Action, ALL_ACTIONS, keysInForce, type OwnKeys } from './actions';
import { showKeys } from './keys';
import { type Layer, listen, type Reachable, reachable, useKeys, working } from './registry';

// With the grid, which most pages with a frame do not need for this.
const ShortcutSettings = dynamic(() => import('./ShortcutSettings').then((m) => m.ShortcutSettings), { loading: () => <Loading /> });

const LAYERS: Layer[] = ['popup', 'screen', 'app'];
const NONE: OwnKeys = {};

const useHelp = create<{ here: Reachable[] | null }>(() => ({ here: null }));
const close = () => useHelp.setState({ here: null });
/** Opens the list. It is read before it opens, because it is a popup itself and would hide the screen's. */
export const showShortcuts = () => useHelp.setState({ here: reachable() });

type Props = {
  /** What the user set, once it is known. */
  own?: OwnKeys;
  /** useKeepOwn, as it is. */
  keep: { mutate: (own: OwnKeys) => void; error: unknown };
  /** Those that this site has. */
  actions?: readonly Action[];
};

/** Once on every page with a frame: it hears the keys, shows what they do here when asked, and lets the user set others. */
export function ShortcutHelp({ own = NONE, keep, actions = ALL_ACTIONS }: Props) {
  const t = useTranslations('shortcuts');
  const here = useHelp((state) => state.here);
  const keys = useKeys();
  useEffect(listen, []);
  useLayoutEffect(() => useKeys.setState(keysInForce(own), true), [own]);
  useShortcuts({ 'help.open': showShortcuts });
  const lines = working(here ?? [], keys);
  return (
    <Dialog open={here !== null} onOpenChange={(next) => { if (!next) close(); }}>
      <DialogContent data-testid="shortcuts" className="max-h-[calc(100%-2rem)] overflow-y-auto sm:max-w-2xl">
        <DialogHeader><DialogTitle>{t('title')}</DialogTitle></DialogHeader>
        <Tabs defaultValue="here" className="min-w-0 gap-4">
          <TabsList>
            <TabsTrigger value="here" data-testid="view-here">{t('here')}</TabsTrigger>
            <TabsTrigger value="all" data-testid="view-all">{t('all')}</TabsTrigger>
          </TabsList>
          <TabsContent value="here" className="grid gap-4">
            <DialogDescription>{t('text')}</DialogDescription>
            {LAYERS.map((layer) => {
              const inLayer = lines.filter((line) => line.layer === layer);
              return inLayer.length > 0 && (
                <section key={layer} className="grid gap-2">
                  <h2 className="font-medium">{t(layer)}</h2>
                  <DetailList items={inLayer.map((line) => ({ label: showKeys(line.keys), value: t(`actions.${line.action}`) }))} />
                </section>
              );
            })}
          </TabsContent>
          <TabsContent value="all" className="grid min-w-0 gap-3">
            <ShortcutSettings own={own} keep={keep} actions={actions} />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
