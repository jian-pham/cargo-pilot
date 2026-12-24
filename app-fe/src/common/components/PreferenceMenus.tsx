'use client';
import { KeyboardIcon, LanguagesIcon, PaletteIcon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { showKeys, useKeys } from '@/common/shortcuts/registry';
import { showShortcuts } from '@/common/shortcuts/ShortcutHelp';
import {
  DropdownMenuItem, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuShortcut, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger,
} from '@/common/ui/dropdown-menu';
import { type Language, LANGUAGE_NAMES } from '../navigation/address';
import { changeLanguage, useTheme } from './preferences';
import { type Theme, THEMES } from './theme';

/** Language, theme and the list of shortcuts, inside the menu of the account. */
export function PreferenceMenus({ theme: initialTheme }: { theme: Theme }) {
  const t = useTranslations('common');
  const themes = useTranslations('theme');
  const shortcuts = useTranslations('shortcuts');
  const helpKeys = useKeys((keys) => keys['help.open']);
  const locale = useLocale();
  const [theme, chooseTheme] = useTheme(initialTheme);
  return (
    <>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger data-testid="menu-language"><LanguagesIcon aria-hidden />{t('language')}</DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuRadioGroup value={locale} onValueChange={(language: Language) => changeLanguage(language)}>
              {Object.entries(LANGUAGE_NAMES).map(([code, name]) => <DropdownMenuRadioItem key={code} value={code}>{name}</DropdownMenuRadioItem>)}
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger data-testid="menu-theme"><PaletteIcon aria-hidden />{themes('label')}</DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuRadioGroup value={theme} onValueChange={(next: Theme) => chooseTheme(next)}>
              {THEMES.map((name) => <DropdownMenuRadioItem key={name} value={name}>{themes(name)}</DropdownMenuRadioItem>)}
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuItem data-testid="action-shortcuts" onClick={showShortcuts}>
          <KeyboardIcon aria-hidden />{shortcuts('title')}{helpKeys && <DropdownMenuShortcut>{showKeys(helpKeys)}</DropdownMenuShortcut>}
        </DropdownMenuItem>
    </>
  );
}
