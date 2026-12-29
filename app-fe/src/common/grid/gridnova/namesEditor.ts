import { builtinEditors, type EditorFactory } from 'gridnova';
import { namesText, NAME_LENGTH, readNames } from '@/common/menu/names';

/**
 * The names of a record in other languages (ADR 0028), in one cell: gridnova's own `select` for the language, then its own `text` for
 * the name in it. The languages are the `options` of the column. What is typed for one language stays while another one is chosen, an
 * empty name takes its language away, and a name in a language that cannot be chosen is kept.
 */
export const namesEditor: EditorFactory = (params) => {
  const { column, row } = params;
  const { languageLabel } = column.def as { languageLabel?: string };
  const names = readNames(String(params.value ?? '')) ?? {};
  const languages = column.optionsFor(row).map(({ value }) => String(value));
  // The first language is usually that of the main name, so without any other name the next one is the one to write.
  let language = languages.find((one) => names[one]) ?? languages[1] ?? languages[0]!;

  const select = builtinEditors.select!({
    ...params, value: language, initialKey: undefined,
    // The same column to the editor, except that a language is always chosen.
    column: Object.create(column, { header: { value: languageLabel }, def: { value: { ...column.def, required: true } } }) as typeof column,
    commit: () => text.focus(),
  });
  const text = builtinEditors.text!({ ...params, value: names[language] ?? '' });
  const box = text.el as HTMLInputElement;
  box.maxLength = NAME_LENGTH;
  box.setAttribute('aria-label', column.header);

  const keep = () => {
    const typed = box.value.trim();
    if (typed) names[language] = typed; else delete names[language];
  };
  /** The arrow keys choose in the list without a word, so the language is asked for whenever the select is left. */
  const show = () => {
    const chosen = String(select.getValue());
    if (chosen === language) return;
    keep();
    language = chosen;
    box.value = names[language] ?? '';
  };
  const el = document.createElement('div');
  el.className = 'gn-editor names-editor';
  el.append(select.el, box);
  // Only these keys stay inside. Any other goes on to the grid, which saves, gives up, or goes to the next cell.
  select.el.addEventListener('keydown', (e) => {
    const picks = e.key === 'Enter' && select.el.getAttribute('aria-expanded') === 'true';
    if (!picks && (e.key !== 'Tab' || e.shiftKey)) return;
    e.preventDefault();
    e.stopPropagation();
    text.focus();
  });
  box.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || !e.shiftKey) return;
    e.preventDefault();
    e.stopPropagation();
    select.focus();
  });
  box.addEventListener('focus', show);
  return {
    el,
    focus: () => (el.classList.contains('gn-editor-invalid') ? text : select).focus(),
    getValue: () => { show(); keep(); return namesText(names); },
    destroy: () => select.destroy?.(),
  };
};
