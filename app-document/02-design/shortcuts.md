# Keyboard shortcuts: design

- **Status:** Built. The owner asked on 2026-12-23 for shortcuts of the whole application, of a screen, and of a popup, the higher
  one winning. The keys themselves are a proposal.
- **Code:** `src/common/shortcuts`

## Which one runs

| Layer | Works | Wins over |
| --- | --- | --- |
| 3. Popup: a dialog or a sheet | While it is the topmost one of the tab that is shown | Screen and application |
| 2. Screen | While its tab is shown | Application |
| 1. Application | Everywhere | |

- **A popup covers its screen.** While it is open no key of the screen works, also one that the popup does not use: `Ctrl+S` in a dialog
  must never save the form behind it. The keys of the application go on.
- **A question in a tab is a popup like the others**: the keys of the application go on, so the user can go to another tab and answer later.
  Only a question that belongs to no tab, such as the one before signing out, covers everything until it is answered.
- Within one layer the part that was drawn last wins.
- A key without Ctrl or Alt does nothing while the user types in a field. Enter and Escape keep their usual meaning.
- The place where the hook is called decides the layer. Nobody writes a number.

## Today

The keys as the product has them. Each user can [set their own](shortcuts-of-users.md).

| Keys | Layer | Does |
| --- | --- | --- |
| `Ctrl+/` | Application | Lists what works here now, by layer. Also in the menu of the account, at both sites |
| `Ctrl+K` | Application | Searches the menu |
| `Alt+PageDown`, `Alt+PageUp` | Application | Next, previous tab |
| `Alt+R`, `Alt+W` | Application | Refreshes, closes the tab |
| `Alt+N` | Screen | New record, wherever a list has that button |
| `Ctrl+S` | Screen or popup | Sends the form it stands in. Off while it is being sent |

On a Mac, Ctrl is Cmd. The browser keeps `Ctrl+N`, `Ctrl+T`, `Ctrl+W` and `Ctrl+Tab` for itself, so they cannot be used.

## Adding one

```tsx
useShortcuts({ 'record.print': print });
```

- Call it where the button is, so that both appear and disappear together: a user without the right has neither.
- The name goes into `actions.ts` with its default keys and where it works, and its text into `shortcuts.json` under `actions`, in both languages.
  `Ctrl+/` lists it, and users can give it other keys. A name never changes: what users set is kept under it.
- `/system` names the actions that it has in `SystemShell.tsx`.
- Every form and every "New" already has its own. Do not listen to `keydown` elsewhere; the grid's own keys inside a cell are the exception.

## Not built

- The keys written on the buttons themselves.
- A tooltip or menu that is open is not a popup here: it closes with Escape and has no shortcuts.
