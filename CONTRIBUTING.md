# Contributing to BES3 Workshop

Thank you for your interest in contributing to BES3 Workshop. Please read these
guidelines and [`AGENTS.md`](AGENTS.md) before submitting changes.

## Core Principles

1. **Language:** Write code, comments, documentation, tests and commit messages
   in English. English is the default. Maintain German UI, accessibility
   labels and report translations. Verify both languages in Demo.
2. **Hardware-free verification by default:** Develop and test using the
   built-in simulated demo and synthetic fixtures. Never commit real Bosch
   serial numbers (`NNNNN-NNNN-NN-XXX-NN-NNNN`), customer references, or
   private diagnostic captures.
3. **Preserve write-safety gates:** Changes to `src/protocol.js`,
   `src/messageTypes.js`, `web/transport-*.js`, `node/*`, write-policy logic,
   tiers, grants, `writeVerified`, writer locks, keepalive behavior, or
   protocol addresses require explicit maintainer approval and regression
   coverage.
4. **Preserve upstream licensing:** Keep MIT code licensing (`LICENSE`) and
   CC BY 4.0 data licensing (`LICENSE-DATA`, [`docs/sources.md`](docs/sources.md))
   distinct.
5. **Zero external runtime requests by default:** Do not add external scripts,
   stylesheets, fonts, or unapproved runtime `fetch`/`Image` URLs.

## Required Checks

Enable the repository pre-commit hook after cloning:

```bash
git config core.hooksPath githooks
```

Use Git, Bash (Git Bash on Windows) and Node 20 or 24. No package install is
needed for the checks. Stage intended files first so the filtered tree includes
new paths. Run the same command as CI from the repository root.

```bash
bash tools/gate.sh
```

The gate checks whitespace, script syntax, generated files, the application
and the filtered public tree. Look for `ALL GATES PASSED` and exit code zero.
To diagnose failures, run `node tools/check-all.mjs` for focused checks or
`node tools/check-workshop-light.mjs` for simulated transport regressions.

## Generated files

After an approved registry change, run these commands in order and review
the resulting diffs. Append `--check` to any command for a read-only comparison.

```bash
node tools/build-address-registry.mjs
node tools/build-address-docs.mjs
node tools/build-write-lab-tier-list.mjs
```

The demo builder is separate. Use only a synthetic JSON fixture with
`synthetic: true` and a `results` array. The command
`node tools/build-workshop-demo.js --synthetic fixture.json` replaces
`web/workshop/demo-data.js`. Review the generated data before staging.
Never use a customer export.

For changes to application behavior, update `POLICY.VERSION` in
`web/workshop/write-policy.js` and [the changelog](docs/CHANGELOG.md).
Use a minor version for features and a patch for fixes. Keep the recorded
test results in [write safety](docs/workshop-write-safety.md) accurate.
Documentation and tooling maintenance can keep the current app version.
