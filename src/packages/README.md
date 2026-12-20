# Packages

Every folder under `src/packages/` is a **deep module**: a lot of behaviour behind a small interface.

```
src/packages/
  <name>/
    index.ts        ← entry point (public). Import this from outside.
    client.ts       ← another entry point. A package may expose several.
    lib/            ← implementation. Private; files in here import each other freely.
    tests/          ← tests and fixtures. Private.
```

To add a package, copy `example/` and rename it, or delete `example/` if you don't need it. Packages are flat: a package can't contain another package.

## Rules

Run `npm run lint:boundaries` to check them. `npm run check` and `npm run build` run them as well. Each one fails as an error.

**Import only through entry points.** Code outside a package can import only the files at the package root. Files in any subfolder (`lib/`, `tests/` or anything else) are private.

**Freedom inside a package.** A package's own files can import each other.

**Tests go through entry points.** Files in `<pkg>/tests/` can import any package's entry points and their own `tests/` fixtures. They can't import a package's internals, including their own package's. Integration tests across packages are fine.

**No cycles.** No dependency cycles anywhere.

## Prefer small entry points over barrels

Don't write a barrel `index.ts` that re-exports a whole subtree. Every root file is an entry point, so expose a few small ones (`index.ts`, `client.ts`, `server.ts`) and keep the implementation in `lib/`. Adding an entry point is just adding a root file; you don't need to change the config.
