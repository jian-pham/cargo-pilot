'use client';
import { createFormHook } from '@tanstack/react-form';
import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';
import { withOpts } from '@/common/logic/opts';
import { Skeleton } from '@/common/ui/skeleton';
import { fieldContext, formContext } from './context';
import { CheckInput, CheckListInput, RadioInput, SwitchInput } from './fields';
import { Frame, SubmitButton } from './frame/Frame';
import { Buttons, Fields } from './frame/RecordParts';
import { inSetup } from './frame/SetupTarget';
import { NumberInput, TextAreaInput, TextInput } from './inputs/textFields';

// Fetched when a form draws one: together about 85 KB that most pages do not need. The box keeps the place of the field.
const loading = () => <Skeleton className="h-13" />;
const SelectInput = dynamic(() => import('./inputs/SelectInput').then((m) => m.SelectInput), { loading });
const ComboInput = dynamic(() => import('./inputs/ComboInput').then((m) => m.ComboInput), { loading });
const ChoiceInput = dynamic(() => import('./inputs/ChoiceInput').then((m) => m.ChoiceInput), { loading });
const TreeInput = dynamic(() => import('./inputs/TreeInput').then((m) => m.TreeInput), { loading });
const NamesInput = dynamic(() => import('./inputs/NamesInput').then((m) => m.NamesInput), { loading });
const DateInput = dynamic(() => import('./inputs/DateInput').then((m) => m.DateInput), { loading });

/** What every kind of input follows: the options of the company, and its setup of the form. */
const asField = <P extends { label: string }>(Input: ComponentType<P>) => withOpts(inSetup(Input));

/** Every form of the app is made with this. A new kind of input is added here, once, with `asField` around it. `withFieldGroup` makes fields that several forms share. */
export const { useAppForm, withFieldGroup } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: {
    TextInput: asField(TextInput), NumberInput: asField(NumberInput), TextAreaInput: asField(TextAreaInput), SelectInput: asField(SelectInput), ComboInput: asField(ComboInput),
    ChoiceInput: asField(ChoiceInput), TreeInput: asField(TreeInput), NamesInput: asField(NamesInput), DateInput: asField(DateInput), RadioInput: asField(RadioInput),
    CheckInput: asField(CheckInput), CheckListInput: asField(CheckListInput), SwitchInput: asField(SwitchInput),
  },
  formComponents: { Frame, SubmitButton, Fields, Buttons },
});
