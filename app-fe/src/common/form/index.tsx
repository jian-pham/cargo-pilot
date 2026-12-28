'use client';
import { createFormHook } from '@tanstack/react-form';
import dynamic from 'next/dynamic';
import { Skeleton } from '@/common/ui/skeleton';
import { fieldContext, formContext } from './context';
import { CheckInput, CheckListInput, RadioInput, SwitchInput } from './fields';
import { Frame, SubmitButton } from './Frame';
import { Buttons, Fields } from './RecordParts';
import { inSetup } from './SetupTarget';
import { NumberInput, TextAreaInput, TextInput } from './textFields';

// Fetched when a form draws one: together about 85 KB that most pages do not need. The box keeps the place of the field.
const loading = () => <Skeleton className="h-13" />;
const SelectInput = dynamic(() => import('./SelectInput').then((m) => m.SelectInput), { loading });
const ComboInput = dynamic(() => import('./ComboInput').then((m) => m.ComboInput), { loading });
const ChoiceInput = dynamic(() => import('./ChoiceInput').then((m) => m.ChoiceInput), { loading });
const TreeInput = dynamic(() => import('./TreeInput').then((m) => m.TreeInput), { loading });
const NamesInput = dynamic(() => import('./NamesInput').then((m) => m.NamesInput), { loading });
const DateInput = dynamic(() => import('./DateInput').then((m) => m.DateInput), { loading });

/** Every form of the app is made with this. A new kind of input is added here, once, with `inSetup` around it. `withFieldGroup` makes fields that several forms share. */
export const { useAppForm, withFieldGroup } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: {
    TextInput: inSetup(TextInput), NumberInput: inSetup(NumberInput), TextAreaInput: inSetup(TextAreaInput), SelectInput: inSetup(SelectInput), ComboInput: inSetup(ComboInput),
    ChoiceInput: inSetup(ChoiceInput), TreeInput: inSetup(TreeInput), NamesInput: inSetup(NamesInput), DateInput: inSetup(DateInput), RadioInput: inSetup(RadioInput),
    CheckInput: inSetup(CheckInput), CheckListInput: inSetup(CheckListInput), SwitchInput: inSetup(SwitchInput),
  },
  formComponents: { Frame, SubmitButton, Fields, Buttons },
});
