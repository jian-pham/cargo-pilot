'use client';
import { cn } from 'cn';
import { PanelLeftCloseIcon, PanelLeftOpenIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { createContext, type ReactElement, type ReactNode, type Ref, useContext, useState } from 'react';
import { rememberMenu } from '@/common/components/preferences/preferences';
import { Button } from '@/common/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/common/ui/tooltip';

const Wide = createContext(true);

/** The strip at the side of both sites: names with icons, or icons only. The choice is kept in a cookie, so the server draws the right width at once. */
export function SideBar({ ref, initialWide, children }: { ref?: Ref<HTMLElement>; initialWide: boolean; children: ReactNode }) {
  const t = useTranslations('common');
  const [wide, setWide] = useState(initialWide);
  const resize = () => {
    setWide(!wide);
    rememberMenu(!wide);
  };
  return (
    <Wide value={wide}>
      <TooltipProvider delay={300}>
        <nav ref={ref} aria-label={t('menu')} className={cn(`
          flex min-h-0 flex-col gap-1 overflow-x-hidden overflow-y-auto border-r border-border bg-sunken px-1.5 py-2
        `, wide ? 'w-12 lg:w-60' : 'w-12')}>
          {children}
          <SideBarItem name={t(wide ? 'collapseMenu' : 'expandMenu')} icon={wide ? <PanelLeftCloseIcon aria-hidden /> : <PanelLeftOpenIcon aria-hidden />}
            render={({ className, ...item }) => <Button variant="ghost" data-testid="action-menu-resize" onClick={resize} className={cn(`
              mt-auto
              max-lg:hidden
            `, className)} {...item} />} />
        </nav>
      </TooltipProvider>
    </Wide>
  );
}

type ItemProps = { 'aria-label': string; className: string; children: ReactNode };
type Props = {
  name: string; icon: ReactNode; selected?: boolean;
  /** Stands at the far end while the names show. */
  end?: ReactNode;
  /** A link or a button, which takes what it is given. */
  render: (item: ItemProps) => ReactElement;
};

/** One entry of the strip. While only its icon shows, its name stands beside it under the mouse. */
export function SideBarItem({ name, icon, selected = false, end, render }: Props) {
  const wide = useContext(Wide);
  const item = {
    'aria-label': name,
    // A narrow window, such as half of a screen, has no room for the names, so there the strip is small whatever was chosen.
    className: cn(`
      flex h-9 w-full shrink-0 items-center gap-3 rounded-lg border border-transparent px-2.5 font-normal
      focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring
      [&>svg]:size-4 [&>svg]:shrink-0
    `, wide ? 'justify-start max-lg:justify-center' : 'justify-center', selected ? `
      bg-selected text-selected-foreground
      hover:bg-selected hover:text-selected-foreground
    ` : `text-muted-foreground hover:bg-muted hover:text-foreground`),
    children: <>{icon}{wide && <><span className="min-w-0 flex-1 truncate text-left max-lg:hidden">{name}</span>{end}</>}</>,
  };
  return <Tooltip><TooltipTrigger render={render(item)} /><TooltipContent side="right" className={wide ? 'lg:hidden' : undefined}>{name}</TooltipContent></Tooltip>;
}
