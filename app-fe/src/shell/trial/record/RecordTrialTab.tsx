'use client';
import { PencilIcon } from 'lucide-react';
import { useState } from 'react';
import { Notice } from '@/common/components/feedback/Notice';
import type { ScreenProps } from '@/common/navigation/page';
import { useRecordTab } from '@/common/navigation/useRecordTab';
import { Button } from '@/common/ui/button';
import { Card, CardContent } from '@/common/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/common/ui/tabs';
import { Details, Status } from './Details';
import { CODE, useShipments } from './shipments';
import { VIEWS } from './views';

export function RecordTrialTab({ id, tabKey }: ScreenProps) {
  const [editing, setEditing] = useState(false);
  const one = useShipments((state) => state.all).find((other) => String(other.id) === id);
  useRecordTab(CODE, tabKey, one?.number ?? 'Shipment');
  if (!one) return <Notice tone="error">There is no such shipment.</Notice>;
  return (
    <div className="grid gap-4">
      <header className="flex items-center gap-3">
        <h1 className="text-xl font-semibold">{one.number}</h1>
        <Status open={one.open} />
        {!editing && <Button variant="outline" size="sm" className="ml-auto" data-testid="action-edit" onClick={() => setEditing(true)}><PencilIcon aria-hidden />Edit</Button>}
      </header>
      <Card><CardContent className="grid gap-4"><Details one={one} editing={editing} onDone={() => setEditing(false)} wide /></CardContent></Card>
      <Tabs defaultValue="containers" className="gap-4">
        <TabsList variant="line" className="w-full justify-start border-b border-border">
          {VIEWS.map(({ key, name }) => <TabsTrigger key={key} value={key} className="flex-none">{name}</TabsTrigger>)}
        </TabsList>
        {VIEWS.map(({ key, content }) => <TabsContent key={key} value={key}>{content}</TabsContent>)}
      </Tabs>
    </div>
  );
}
