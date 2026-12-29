'use client';
import { KeyboardIcon, LanguagesIcon, PaletteIcon, SparklesIcon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { showKeys } from '@/common/shortcuts/keys';
import { useKeys } from '@/common/shortcuts/registry';
import { showShortcuts } from '@/common/shortcuts/ShortcutHelp';
import {
  DropdownMenuCheckboxItem, DropdownMenuItem, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuShortcut, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger,
} from '@/common/ui/dropdown-menu';
import { type Language, LANGUAGE_NAMES } from '../../navigation/address';
import { changeLanguage, useTheme } from './preferences';
import { type Theme, THEMES } from './theme';
import { type Animations, useAnimations } from './useAnimations';

/** Language, theme, animations and the list of shortcuts, inside the menu of the account. */
export function PreferenceMenus({ theme: initialTheme, animations }: { theme: Theme; animations: Animations }) {
  const t = useTranslations('common');
  const themes = useTranslations('theme');
  const shortcuts = useTranslations('shortcuts');
  const helpKeys = useKeys((keys) => keys['help.open']);
  const locale = useLocale();
  const [theme, chooseTheme] = useTheme(initialTheme);
  const [moving, chooseMoving] = useAnimations(animations);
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
        <DropdownMenuCheckboxItem data-testid="menu-animations" checked={moving} onCheckedChange={chooseMoving}><SparklesIcon aria-hidden />{t('animations')}</DropdownMenuCheckboxItem>
        <DropdownMenuItem data-testid="action-shortcuts" onClick={showShortcuts}>
          <KeyboardIcon aria-hidden />{shortcuts('title')}{helpKeys && <DropdownMenuShortcut>{showKeys(helpKeys)}</DropdownMenuShortcut>}
        </DropdownMenuItem>
    </>
  );
}
