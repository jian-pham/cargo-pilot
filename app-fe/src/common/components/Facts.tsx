import type { ReactNode } from 'react';
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/common/ui/card';

/** Names and values that are read, not typed. */
export function Facts({ of }: { of: [name: string, value: ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[12rem_1fr] items-center gap-x-4 gap-y-2">
      {of.map(([name, value]) => <div key={name} className="contents"><dt className="text-muted-foreground">{name}</dt><dd className="
        wrap-break-word
      ">{value}</dd></div>)}
    </dl>
  );
}

/** One titled part of a page. */
export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <Card>
      <CardHeader><CardTitle>{title}</CardTitle>{action && <CardAction>{action}</CardAction>}</CardHeader>
      <CardContent className="grid gap-4">{children}</CardContent>
    </Card>
  );
}
