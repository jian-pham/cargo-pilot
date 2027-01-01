'use client';
import { useTranslations } from 'next-intl';
import { type ReactNode, useContext } from 'react';
import { RefusalContext, useFormContext } from '@/common/form/context';
import { useOpts } from '@/common/logic/opts';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/common/ui/tabs';
import { type PartKey, PARTS, partsOf, refusedNames } from '../parts';

/**
 * The tabs inside the page. All of them stay, so that what was typed in one is checked and saved from any other. A tab with something wrong
 * in it is marked.
 */
export function BlParts({ part, onPart, children }: { part: PartKey; onPart: (part: PartKey) => void; children: Record<PartKey, ReactNode> }) {
  const t = useTranslations('demoBl');
  const form = useFormContext();
  const { shows } = useOpts();
  const refused = refusedNames(useContext(RefusalContext));
  const parts = PARTS.filter((key) => shows(`${key}Tab`));
  return (
    <form.Subscribe selector={({ fieldMeta }) => Object.entries(fieldMeta as Record<string, { errors: unknown[] }>).filter(([, meta]) => meta.errors.length > 0).map(([name]) => name).join()}>
      {(own) => {
        const wrong = partsOf([...own.split(',').filter(Boolean), ...refused]);
        return (
          <Tabs value={parts.includes(part) ? part : 'booking'} onValueChange={(next) => onPart(next as PartKey)} className="min-w-0 gap-4">
            <TabsList variant="line" className="h-10 w-full shrink-0 justify-start overflow-x-auto border-b border-border">
              {parts.map((key) => (
                <TabsTrigger key={key} value={key} data-testid={`part-${key}`} className="
                  flex-none px-2
                  group-data-horizontal/tabs:after:bottom-[-4px]
                ">
                  {t(`parts.${key}`)}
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
