'use client';
import { createFormHookContexts } from '@tanstack/react-form';
import { createContext } from 'react';

export const { fieldContext, formContext, useFieldContext, useFormContext } = createFormHookContexts();

/** The last failed save, so that each field can show what the backend refused about it. */
export const RefusalContext = createContext<unknown>(null);
