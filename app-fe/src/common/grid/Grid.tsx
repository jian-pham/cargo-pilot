'use client';
import { type GridPlugin, GridNova, type GridNovaProps } from 'gridnova-react';
import 'gridnova/style.css';
import './grid.css';
import { PLUGINS } from './treeEditor';

/** Loaded by `CargoDataGrid` only. */
export function Grid<T>(props: Omit<GridNovaProps<T>, 'theme' | 'className' | 'style'>) {
  return <GridNova<T> plugins={PLUGINS as unknown as GridPlugin<T>[]} {...props} theme="cp-grid" />;
}
