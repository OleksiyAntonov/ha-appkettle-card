<!--
SPDX-FileCopyrightText: 2026 Oleksiy Antonov
SPDX-License-Identifier: Apache-2.0
-->

# Versioning

This page defines how the `appkettle-card` card is versioned and released.

## Version location

The single version source is `version` in `package.json`; `package-lock.json`
repeats it and must match. The documentation reads it from `package.json`.
The changelog is `CHANGELOG.md`.

Versions use [Semantic Versioning](https://semver.org/) in the form
`MAJOR.MINOR.PATCH` without pre-release or development suffixes, starting at
`0.1.0`.

## Which part to bump

| Part | Meaning |
| --- | --- |
| MAJOR | Incompatible configuration change |
| MINOR | New backwards-compatible option or control |
| PATCH | Bug fix without configuration change |

While the version is below `1.0.0`, breaking changes bump MINOR instead of
MAJOR.

## Changelog flow

The initial implementation leaves *Unreleased* empty. After that baseline,
add user-visible changes to the *Unreleased* section of `CHANGELOG.md`. A
bump turns those entries into a section `## [X.Y.Z] - YYYY-MM-DD` (local
date) and leaves an empty *Unreleased* section above it.

## Make targets

| Target | Effect |
| --- | --- |
| `make version-show` | Print the version |
| `make version-check` | Fail on an invalid version, a mismatching `package-lock.json` or a changelog whose newest released section differs from the current version |
| `make version-major`, `-minor`, `-patch` | Bump the version and release the changelog |
| `make version-bump PART=major\|minor\|patch` | Parameterised form of the targets above |

`make version-check` is part of `make check` and CI. A bump refuses to run
when the repository is inconsistent or the *Unreleased* section is empty. It
only edits files: run `make traceability` and `make check`, review the diff,
then commit and tag yourself; the targets never commit, tag or push.

## Releases

### Tag the release

1. Confirm that every requirement in the
   [traceability matrix](requirements/traceability.md) is `Verified`. Add
   changelog entries, bump the version, then run:

   ```bash
   make traceability
   make check
   uv run belaypin trace --require-verified
   ```

   Merge the release candidate into `main` by pull request and wait for its
   required checks.
2. Update the local `main` and check that it equals `origin/main`:

   ```bash
   git switch main
   git pull --ff-only
   git status        # "up to date with 'origin/main'", nothing to commit
   make version-show # appkettle-card X.Y.Z
   ```

3. Create an annotated tag on that commit and push only the tag:

   ```bash
   git tag -a vX.Y.Z -m "appkettle-card X.Y.Z"
   git push origin vX.Y.Z
   ```

Never move or reuse a published tag; release a new version instead.

### Publish

Start *Actions → Release → Run workflow* with **Use workflow from** set to
*Tags → vX.Y.Z*. Before building, it stops unless

- the run uses a tag, not a branch;
- the tagged commit is contained in `main`;
- the tag equals `v` plus the `package.json` version;
- the tag is the highest `vX.Y.Z` tag of the repository.

It then refuses stale traceability output or any requirement not marked
`Verified` and runs `make check`. Publishing waits for maintainer approval
in the `release` environment (*Review deployments → Approve and deploy*).
After approval it attaches `appkettle-card.js` to a GitHub release and
deploys the documentation (title `vX.Y.Z`) to
[GitHub Pages](https://oleksiyantonov.github.io/ha-appkettle-card/). Users
receive it with the next `ha-appkettle` release, after the integration pins it
with `make sync-card VERSION=X.Y.Z`.

If the GitHub release succeeded but Pages failed, fix the configuration and
**re-run failed jobs** on the same Actions run.

### Repository settings

1. **Tag protection.** An active tag ruleset for `v*` restricts updates and
   deletions and blocks force-pushes; creations stay allowed.
2. **GitHub Pages.** *Settings → Pages → Source* is **GitHub Actions**. In
   *Settings → Environments → github-pages*, allow only the **Tag** rule
   `v*`.
3. **Release approval.** *Settings → Environments → release* has the
   maintainer as **Required reviewer**, allows only the **Tag** rule `v*` and
   has **Allow administrators to bypass configured protection rules** off.

For the protected-branch, persistent `dev` branch and pull-request workflow,
see the [development workflow](development.md).
