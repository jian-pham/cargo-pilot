'use client';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { create } from 'zustand';
import { DetailList } from '@/common/components/DetailList';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/common/ui/dialog';
import { useShortcuts } from '.';
import { current, type Layer, listen, showKeys } from './registry';

type Line = { layer: Layer; keys: string; name: string };
const LAYERS: Layer[] = ['popup', 'screen', 'app'];
export const HELP_KEYS = 'mod+/';

const useHelp = create<{ lines: Line[] | null }>(() => ({ lines: null }));
const close = () => useHelp.setState({ lines: null });
/** Opens the list. It is read before it opens, because it is a popup itself and would hide the screen's. */
export const showShortcuts = () => useHelp.setState({ lines: current().map(({ layer, shortcut: { keys, name } }) => ({ layer, keys, name })) });

/** Once on every page with a frame: it hears the keys, and shows what they do here when asked. */
export function ShortcutHelp() {
  const t = useTranslations('shortcuts');
  const lines = useHelp((state) => state.lines);
  useEffect(listen, []);
  useShortcuts([{ keys: HELP_KEYS, name: t('help'), run: showShortcuts }]);
  return (
    <Dialog open={lines !== null} onOpenChange={(next) => { if (!next) close(); }}>
      <DialogContent data-testid="shortcuts">
        <DialogHeader><DialogTitle>{t('title')}</DialogTitle><DialogDescription>{t('text')}</DialogDescription></DialogHeader>
        {LAYERS.map((layer) => {
          const own = lines?.filter((line) => line.layer === layer) ?? [];
          return own.length > 0 && (
            <section key={layer} className="grid gap-2">
              <h2 className="font-medium">{t(layer)}</h2>
              <DetailList items={own.map(({ keys, name }) => ({ label: showKeys(keys), value: name }))} />
            </section>
          );
        })}
      </DialogContent>
    </Dialog>
  );
}
