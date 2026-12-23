'use client';
import { GridNova, type GridNovaProps } from 'gridnova-react';
import 'gridnova/style.css';
import './grid.css';

/** Loaded by `DataGrid` only. */
export function Grid<T>(props: Omit<GridNovaProps<T>, 'theme' | 'className' | 'style'>) {
  return <GridNova<T> {...props} theme="cp-grid" />;
}
