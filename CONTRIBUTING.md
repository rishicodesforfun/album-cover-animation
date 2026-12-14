# Contributing

## Branches

Work off `main` on a short-lived branch. Use a prefix that matches the change:

- `feat/` — a new feature
- `fix/` — a bug fix
- `chore/` — tooling, dependencies, docs, or other maintenance

Keep one feature per branch. Don't mix unrelated changes.

## Pull requests

1. Push your branch and open a pull request against `main`.
2. Fill in the pull request template.
3. Make sure CI (`build-and-test`) passes. The build and browser tests must be green before merging.
4. Squash merge the pull request.
5. Delete the branch after merge.

## Local checks

```sh
npm ci
npm run build
npm test
```
