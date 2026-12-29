'use client';
import { CalendarIcon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { Calendar, enGB, vi } from '@/common/ui/calendar';
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/common/ui/input-group';
import { Popover, PopoverContent, PopoverTrigger } from '@/common/ui/popover';
import { fromDay, readDate, showDate, toDay } from '../date';
import { Labelled, useLabelled } from '../labelled';

/** Typed or picked. The value is `2026-12-23`, empty, or text that is no date: give the field a date validator. */
export function DateInput({ label, className, disabled }: { label: string; className?: string; disabled?: boolean }) {
  const { field, error, control } = useLabelled<string>();
  const t = useTranslations('common');
  const locale = useLocale() === 'vi' ? vi : enGB;
  const [open, setOpen] = useState(false);
  // What is being typed, until the field is left.
  const [typing, setTyping] = useState<string | null>(null);
  const day = toDay(field.state.value);
  return (
    <Labelled label={label} className={className} error={error} id={control.id}>
      <InputGroup>
        <InputGroupInput {...control} disabled={disabled} inputMode="numeric" autoComplete="off" placeholder={t('datePattern')} value={typing ?? showDate(field.state.value)}
          onChange={(e) => {
            setTyping(e.target.value);
            field.handleChange(readDate(e.target.value) ?? e.target.value);
          }}
          onBlur={() => { setTyping(null); field.handleBlur(); }} />
        <InputGroupAddon align="inline-end">
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger render={<InputGroupButton size="icon-xs" disabled={disabled} aria-label={t('openCalendar', { name: label })} />}><CalendarIcon aria-hidden /></PopoverTrigger>
            <PopoverContent align="end" className="w-auto p-1">
              <Calendar mode="single" autoFocus locale={locale} selected={day} defaultMonth={day} onSelect={(chosen) => {
                field.handleChange(chosen ? fromDay(chosen) : '');
                setOpen(false);
              }} />
            </PopoverContent>
          </Popover>
        </InputGroupAddon>
      </InputGroup>
    </Labelled>
  );
}
