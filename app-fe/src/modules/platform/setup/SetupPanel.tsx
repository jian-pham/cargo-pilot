'use client';
import { ArrowLeftIcon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { type ReactNode, useId, useState } from 'react';
import { useErrorText } from '@/common/api/errors';
import { ApiFailure, statusOf, toneOf } from '@/common/api/http';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { Notice } from '@/common/components/Notice';
import { type Question, useSaveQuestion } from '@/common/components/saveQuestion';
import { StatusLabel } from '@/common/components/StatusLabel';
import { NamesBox } from '@/common/form/NamesBox';
import { useShortcuts } from '@/common/shortcuts';
import { Button } from '@/common/ui/button';
import { Field, FieldContent, FieldDescription, FieldError, FieldLabel } from '@/common/ui/field';
import { toast } from '@/common/ui/sonner';
import { Switch } from '@/common/ui/switch';
import { OptionChoice } from '../options/OptionChoice';
import { type AnyOption, type ColumnsOption, isChoice, type LabelOption, type Option, type OptionSubject } from '../options/types';
import { OwnColumnsNotice } from './OwnColumnsNotice';
import type { DraftState } from './useDraft';

type Props = {
  place: string; view: 'list' | 'form'; subjects: OptionSubject[]; options: AnyOption[]; columns?: ColumnsOption;
  /** By field or column. */
  labels: Map<string, LabelOption>;
  /** Those of the form that can be set, in its order. */
  fields: string[]; draft: DraftState; chosen: string | null; onChoose: (name: string | null) => void;
};

/** What can be set for the chosen field or column, or for all of the list or form while none is chosen. */
export function SetupPanel({ place, view, subjects, options, columns, labels, fields, draft, chosen, onChoose }: Props) {
  const t = useTranslations('setup');
  const common = useTranslations('common');
  const ours = useTranslations('option')('product');
  const locale = useLocale();
  const errorText = useErrorText();
  const question = useSaveQuestion();
  const [asked, setAsked] = useState<Question & { open: boolean; run: () => void } | null>(null);

  const oursOf = (name: string) => labels.get(name)?.initial[locale] ?? name;
  const nameOf = (name: string) => labels.get(name)?.value?.[locale] ?? oursOf(name);
  const bothOf = (name: string) => (nameOf(name) === oursOf(name) ? nameOf(name) : `${nameOf(name)} (${oursOf(name)})`);
  const kindOf = (name: string) => { const option = options.filter(isChoice).find((one) => one.name === `field.${name}.use`); return option && (option.value ?? option.initial); };

  /** A refused name may be of the other view, since the names of both are saved together. */
  const isColumn = (name: string) => (view === 'list' ? draft.columns.some((one) => one.name === name) : !fields.includes(name));

  const ask = (what: Question, run: () => void) => setAsked({ ...what, open: true, run });
  const close = () => setAsked((now) => now && { ...now, open: false });
  const finish = async (sent: ReturnType<DraftState['save']>) => {
    const stopped = await sent;
    if (!stopped) toast.success(common('saved'));
    // The reason stands at the input of that name.
    else if (stopped.field !== null) onChoose(stopped.field);
  };
  const save = () => ask(question(t(draft.locks ? 'saveLocked' : 'saveText')), () => void finish(draft.save()));
  const takeBack = (field: string | null) => ask(
    question(field === null ? { title: t('columnsBackTitle'), text: t('columnsBackText'), action: t('columnsBack') } : { title: t('nameBackTitle'), text: t('nameBackText', { name: oursOf(field) }), action: t('nameBack') }),
    () => void finish(draft.takeBack(field)),
  );
  const canSave = draft.waits && !draft.sending;
  useShortcuts(canSave ? { 'form.save': save } : {});

  const { refused } = draft;
  const from = (own: boolean) => <From place={t(own ? 'thisScreen' : 'product')} />;
  return (
    <aside data-testid="setup-panel" className="flex w-96 max-w-1/2 shrink-0 flex-col border-l border-border bg-card">
      <div className="grid min-h-0 flex-1 content-start gap-5 overflow-auto p-5">
        {refused?.field === null && (
          <Notice tone={toneOf(statusOf(refused.error))} status={statusOf(refused.error)}>
            {errorText.message(refused.error)}
            {refused.error instanceof ApiFailure && refused.error.error.fields.map(({ name, message }) => <span key={name} className="block">{message}</span>)}
          </Notice>
        )}
        {chosen !== null ? (
          <>
            <div className="grid justify-items-start gap-1">
              <Button variant="ghost" size="sm" className="-ml-2" data-testid="setup-all" onClick={() => onChoose(null)}><ArrowLeftIcon aria-hidden />{t(view === 'list' ? 'allColumns' : 'allFields')}</Button>
              <h2 className="text-base font-semibold">{t(isColumn(chosen) ? 'column' : 'field', { name: nameOf(chosen) })}</h2>
              <p className="text-muted-foreground">{t('ourName', { name: oursOf(chosen) })}</p>
            </div>
            {view === 'list' && <HiddenColumn key={chosen} name={chosen} columns={columns} draft={draft} />}
            {view === 'form' && options.filter(isChoice).filter(({ name }) => name.startsWith(`field.${chosen}.`)).map((option) => (
              <OptionChoice key={option.name} place={place} option={option} label={option.label} help={option.help} value={option.value} follows={{ text: ours, value: option.initial }}
                disabled={draft.sending} below={from(option.value !== null)} />
            ))}
            {labels.has(chosen) && (
              <NameOf key={`name ${chosen}`} option={labels.get(chosen)!} names={draft.namesOf(chosen)} disabled={draft.sending} onChange={(names) => draft.rename(chosen, names)}
                error={refused?.field === chosen ? errorText.field(refused.error, 'value') ?? errorText.message(refused.error) : undefined}>
                {from(labels.get(chosen)!.value !== null)}
                {labels.get(chosen)!.value !== null && <Button variant="outline" size="sm" className="self-start" data-testid="action-name-back" disabled={draft.sending} onClick={() => takeBack(chosen)}>{t('nameBack')}</Button>}
              </NameOf>
            )}
          </>
        ) : view === 'form' ? (
          <Names title={t('allFields')} text={t('fieldsText')}>
            {fields.map((name) => <Name key={name} name={name} label={bothOf(name)} mark={kindOf(name)} onChoose={onChoose} />)}
          </Names>
        ) : (
          <>
            {columns && (
              <>
                <Names title={t('allColumns')} text={t('columnsText')}>
                  {draft.columns.map(({ name, hidden }) => <Name key={name} name={name} label={bothOf(name)} mark={hidden ? 'hidden' : undefined} onChoose={onChoose} />)}
                </Names>
                <Toggle testId="setup-lock" label={t('lock')} help={t('lockHelp')} checked={draft.locked} disabled={draft.sending} onChange={draft.lock} />
                <div className="grid justify-items-start gap-2">
                  {from(columns.value !== null)}
                  {columns.value !== null && <Button variant="outline" size="sm" data-testid="action-columns-back" disabled={draft.sending} onClick={() => takeBack(null)}>{t('columnsBack')}</Button>}
                </div>
                {!draft.locked && <OwnColumnsNotice place={place} />}
              </>
            )}
            {subjects.map((subject) => subject.options.filter(isChoice).map((option) => <SharedOption key={option.name} place={place} subject={subject} option={option} disabled={draft.sending} />))}
          </>
        )}
      </div>
      {draft.waits && (
        <footer className="flex shrink-0 justify-end gap-2 border-t border-border px-5 py-3">
          <Button variant="outline" data-testid="action-setup-discard" disabled={draft.sending} onClick={draft.discard}>{t('discard')}</Button>
          <Button data-testid="action-setup-save" disabled={draft.sending} onClick={save}>{common('save')}</Button>
        </footer>
      )}
      {asked && <ConfirmDialog {...asked} onCancel={close} onConfirm={() => { close(); asked.run(); }} />}
    </aside>
  );
}

/** Where a value comes from. */
function From({ place }: { place: string }) {
  return <p className="text-xs text-muted-foreground" data-testid="setup-from">{useTranslations('setup')('from', { place })}</p>;
}

function Names({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return <div className="grid gap-1"><h2 className="text-base font-semibold">{title}</h2><p className="text-muted-foreground">{text}</p><ul>{children}</ul></div>;
}

function Name({ name, label, mark, onChoose }: { name: string; label: string; mark: unknown; onChoose: (name: string) => void }) {
  const t = useTranslations('common');
  return (
    <li>
      <Button variant="ghost" className="w-full justify-between" data-testid={`setup-choose-${name}`} onClick={() => onChoose(name)}>
        <span className="truncate">{label}</span>
        {(mark === 'required' || mark === 'hidden') && <StatusLabel tone={mark === 'required' ? 'info' : 'warning'}>{t(mark)}</StatusLabel>}
      </Button>
    </li>
  );
}

function Toggle({ testId, label, help, checked, disabled, onChange }: { testId: string; label: string; help: string; checked: boolean; disabled: boolean; onChange: (checked: boolean) => void }) {
  const id = useId();
  return (
    <Field orientation="horizontal">
      <FieldContent><FieldLabel htmlFor={id}>{label}</FieldLabel><FieldDescription id={`${id}-help`}>{help}</FieldDescription></FieldContent>
      <Switch id={id} data-testid={testId} aria-describedby={`${id}-help`} checked={checked} disabled={disabled} onCheckedChange={onChange} />
    </Field>
  );
}

function HiddenColumn({ name, columns, draft }: { name: string; columns?: ColumnsOption; draft: DraftState }) {
  const t = useTranslations('setup');
  if (columns?.columns.find((column) => column.name === name)?.fixed) return <p className="text-muted-foreground">{t('fixed')}</p>;
  const column = draft.columns.find((one) => one.name === name);
  if (!column) return null;
  return <Toggle testId="setup-hidden" label={t('hidden')} help={t('hiddenHelp')} checked={column.hidden} disabled={draft.sending} onChange={(next) => draft.hide(name, next)} />;
}

function NameOf({ option, names, error, disabled, onChange, children }: { option: LabelOption; names: Record<string, string>; error?: string; disabled: boolean; onChange: (names: Record<string, string>) => void; children: ReactNode }) {
  const t = useTranslations('setup');
  const id = useId();
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>{t('name')}</FieldLabel>
      <NamesBox id={id} data-testid="setup-name" names={names} instead={option.initial} first={useLocale()} maxLength={option.max ?? undefined} disabled={disabled} onChange={onChange}
        aria-invalid={error ? true : undefined} aria-describedby={`${id}-help${error ? ` ${id}-error` : ''}`} />
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
      <FieldDescription id={`${id}-help`}>{t('nameHelp')}</FieldDescription>
      {children}
    </Field>
  );
}

/** One that this screen shares with others, such as the rows on a page. It is set here for this screen only. */
function SharedOption({ place, subject, option, disabled }: { place: string; subject: OptionSubject; option: Option; disabled: boolean }) {
  const t = useTranslations('setup');
  const here = option.screens.find(({ code }) => code === place);
  if (!here) return null;
  const shared = t('shared', { name: subject.label, screens: option.screens.length });
  return (
    <OptionChoice place={place} option={option} label={option.label} help={option.help} value={here.value} follows={{ text: t('allScreens'), value: option.value ?? option.initial }} disabled={disabled}
      below={<From place={here.value !== null ? t('thisScreen') : option.value !== null ? shared : t('product')} />} />
  );
}
