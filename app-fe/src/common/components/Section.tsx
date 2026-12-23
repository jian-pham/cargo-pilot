import type { ReactNode } from 'react';
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/common/ui/card';

/** One titled part of a page. */
export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <Card>
      <CardHeader><CardTitle>{title}</CardTitle>{action && <CardAction>{action}</CardAction>}</CardHeader>
      <CardContent className="grid gap-4">{children}</CardContent>
    </Card>
  );
}
