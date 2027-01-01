'use client';
import { useTranslations } from 'next-intl';
import { type ReactNode, useContext } from 'react';
import { RefusalContext, useFormContext } from '@/common/form/context';
import { useOpts } from '@/common/logic/opts';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/common/ui/tabs';
import { useGate } from './context';
import { fieldOf, partsOf, refusedNames } from './parts';
import { isHidden } from './stages';
import { useGateText } from './useGateText';

/**
 * The tabs inside the page. All of them stay, so that what was typed in one is checked and saved from any other. A tab with something wrong
 * in it is marked. `containersTab` in a sheet hides the part `containers`.
 */
export function GateTabs({ children }: { children: Record<string, ReactNode> }) {
  const t = useTranslations('gate');
  const gate = useGate();
  const text = useGateText(gate.texts);
  const form = useFormContext();
  const opts = useOpts();
  const { shows } = opts;
  const hidden = isHidden(gate, opts);
  // One that is hidden stands in no tab. `GateForm` says it above the fields.
  const refused = refusedNames(useContext(RefusalContext)).filter((name) => !hidden(fieldOf(name)));
  const parts = gate.parts.map(({ key }) => key).filter((key) => shows(`${key}Tab`));
  return (
    <form.Subscribe selector={({ fieldMeta }) => Object.entries(fieldMeta as Record<string, { errors: unknown[] }>).filter(([, meta]) => meta.errors.length > 0).map(([name]) => name).join()}>
      {(own) => {
        const wrong = partsOf(gate, [...own.split(',').filter(Boolean), ...refused]);
        return (
          <Tabs value={parts.includes(gate.part) ? gate.part : parts[0]} onValueChange={(next) => gate.setPart(String(next))} className="
            min-w-0 gap-4
          ">
            <TabsList variant="line" className="h-10 w-full shrink-0 justify-start overflow-x-auto border-b border-border">
              {parts.map((key) => (
                // No button: one rests with the fields, and who may only read could not open another tab.
                <TabsTrigger key={key} value={key} nativeButton={false} render={<div />} data-testid={`part-${key}`} className="
                  flex-none cursor-default px-2 select-none
                  group-data-horizontal/tabs:after:bottom-[-4px]
                ">
                  {text(`parts.${key}`)}
                  {wrong.includes(key) && <><span aria-hidden className="size-2 rounded-full bg-destructive" /><span className="sr-only">{t('hasErrors')}</span></>}
                </TabsTrigger>
              ))}
            </TabsList>
            {parts.map((key) => <TabsContent key={key} value={key} keepMounted className="min-w-0 data-hidden:hidden">{children[key]}</TabsContent>)}
          </Tabs>
        );
      }}
    </form.Subscribe>
  );
}
