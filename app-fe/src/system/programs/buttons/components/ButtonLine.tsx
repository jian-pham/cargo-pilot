'use client';
import { CircleAlertIcon, EyeOffIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ComponentProps } from 'react';
import { cn } from 'cn';
import { BUTTON_ICONS } from '@/common/buttons/icons';
import { Badge } from '@/common/ui/badge';
import { Button } from '@/common/ui/button';
import { isChanged } from '../button-settings';
import type { ButtonValues, ProgramButtons } from '../../types';
import { DraggedLine } from '../../components/DraggedLine';
import { MoveButtons } from '../../components/MoveButtons';

type Props = Pick<ComponentProps<typeof DraggedLine>, 'dragged' | 'onDrag' | 'target'> & Pick<ComponentProps<typeof MoveButtons>, 'first' | 'last' | 'onMove'> & {
  button: ButtonValues; /** Names it as long as it has no id. */ at: number;
  /** As the backend has it, unless it was added now. */
  saved: ProgramButtons['buttons'][number] | undefined;
  /** What it does, in words. */
  does: string;
  wrong: boolean; onOpen: () => void;
};

/** One button in the list, which opens its values. */
export function ButtonLine({ button, at, saved, does, wrong, onOpen, first, last, onMove, ...line }: Props) {
  const t = useTranslations('programButtons');
  const key = button.id || `#${at}`;
  const name = button.name || button.id || t('unnamed');
  const Icon = BUTTON_ICONS[button.icon];
  return (
    <DraggedLine testId={`button-${key}`} {...line}>
      <Button variant="ghost" data-testid={`open-button-${key}`} onClick={onOpen} className="
        h-auto min-w-0 flex-1 flex-wrap justify-start gap-x-2 gap-y-1 px-1 py-2 text-left whitespace-normal
      ">
        {Icon && <Icon aria-hidden className="size-4 shrink-0" />}
        <span className={cn('font-medium', !button.shown && 'text-muted-foreground')}>{name}</span>
        <span className="text-muted-foreground">{does}</span>
        {!button.shown && <Badge variant="secondary"><EyeOffIcon aria-hidden />{t('notShown')}</Badge>}
        {isChanged(button, saved?.standard) && <Badge variant="outline">{t('changed')}</Badge>}
        {saved?.missing && <Badge variant="destructive">{t('missing')}</Badge>}
        {wrong && <CircleAlertIcon role="img" aria-label={t('toCorrect')} className="size-4 shrink-0 text-destructive" />}
      </Button>
      <MoveButtons testId={`-${key}`} up={t('up', { name })} down={t('down', { name })} first={first} last={last} onMove={onMove} />
    </DraggedLine>
  );
}
