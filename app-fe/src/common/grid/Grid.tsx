'use client';
import type { EditorFactory } from 'gridnova';
import { type GridPlugin, GridNova, type GridNovaProps } from 'gridnova-react';
import 'gridnova/style.css';
import './grid.css';
import { namesEditor } from './namesEditor';
import { treeInRow } from './treeEditor';

const PLUGINS: GridPlugin<never>[] = [{ name: 'cargo-editors', init: (grid) => {
  grid.registerEditor('treeselect', treeInRow as unknown as EditorFactory<never>);
  grid.registerEditor('names', namesEditor as unknown as EditorFactory<never>);
} }];

/** Loaded by `CargoDataGrid` only. */
export function Grid<T>(props: Omit<GridNovaProps<T>, 'theme' | 'className' | 'style'>) {
  return <GridNova<T> plugins={PLUGINS as unknown as GridPlugin<T>[]} {...props} theme="cp-grid" />;
}
