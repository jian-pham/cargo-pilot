'use client';
import { createContext, type ReactNode, useContext } from 'react';
import { createPortal } from 'react-dom';

/** The row at the bottom of the part of a side panel in which a component stands. Undefined outside a panel, null until it is drawn. */
export const PanelFooter = createContext<HTMLElement | null | undefined>(undefined);

/**
 * What can be done with a record, in the bottom right corner of its side panel, where it stays in sight while the rest scrolls. The
 * main button comes last. Outside a panel the buttons stand where they are written.
 */
export function PanelButtons({ children }: { children: ReactNode }) {
  const footer = useContext(PanelFooter);
  if (footer === undefined) return <div className="flex flex-wrap justify-end gap-2">{children}</div>;
  return footer && createPortal(children, footer);
}
