# Vendored packages

[gridnova](https://github.com/jian-pham/gridnova), the owner's MIT data grid. It is not on npm, so its packed packages are
kept here ([ADR 0012](../../app-document/02-design/decisions/0012-gridnova-data-grid.md)). They are unaltered.

| File | Built from |
| --- | --- |
| `gridnova-1.0.0-349bc10.tgz` | `packages/core`, commit `349bc10` |
| `gridnova-react-1.0.0-349bc10.tgz` | `packages/react`, same commit |

## Update

1. In a fresh clone of gridnova, at the commit you want:

   ```sh
   pnpm install --frozen-lockfile
   pnpm --filter gridnova build && pnpm --filter gridnova-react build
   (cd packages/core && pnpm pack) && (cd packages/react && pnpm pack)
   ```

2. Copy both `.tgz` files here and **put the commit in the name**. Never replace a file under its old name: the lock file
   holds its checksum, and every other machine would refuse to install.
3. Delete the old files, change both paths in `package.json`, and run `pnpm install`.
4. Change the table above, run `pnpm run check` and `pnpm run build`, and open a screen with a grid.
