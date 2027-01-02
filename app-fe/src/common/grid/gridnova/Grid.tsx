'use client';
import type { EditorFactory } from 'gridnova';
import { useMemo } from 'react';
import { type GridPlugin, GridNova, type GridNovaProps } from 'gridnova-react';
import 'gridnova/style.css';
import './grid.css';
import { dialogEditor } from './dialogEditor';
import { markState } from './markState';
import { namesEditor } from './namesEditor';
import { codeEditor, suggestEditor } from './suggestEditor';
import { treeEditor } from './treeEditor';

const PLUGINS: GridPlugin<never>[] = [{ name: 'cargo-editors', init: (grid) => {
  grid.registerEditor('treeselect', treeEditor as unknown as EditorFactory<never>);
  grid.registerEditor('names', namesEditor as unknown as EditorFactory<never>);
  grid.registerEditor('suggest', suggestEditor as unknown as EditorFactory<never>);
  grid.registerEditor('code', codeEditor as unknown as EditorFactory<never>);
  grid.registerEditor('dialog', dialogEditor as unknown as EditorFactory<never>);
} }, { name: 'cargo-state', init: markState }];

/** Loaded by `CargoDataGrid` only. */
export function Grid<T>({ empty, localeText, ...props }: Omit<GridNovaProps<T>, 'theme' | 'className' | 'style'> & { empty?: string }) {
  const texts = useMemo(() => (empty === undefined ? localeText : { ...localeText, noRows: empty }), [empty, localeText]);
  return <GridNova<T> plugins={PLUGINS as unknown as GridPlugin<T>[]} localeText={texts} {...props} theme="cp-grid" />;
}
