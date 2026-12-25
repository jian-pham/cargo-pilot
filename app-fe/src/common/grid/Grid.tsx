'use client';
import type { EditorFactory } from 'gridnova';
import { useMemo } from 'react';
import { type GridPlugin, GridNova, type GridNovaProps } from 'gridnova-react';
import 'gridnova/style.css';
import './grid.css';
import { namesEditor } from './namesEditor';
import { treeEditor } from './treeEditor';

const PLUGINS: GridPlugin<never>[] = [{ name: 'cargo-editors', init: (grid) => {
  grid.registerEditor('treeselect', treeEditor as unknown as EditorFactory<never>);
  grid.registerEditor('names', namesEditor as unknown as EditorFactory<never>);
} }];

/** Loaded by `CargoDataGrid` only. The columns keep their width when more rows make the grid scroll. */
export function Grid<T>({ empty, localeText, ...props }: Omit<GridNovaProps<T>, 'theme' | 'className' | 'style'> & { empty?: string }) {
  const texts = useMemo(() => (empty === undefined ? localeText : { ...localeText, noRows: empty }), [empty, localeText]);
  return <GridNova<T> plugins={PLUGINS as unknown as GridPlugin<T>[]} scrollbarGutter="stable" localeText={texts} {...props} theme="cp-grid" />;
}
