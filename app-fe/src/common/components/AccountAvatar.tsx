import { Avatar, AvatarFallback } from '@/common/ui/avatar';

/** The first letters of the first and the last word. */
function initials(name: string) {
  const words = name.trim().split(/\s+/);
  const ends = words.length > 1 ? [words[0], words.at(-1)] : words;
  return ends.map((word) => Array.from(word ?? '')[0] ?? '').join('').toUpperCase();
}

/** The name is always written beside it, so a screen reader skips it. */
export function AccountAvatar({ name, active = true, size }: { name: string; active?: boolean; size?: 'sm' | 'default' }) {
  return (
    <Avatar size={size} aria-hidden>
      <AvatarFallback className={active ? 'bg-primary text-xs font-semibold text-primary-foreground' : 'text-xs font-semibold'}>{initials(name)}</AvatarFallback>
    </Avatar>
  );
}
