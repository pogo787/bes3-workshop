# Changelog

Versioning rule: bump the **minor** number for features and the **patch**
number for fixes. `POLICY.VERSION` in `web/workshop/write-policy.js` is the
single source of truth; every commit that changes behaviour bumps that version
and adds an entry here, newest first. The top entry below must match
`POLICY.VERSION` (a source check enforces this).

## 0.80.0 — 2026-12-15

- Download a compact browser ZIP with the application, offline support, licenses and attribution. Extract it and open `index.html`.
- Make GitHub Releases optional. The maintainer can publish the public source alone or request a version tag, changelog notes and a tested browser download after CI passes.

## 0.79.0 — 2026-12-15

- Add light, dark and mobile demo screenshots and two PDF previews to the README. Update the connection guide, diagnostic catalog instructions and write verification reference.
- Check generated files in the local and CI gates. Cover filtered trace exports, timing percentiles, dual-battery replacements and offline cache misses.
- Restore public file permissions from Git, keep private publication tools out of the public tree and require a trusted GitHub SSH host key.

## 0.78.0 — 2026-12-15

- Replay redacted trace events offline or explore a synthetic example. Compare filtered event counts, problems and reply timing with a second trace.
- Look up registry names and addresses from Log & Debug without opening a connection.

## 0.77.0 — 2026-12-15

- Add optional local workshop branding, bicycle reference, technician notes and service recommendations to private reports.
- Offer an opt-in last-batch appendix with per-step outcomes. Clear private details on session changes and exclude them from anonymous PDFs and short summaries.

## 0.76.0 — 2026-12-15

- Show the previous, requested and read-back values of each step. Count verified steps against the full plan and identify skipped or uncertain outcomes.
- Add session favourites, multi-word search and live result counts to Write Lab. Refresh read status from the current session.

## 0.75.0 — 2026-12-15

- Expand Core readings in Findings to check distance, service, fault memory and four measurements per battery. Distinguish missing, partial, declined, timed-out and invalid readings.
- Show lifetime energy and average energy per recorded full cycle where both counters support it.
- Compare distance and battery counters in saved readouts with matching identifiers. Filter raw differences by value or availability, including when identifiers are hidden.

## 0.74.0 — 2026-12-14

- Separate the report form and PDF preview lifecycle from the main interface. Clear drafts and hidden form contents on manual disconnect and session changes and omit private text before generating an anonymized PDF.
- Speed up zero-latency demo frames in the Node test harness. Keep real timers for delayed responses and test cancellation at a scenario boundary.

## 0.73.0 — 2026-12-14

- Refresh light and dark themes with translucent navigation, a mobile tab bar and opaque fallbacks for increased contrast and reduced transparency.
- Show a single experimental notice above the write tools. Keep operation evidence in the change review and preserve session consent and verification.

## 0.72.0 — 2026-12-14

- Use a monochrome chainring with a lightning cutout for the app icon. Draw one enduro eMTB design in the readout, setup and PDF.
- Link only to the project repository in diagnostic reports. Keep upstream attribution and the independence notice in the app and documentation.
- Add an offline range planner with ride mode selection and an adjustable reserve based on remaining energy.

## 0.71.0 — 2026-12-13

- Generate one full diagnostic PDF in either language, including hardware details and assistance settings. Keep customer information redacted by default.
- Align custom service fields, keep the selected local day and block invalid reminders before staging.
- Match language codes to the controller, limit start positions to the readout, validate retained walk speed and stop interpreting an isolated OEM flag as a light mode.
- Check every registry-writable address in the synthetic frame tests. Remove unused photo files and their embedded thumbnails.

## 0.70.0 — 2026-12-13

- Separated findings from pack measurements, distinguished unavailable reminders from cleared ones, and added bike context and pending counts to Write.
- Added direct Quick and Full scans, a phone tool picker and result filtering with chronological operation inspection.
- Put diagnostic findings before notes, followed by usage, components and batteries, then workshop configuration. Downloads use the exact preview file.
- Corrected signed clock encoding in both editors and signed measurement scaling. Incomplete Boolean payloads stay unknown.
- Reorganised the interface around Readout, Write, Report and Log & Debug. Added English and German localisation with a globe control.
- Added a searchable trace, redacted issue export, a guided tool navigator and readout shortcuts.
- Added staged whitespace checks and an offline public release rehearsal that verifies the no-reply identity.
- Added separate customer and workshop report presets, report language selection and revised A4 layout.

## 0.61.0 — 2026-12-12

- Removed the browser-only ride and maintenance diary. Bike statistics and service reminders remain available. Existing local entries are untouched.
- Added per-pack charging and light reserve readings, scan timing and a reminder during long scans.
- Refined report colours and bicycle artwork. Added SelfBike to Foundations & Acknowledgments as a feature reference.

## 0.60.0 — 2026-12-12

- Added battery checks and range estimates, ride history, a maintenance diary, local snapshots and readout comparison.
- Added guided settings, registry diagnostics and a shareable text summary.
- Added reviewable backup defaults for service, light startup and power ports.
  Applying a port change now preserves the dedicated boolean verification.
- Added opt-in offline use, text summaries and light and dark browser printing. Added traction and tensioner readings
  to the mode table and PDF where the bike reports them.
- Added guidance by reporting component for uncatalogued faults. Anonymised
  exports withhold extra scan values outside the normal read plan.

## 0.59.0 — 2026-11-20

- **Live bench port restoration:** Support restoring `DriveUnit.LOW_POWER_PORT_ACTIVE` and `DriveUnit.HIGH_POWER_PORT_ACTIVE` from an empty proto3 (`""`) OFF baseline via `08 00` / `Writers.portActive`, unblocking `live.ports.toggle-high` when the port starts OFF.
- **Full-hardware profile:** Wire `live.light.power-cycle` into the `full-hardware` and `acceptance` bench profiles; deduplicate blocked target names in skip reasons.
- **Runtime light cycle on Always-On bikes:** Temporarily switch `BIKE_LIGHT_CONFIGURATION` from `1` (Always-On) to `2` (Manual) during `live.light.runtime-cycle` and restore `1` in `finally`.
- **Test harness:** Stub `addEventListener`/`removeEventListener` on `FakeElement` in `tools/check-workshop-light.mjs` to eliminate the non-fatal `<details>` warning, and add regression tests for empty-baseline port restoration and `live.light.power-cycle` profile wiring.

## 0.58.0 — 2026-11-20

- **fix(dev):** `live.light.runtime-cycle` now stops after a failed Step 1 with an
  `inconclusive` outcome and an Always-On hint instead of requesting a second
  availability-bounce row beyond the approved manifest.
- **feat(dev):** New `live.light.power-cycle` bench scenario writes a bounded
  ±0.5 W light-port budget offset, verifies the read-back and restores the
  baseline in recovery.
- **fix(dev):** `live.ports.read` logs the optional `OEM_PORT_CONFIGURATION`
  (`0x1830`) without failing on `declined`/`unsupported`; LOW-power port disable
  ACKs that stay `08 01` across all staged reads are classified
  `firmware-locked-on` instead of failed.
- **feat(workshop):** `Writers.portActive` verifies power-port state from the
  decoded boolean, so a proto3 empty-off read-back reports `applied: true`.
- **feat(registry):** Confirmed `Uint8NormFactor10Message` schema for
  `BIKE_LIGHT_POWER`, hours for the power-on time registers, and boolean kind for
  both power-port registers. Added decoders for OEM field-3 configuration and
  walk-assist configuration.
- **feat(policy):** `LIGHT_POWER` is now `observed-working`: the register sets a
  12 V port power budget and StVZO reserve, not lamp dimming. Power-cycle the
  bike to apply a changed budget.
- **feat(ui):** Plain-English light configuration labels, an Always-On hint,
  Active/Off port pills, a one-line power-budget hint, a single-line PDF serial
  number and a persisted "Technical details (hex & addresses)" toggle.

## 0.57.0 — 2026-11-19

- **feat(dev):** Full Hardware Bench profile. One reviewed Run Everything pass
  now covers the readAll audit, the runtime light cycle in both directions, the
  light startup configuration, the service interval, both accessory power ports
  with staged re-reads, the empty-payload off probe, general settings, the
  system ID, the write lab and a read-only writable-register sweep.
- **feat(dev):** `POLICY.planLightToggle` is the single runtime ON/OFF plan for
  the Workshop UI and the Dev bench suite: one `LIGHT_SWITCH` to turn on, the
  `LIGHT_AVAILABLE` false/true bounce to turn off.
- **feat(dev):** Per-target recovery reconciliation. The combined report states
  every touched target once, marks it healthy only when the final read-back is
  `already-at-baseline` or `restored-verified`, and derives the recovery count
  from that reconciliation.
- **feat(dev):** The combined report carries the transport kind and a
  human-readable Markdown bench protocol, downloadable from Step 4.
- **feat(dev):** Optional Dev Auto-Approve for bench runs. It skips the per-write
  approval prompts only; the frozen manifest still bounds every write, every
  TX/RX frame is still logged, and recovery still runs.
- **feat(dev):** General Settings, Diagnostics and Hardware Sweep suites; port
  diagnostics classify an empty proto3 payload separately from `08 00`.

## 0.56.2 — 2026-11-18

- **fix(dev):** Live report accounting. `coverage` counts skipped rows
  separately from executed rows and counts rows that were never scheduled in a
  partially finished group; `allResultsIncluded` verifies unique result IDs and
  group membership instead of a tally derived from the same rows. A partially
  finished report no longer claims full coverage.
- **fix(dev):** Write evidence wording. A verdict reports engine application, the
  acknowledgment and the raw follow-up read as separate facts. It no longer
  claims a dispatch count (the public API exposes no frame counter) or a physical
  effect, and a same-value write states that changed-value acceptance was not
  tested.
- **fix(dev):** The generic negative case is policy-only and no longer calls the
  production writer; the writer boundary is exercised by a synthetic-adapter
  check, and payload validation covers the 65-byte oversize case.
- **fix(dev):** Removed the ID dry-check's unconditional `no-id-write` pass; the
  UUID codec and registry-readonly policy checks remain.
- **fix(dev):** The offline summary counts a `timed-out` scenario in `timedOut`
  only; it is no longer counted again as failed.
- **fix(dev):** The approval dialog is wider, bounded by the viewport and wraps
  long payloads. Its scenario list is the only scroll region: mouse, touch and
  keyboard scrolling reach every row, the list starts at the top on each open,
  and the checkbox and actions stay outside it. Very short viewports fall back
  to scrolling the whole dialog. Exact rows and approval checks are unchanged.
- **fix(dev):** Visible Dev clocks use the browser's local system time, and the
  text export labels event rows as local system time. Export start/end ISO
  values, JSON timestamps and filenames keep their existing UTC conventions;
  no stored timestamp is shifted.
- **fix(workshop):** The live BLE bike-time row uses the same local formatter as
  the main readout. The value still comes from the bike; this is presentation
  only and does not synchronize it. Machine and export fields are unchanged.
- **fix(workshop):** Light-power wording. The Configuration card labels the
  `0x1822` field an experimental input range and states that it is a
  configuration value, not measured lamp power: a matching read-back does not
  establish electrical output or persistence, the range is not a compatibility
  guarantee, and 18 W is an upper bound rather than a recommendation. The
  approval effect text no longer calls it a 12 V rating or a model-specific
  limit. The validator range, rounded-tenths encoding, writers and protocol
  behaviour are unchanged.
- **feat(dev):** The light-power scenario is an isolated, operator-selected
  synthetic encoding comparison rather than an automatic hardware sweep. Run
  Everything profiles exclude it, each step holds 15 s and stops between rows,
  and no electrical measurement is claimed. The synthetic values are test
  vectors, not recommended lamp settings.
- **feat(dev):** The private Dev workbench separates connection and test
  controls from results and diagnostics. Results and trace sit side by side
  from 1120 px and stack below that; the results table scrolls horizontally in
  its own labelled region, and the header stops sticking in very short windows.
  Layout and CSS only: no runner, modal, profile or write logic changed.
- **fix(release):** `tools/public-tree.mjs` no longer deletes a supplied output
  path. It requires a new leaf directory under an existing parent, resolves the
  parent and repository before the containment check, and refuses nonregular or
  redirected tracked inputs. The output is still a working-tree copy, so publish
  from a clean detached checkout and only on successful exit.
- **test:** `tools/check-workshop-light.mjs` reports **281 passed, 0 failed,
  0 skipped**. New checks cover coverage accounting, the disconnected
  `prepare()` refusal, the policy-only negative case, the synthetic writer
  boundary, the ID dry-check and the timed-out summary count. The
  writer-boundary check uses the simulated transport only.

## 0.56.1 — 2026-11-17

- **feat(dev):** Synthetic full-write Demo acceptance. `live-acceptance-fixture.js`
  seeds supported nonempty baselines (light, service due, both power ports, a
  valid matching UUID on both ID components) and the new `full-write-demo`
  profile runs the light, service, port, generic same-value smoke and valid-ID
  scenarios, then a final read-only comparison of every frozen baseline target,
  without touching hardware. Unsupported operations are not forced;
  the report separates **requested / eligible / executed / skipped** groups and
  scenarios with reasons, so a healthy runner is never presented as complete
  feature coverage.
- **feat(dev):** Evidence fields stay separate: `engineApplied`,
  `exactRawMatch`, `interpretedOutcome`, `physicalObservation` and
  `recoveryOutcome`; production `applied` is unchanged. An empty payload stays
  ambiguous for uncertain port registers and is not generalised into a claim
  about every protocol type. The same-value smoke says only “Observed one
  dispatch; follow-up read matched requested existing bytes.”
- **test(dev):** Ten independent synthetic lifecycle checks: a possibly
  transmitted write that throws is still tracked and recoverable; a stop inside
  a multi-step plan prevents the later step; a queued mutation is cancelled
  before transmission; recovery is withheld while I/O may still write; a
  recovery timeout halts later mutation groups; abort during recovery prevents
  later recovery frames; a newer value after preflight invalidates the stale
  operation; a reconnect never revives the old manifest; maximum duration does
  not block bounded recovery; unresolved I/O is reported unresolved. A returned
  `Promise.race` or a swallowed rejection is not accepted as proof that the task
  stopped: the runner waits a bounded time for quiescence and records
  `quiescent: false` when it does not settle.
- **feat(dev):** Report integrity is machine-readable: every child result is
  present, mutations and recoveries are tied to manifest entries, finalisation
  follows the bounded recovery decision, unknown outcomes are never marked
  verified, exactly one automatic download is claimed per terminal path, manual
  download stays available, the exported JSON parses and totals reconcile, and
  raw trace exports are marked sensitive. Session references are opaque; the
  authorization token is not exported and identifier baseline bytes are masked.
- **test:** Private/public accounting is explicit. The private harness reports
  executed and skipped counts; a private checkout fails when a required private
  file is missing; in the public tree the private-only checks are skipped and
  never counted as successful execution. The public-tree build positively
  asserts that `dev.html`, `web/dev` and `docs/dev` are absent and that public
  entry points do not reference the private workbench.
- **test:** `tools/check-workshop-light.mjs` reports **275 passed, 0 failed,
  0 skipped**. The end-to-end acceptance and lifecycle checks use the simulated
  transport only — no browser, USB or BLE.

## 0.56.0 — 2026-11-16

- **feat(dev):** Evidence model rewritten. A read is now `explicit-on`
  (`08 01`), `explicit-off` (`08 00`), `empty`, `other` or `unavailable`.
  **An empty payload is never interpreted as off, as `08 00`, or as a proto3
  default.** `classifyWrite()` keeps the acknowledgment, the engine's fresh
  read-back and the raw bytes as separate facts; an ACK without a read-back is
  `inconclusive`, and a known byte mismatch is `failed`.
- **feat(dev):** Stability classification is separate from completeness and
  returns `stable-empty` / `stable-nonempty` / `changed` / `single-sample` /
  `unavailable`. One successful sample cannot establish stability. The
  rejected `empty-default-false` refinement is gone.
- **feat(dev):** `live-runner.js` — baseline snapshots are immutable, bound to
  the session token and mode that produced them, and record `restorable` /
  `restorableReason` per target. Recovery restores only touched targets, maps
  each target to one supported writer, and is verified by a fresh read-back.
  Outcomes: `already-at-baseline`, `restored-verified`, `restore-unconfirmed`,
  `restore-failed`, `recovery-not-attempted-session-lost`,
  `recovery-not-supported`, `recovery-aborted-by-user`. Scenario results now
  carry `terminationReason`, `functionalOutcome` and `recoveryOutcome`.
- **feat(dev):** `ctx.check()` collects verdicts without throwing, and
  `ctx.setOutcome()` applies one aggregate outcome after recovery. An all-no-op
  scenario is `inconclusive`, never a passed round-trip.
- **feat(dev):** Stop lifecycle split into **Stop tests and recover** (recovery
  remains allowed on the original session) and **Abort further writes**
  (recovery is also stopped). Neither retracts a frame that was already
  transmitted, and the recovery token bypasses only the Dev stop flag — never
  the engine's session, authorization or approval gates.
- **feat(dev):** All live suites rewritten to the new API: light plans are
  judged step by step, service writes restore only `SERVICE_DUE`, ports treat
  empty as ambiguous, and ID reads validate decoded UUIDs, never match two
  invalid values and mask identifiers. No ID write or sync is performed.
- **feat(dev):** New `live-suite-generic.js` — negative authorization tests
  (reserved and unknown generic targets are rejected before I/O) and an
  optional frozen-allowlist same-value smoke test. The public API exposes no
  wire-frame counter, so the suite reports that capability gap instead of
  inventing a frame count.
- **feat(dev):** New `live-orchestrator.js` — **Run Everything** with three
  profiles (Fast Demo / Fast Live / Extended), one reviewed approval, sequential
  execution, per-group verified recovery, and one combined JSON download
  (`bes3-dev-run-all-<ISO>-<short-run-id>.json`) plus a persistent manual
  re-download button. Read-only preparation captures the baseline and resolves
  every exact write payload **before** approval. The frozen manifest binds the
  run ID, session token/mode, exact operation/component/register/payload rows,
  bounded use counts, optional branches, recovery rows and a maximum duration.
  The runner refuses any step that is not covered by those grants, in Demo as
  well as Live. A group whose recovery is not verified halts the remaining
  mutation groups and is reported as unresolved. The report is finalised and
  downloaded once on completion, failure, stop or handled fatal error, and
  records `terminationReason`, `incomplete`, `halted`, `unresolvedTargets` and
  per-scenario event logs. Electrical light-power variants, redundant restore
  scenarios and the unselected high-power port are excluded from auto-run.
  Refused when no bike or demo session is connected.
- **fix(dev):** `live-ui.js` no longer overwrites `BES3DevLiveRunner.onDebugLog`,
  so wire frames reach the run log and JSON export again. Download URLs are
  revoked after the download starts instead of immediately.
- **fix(dev):** `live-suite-service.js` used `ctx.ctx.readKey`; the ID suite
  asserted the wrong tier (`blocked` instead of `registry-readonly`).
- **fix(dev):** Offline summary counts no longer have an unreachable
  `timed-out` branch and now report inconclusive, skipped, unsupported and
  unknown separately.
- **test:** `tools/check-workshop-light.mjs` adds evidence-model, orchestrator,
  end-to-end live-runner, manifest-bound grant, stop/finalisation, quiescence and
  generic-writer frame-count checks; the suite reports **263 passed, 0 failed**.
  The end-to-end checks run the real engine against the simulated transport only
  — no browser, no USB, no BLE.

## 0.55.5 — 2026-11-15

- **feat(dev):** Ports suite — after any **disable write that ends
  `inconclusive`**, a read-only stability triage re-reads the same register at
  +5 s and +15 s, plus +60 s when the new **Extended re-read triage** checkbox
  is enabled. Each re-read logs elapsed ms since the write, raw hex, decoded
  value, response status, payload length and a note that the MCSP numeric
  StatusCode byte is not exposed by the public `W.readKey` API. Raw transport
  frames remain visible in the trace via the existing `Bes3DebugLog` hook.
- **feat(dev):** `live-write-helpers.js` — new `triageInconclusive()` (staged
  re-reads, honours `ctx.stopped`, never writes) and pure `classifyStability()`
  returning `stable-empty` / `stable-unchanged` / `changed` / `unknown`. A
  `stable-empty` result refines the verdict sub-class to
  **`inconclusive/empty-default-false`**.
- **fix(dev):** `evaluateVerdicts()` now routes its verdict through
  `ctx.assert(false, …)` / `ctx.inconclusive(…)`, so **assertCount is no longer
  0** for scenarios that performed verdict checks; inconclusive verdicts are
  logged at severity `warn` with no thrown stack, and the structured verdict is
  kept in the result.
- **feat(dev):** `dev.html` + `live-ui.js` — "Extended re-read triage (+60 s)"
  checkbox (default **off**, forced off for an orchestrated Run Everything via
  `window.BES3DevSetExtendedPolling(false)`).
- **feat(dev):** `dev-logger.js` — text export summary now reports every status
  separately (passed / inconclusive / failed / timed-out / cancelled / skipped);
  previously `inconclusive` was silently dropped from the counts.
- **feat(dev):** New self-test `live.self.stability-classify` covering
  `stable-empty` → `empty-default-false`, `stable-unchanged`, `changed` and
  `unknown`.
- **chore:** Port toggle scenario timeout raised to 180 s to accommodate the
  standard +5 s/+15 s triage (engine/policy verification unchanged).
- **docs:** Distribution check now also asserts `triageInconclusive` and
  `classifyStability` are exported by `live-write-helpers.js`.

## 0.55.4 — 2026-11-15

- **feat(dev):** Introduce `inconclusive` as a distinct fourth status in the
  live runner, separate from `passed`/`failed`/`cancelled`. A scenario whose
  write was ACKed but not engine-confirmed (either `inconclusive/semantic` for
  proto3 empty=08 00 equivalence, or `inconclusive/mismatch` for real value
  disagreement) is now status `inconclusive` — never `passed` or `failed`.
- **feat(dev):** `web/dev/live/live-write-helpers.js` — new shared helper module
  (`window.BES3DevWriteHelpers`): `classifyWrite`, `evaluateVerdicts`,
  `restorePort`, `logFinalSummary`, `portIsEnabled`, `portIsOff`.
  `evaluateVerdicts()` defers the final verdict across all write steps (enable +
  disable both run), then throws `_isInconclusive` or `_isAssertion` accordingly.
  Always produces at least one explicit assertion.
- **feat(dev):** `live-runner.js` — `ctx.inconclusive(reason)` throws
  `{_isInconclusive:true}` → runner sets `status='inconclusive'`. Added to
  `makeAssertions()`, `ctx`, `catch` block, and `buildSummary()` counts.
- **fix(dev):** `live-suite-ports.js` — rewritten using `evaluateVerdicts`:
  both toggle steps always run (deferred verdict); no-op detection before each
  write; always-restore in `finally`; structured FINAL SUMMARY log.
- **feat(dev):** 5 new Live Self-Test scenarios: `inconclusive-status` (verifies
  `ctx.inconclusive()` produces inconclusive status), `write-classify-passed`,
  `write-classify-inconclusive-semantic` (simulates BRC3100 empty read-back),
  `write-classify-failed-no-ack`, `write-unchanged-mode-demo` (uses
  `Bes3WorkshopDemo.setMode('unchanged')` as the fake transport).
- **feat(dev):** `live-ui.js` — amber `~` icon and `b-inconclusive` badge for
  inconclusive results; summary bar shows `~N inconclusive` count.
- **feat(dev):** `dev-logger.js` — `exportText` uses `INCO` badge for
  inconclusive scenarios; separate count from failed.
- **feat(dev):** `dev.html` — amber `.b-inconclusive` CSS badge and table row
  style; loads `live-write-helpers.js` before suite files.
- **fix(dev):** `check-workshop-light.mjs` distribution check extended:
  verifies `live-write-helpers.js` exists and exposes `BES3DevWriteHelpers`,
  `classifyWrite`, `evaluateVerdicts`. Suite count unchanged at 243.

## 0.55.3 — 2026-11-15

- **fix(dev):** Rewrite port toggle scenarios with proper three-class verdict
  system (passed / inconclusive / failed) and always-restore logic.
  - `classifyWrite(result, afterEntry, expectedHex)` — distinguishes:
    - `passed`: acked=true, applied=true, read-back confirmed
    - `inconclusive/semantic`: acked but read-back empty vs intended `08 00`
      (proto3 default false; write very likely applied; does NOT hard-fail)
    - `inconclusive/mismatch`: acked but genuinely different value (hard-fail)
    - `failed`: not acked, blocked, or transport error (hard-fail)
  - Every write step now uses `portIsEnabled()`/`portIsOff()` to skip no-op
    writes (empty == off semantics at the dev-test level).
  - `restorePort()`: always restores the pre-test raw value via the normal
    `ctx.runWrite` / `W.runPlan` approval path in a `finally` block.
  - Structured `FINAL SUMMARY` log per scenario: before, enable/disable
    verdicts, restored yes/no, "bike state vs baseline" note.
  - All `W.readKey` calls already migrated to `ctx.readKey` (0.55.2).
- **feat(dev):** Auto-capture baseline before every write suite if none exists
  (`live-ui.js onRunWriteSuite`). Prevents scenarios from running a restore
  step with nothing to restore to.
- **doc:** Item 1 proposal (not applied): narrowly-scoped `empty ↔ 08 00`
  equivalence in `Writers.generic` read-back match function in `engine.js`.
  Exact diff, required tests, and risk documented in conversation; requires
  explicit approval before implementation.

## 0.55.2 — 2026-11-15

- **fix(dev):** Fix critical cancellation bug in `live-runner.js`: `runOne()`
  `finally` block was setting `cancelToken.cancelled = true` (the shared
  run-level token), so completing any one scenario immediately cancelled all
  remaining ones. Fix: introduce a per-scenario `scToken` with its own
  `_stopped` flag; timeout and finally only set `scToken.stop()`, never the
  run-level token. The run-level token is now exclusively set by the user's
  Stop button (`LR.cancel()`).
- **fix(dev):** Add per-scenario stop flag (`ctx.stopped`, `ctx.readKey`,
  `ctx.runWrite`) checked before every I/O call. A timed-out or stopped
  scenario cannot start a new read or write after `Promise.race` resolves.
  Orphaned scenario promises are silenced with `.catch(() => {})` to prevent
  unhandled rejections.
- **feat(dev):** Add `web/dev/live/live-runner-selftests.js` (4 self-tests in
  the "Live Self-Tests" suite): `stop-flag-clean`, `assertion-fails-no-cancel`,
  `pass-after-fail`, `readkey-in-demo`. Run with Connect Demo; expect all 4 to
  run in sequence with `assertion-fails-no-cancel` failing but not cancelling
  subsequent scenarios.
- **feat(dev):** All suite files now use `ctx.readKey()` wrapper (instead of
  `W.readKey()` directly) so the stop flag is checked before every read.
- **feat(dev):** Write scenarios now carry a `registerSummary` field. The
  approval modal lists all scenarios in the suite (read + write, in order) with
  write scenarios marked `✎` and their register/op/payload description.
- **fix(dev):** `check-workshop-light.mjs`: distribution check for live runner
  extended to also verify `live-runner-selftests.js` exists (same check, new assertion). Suite count unchanged at 243.

## 0.55.1 — 2026-11-15

- **fix(dev):** Fix approval modal "Confirm & Run" button not being clickable.
  Root cause: modal was appended inside `#live-panel`; now appended directly
  to `document.body` so it is completely independent of any parent's
  `display:none` state. Added a mandatory confirmation checkbox that must be
  checked before the OK button is enabled — prevents accidental clicks and
  clarifies the write intent.
- **fix(dev):** Add persistent connection status badge in the sticky page header
  (colour-coded dot + label: Not connected / Demo / Live — bike model).
  Added "EXPERIMENTAL: ON/OFF" badge next to it. Both update on every engine
  `change` event.
- **feat(dev):** Reorganise `dev.html` into a clear four-step workflow (1 Connect,
  2 Run Tests, 3 Results, 4 Trace & Export). Mode tabs (Live Bike / Offline)
  live inside Step 2. Write suites each get their own run button (Bike Light,
  Service Interval, Power Ports, etc.) so the user knows exactly what will run.
  Auto-Restore Baseline checkbox runs `LR.restoreBaseline()` automatically after
  each write suite. Emergency Stop / Restore Baseline Now are always reachable.
- **feat(dev):** All disabled buttons carry a `title` tooltip explaining why they
  are disabled ("Connect a bike or Demo first", "Enable Experimental Writes first").
- **feat(dev):** Unified trace panel (Step 4) shared by both live and offline
  runners. Filterable by All / Errors / Wire TX-RX / Assertions. Export buttons
  in Step 4 export whichever run (live or offline) completed last.
- **fix(dev):** `dev-ui.js` wires event listeners onto HTML-provided buttons
  rather than re-building them, removing button duplication. `buildTracePanel()`
  removed; trace appends to the shared `#trace-events` container.

## 0.55.0 — 2026-11-15

- **feat(dev):** Live Hardware & Workshop Feature Test Workbench in `dev.html`.
  Adds a first-class "Live Bike" mode alongside the existing "Offline / Synthetic"
  mode. The page now loads the full production stack (engine, transports, protocol,
  write-policy, demo) and intercepts `Bes3DebugLog` for wire-level tracing.
  - **Connection bar**: Connect USB (`W.connect()`), Connect BLE-MCSP
    (`W.connectBleMcsp()`), Connect Demo (`W.startDemo()`), Disconnect.
    Live status pill, experimental-writes opt-in with warning banner, and
    Snapshot Baseline / Restore Baseline buttons.
  - **Baseline capture/restore** (`BES3DevLiveRunner.captureBaseline/restoreBaseline`):
    snapshots key writable registers (BIKE_LIGHT, BIKE_LIGHT_AVAILABLE,
    BIKE_LIGHT_POWER, SERVICE_DUE, ports, BIKE_IDs) and restores them via
    the production write pipeline including all authorization gates.
  - **Live runner** (`web/dev/live/live-runner.js`): sequential scenario execution
    against `window.Bes3Workshop`, scoped batch-approve for live-mode `runPlan`
    calls (approves only pre-listed op+bytes combinations), wire tracing via
    `Bes3DebugLog` hook, engine `change` event logging, per-step TX/RX logging.
  - **6 live feature suites** (`web/dev/live/live-suite-*.js`, 21 scenarios):
    - Read/Diagnostics (3): readAll, snapshot key registers, probe-remote
    - Bike Light (5): read state, toggle ON via planLight, toggle OFF (bounce),
      power variants 1.0/5.0/12.0/15.0/18.0 W, restore from baseline
    - Service Interval (5): read, set +1500 km, set +1 year, clear, restore
    - Power Ports (4): read, unchanged-detection, toggle-low, toggle-high
    - ID / System ID (2): read both BIKE_IDs with match check, dry-check tier/payload
    - Write Lab / Generic (2): read-only probe of registry-readonly register, tier distribution
  - **Pre-run approval modal**: write suites show a summary of write scenarios
    before execution; batch-approve scopes the engine's approval callback to
    exactly the pre-listed step op+bytes pairs.
  - **Live UI** (`web/dev/live/live-ui.js`): connection bar, mode tabs
    (Live Bike / Offline Synthetic), live scenario list, live trace panel with
    follow-tail, JSON/text export with ISO timestamp.
  - **Wire logging**: all `Bes3DebugLog.log` calls are captured and forwarded to
    the live trace panel; engine `change` events log session mode and canMutate.
  - `check-workshop-light.mjs`: +1 distribution check for live runner files
    (suite count 242 → 243).

## 0.54.0 — 2026-11-15

- **feat(dev):** Phase 3 Dev/Diagnostics workbench expansion.
  - Fix `proto.hex-utils`: `encodeBoolArg(false)` correctly returns `[]` (proto3
    default omission); scenario updated to assert `length === 0`.
  - Fix `session.demo-lifecycle`: `sessionMode()` returns `'file'` as base state
    (never `'idle'`); scenario corrected.
  - **Timestamped export filenames**: JSON and text exports now include an ISO
    timestamp, e.g. `bes3-dev-run-2026-11-15T17-30-00.json`.
  - **New scenario suite: Transports** (`web/dev/scenarios/transports.js`, 9
    scenarios): WebUSB full/stall/short/reject write paths, ACK timeout (10
    polls), error ACK byte, post-transfer controlTransferIn failure; BLE-MCSP
    split-notification reassembly, two-frames-in-one-notification, oversized
    fragment cap and recovery; BLE Live Data decode from known fixture.
  - **New scenario suite: Import/Privacy** (`web/dev/scenarios/import-privacy.js`,
    6 scenarios): valid import, malformed JSON / bad tool / invalid date,
    `__proto__` / `constructor` key rejection, hostile HTML strings preserved as
    text, anonymization masking, imported readout read-only.
  - **New scenario suite: Config/Policy** (`web/dev/scenarios/config-policy.js`,
    6 scenarios): `validateLightPower` bounds and type checks, `validateHexPayload`
    canonical form and error cases, `writeLabNextStep` full state machine,
    `judgeWrite` all outcome combinations, `genericTier` unknown/readonly/map,
    `encodeServiceDue`/`decodeServiceDue` round-trip and boundaries.
  - **New scenario suite: UI/Report** (`web/dev/scenarios/ui-report.js`, 2
    scenarios): `Bes3WorkshopReport.build()` loads and runs without triggering
    `jsPDF.save()` (download is explicit user action); empty-state build
    completes without throwing.
  - **Runner self-tests** (+2): `self.cancel-token-rejects-sleep` verifies
    cooperative cancellation at sleep boundaries; `self.log-events-cap` verifies
    the MAX_EVENTS cap, dropped counter, and truncated flag.
  - `dev-runner.js`: added script paths for `issues`, `reportPdf`, `usbAck`,
    `webusb`, `webble`, `webbleMcsp`; added `'report'` script set; exposed
    `getScript(key)` for transport scenarios that need custom fake navigators.
  - `check-workshop-light.mjs`: +1 distribution check (all 8 scenario files
    present in private tree); suite count 241 → 242.

## 0.53.0 — 2026-11-15

- **feat(dev):** Add private Dev / Diagnostics workbench tab (`dev.html`,
  `web/dev/`). A standalone browser page that runs registered functional
  test scenarios sequentially against isolated production code sandboxes —
  no real hardware required. Features: per-scenario synthetic sandbox via
  `new Function('window','navigator',src)` (mirrors `check-workshop-light.mjs`
  isolation pattern), hardware traps (`navigator.usb/bluetooth` undefined,
  USB transport factory throws), fast-forward cooperative cancellation,
  structured logging with safe serialization of circular/TypedArray/BigInt/
  Infinity values, JSON and text export, and a live trace panel. Phase 2
  vertical slice covers 13 scenarios in 4 suites: Protocol (3), Session (2),
  Writes (3), Self/infrastructure (5). Excluded from the public release tree
  via `tools/public-exclude.txt`; 5 new distribution checks added to
  `tools/check-workshop-light.mjs` (suite count 236 → 241).

## 0.52.1 — 2026-11-14

- **fix(ui):** The two separate API availability hints (one for WebUSB, one for
  Web Bluetooth) are merged into a single combined notice. When both APIs are
  unavailable for the same reason (e.g. insecure HTTP origin), the user now
  sees one notice that says "WebUSB and Web Bluetooth are not available" with
  one set of Edge flag instructions rather than two identical blocks.
  The `<div id="apiHintUsb">` / `<div id="apiHintBt">` containers in
  `index.html` are replaced by a single `<div id="apiHint">`.

## 0.52.0 — 2026-11-14

### WP2 — Verified writes over BLE MCSP

- **feat(ui):** Configuration tab is now enabled for BLE MCSP sessions. The
  `writeTab.disabled = isBle` blanket lock is removed. The connection pill
  reads "Connected (BLE MCSP)" instead of "Connected (BLE, read-only)". The
  write-view banner is now an informational note about higher latency rather
  than a hard read-only blocker. The reconnect picker note is updated to
  match.
- All write safety gates remain transport-agnostic: `writeVerified`,
  `judgeWrite`, one-shot grants, single-writer lock, typed-name confirmation
  and independent read-back apply equally to BLE MCSP. Transport-aware
  settle/re-read timing (1500 ms + 1500 ms + 2000 ms third look) was already
  in place since 0.51.5.

### WP3 — Read-only assist-mode fallback probe (experimental, 0x183E → 0x108B)

- **feat(engine):** After reading the active assist-mode list (0x184E),
  `readAssistModes` now also reads `REQUIRED_ASSIST_MODES_UPPER` (0x183E) and
  calls `GET_ASSIST_MODE_INFORMATION` (0x108B) for any config-id not already
  in the active set. Results are stored in `state.extraAssistModes` separately
  from `state.assistModes` — the existing ride-statistics path is unchanged.
  This is a read-only probe; no new write operations are introduced.
  **Status: experimental / not hardware-verified** — based on BikeBridge
  research reference (read-only; no code copied). May not return additional
  modes on all firmware versions.
- **feat(ui):** If `extraAssistModes` is non-empty, an "Additional modes
  (experimental, 0x183E)" section appears on the Overview below the existing
  assistance-modes table, showing config-id and short name.
- `state.extraAssistModes` is exported, reset on import, and cleared with
  `state.assistModes` across all session transitions.

### Tests

- `WP2 source`: source-level check that the old BLE read-only tab lock is gone
  and a latency notice replaces it.
- `WP2 engine`: engine test confirms `canMutate=true` for ble-mcsp + exactly
  one mutation frame per write with correct ack/apply result.
- `WP3 engine`: test confirms `GET_ASSIST_MODE_STATISTICS` (0x108C) is never
  called with ids from 0x183E; the no-unexpected-stats-call invariant is
  enforced even when the fake transport does not serve 0x108B responses.
- Suite: **236** (was 233).

## 0.51.16 — 2026-11-11

- **fix(transport-webusb):** `transferOut` result is now inspected before
  entering ACK polling. A stalled bulk OUT (`status === 'stall'`) or a short
  write (`bytesWritten < padded.byteLength`) now throws immediately with
  `transferred = false`, so the engine correctly reports "never sent" rather
  than "possibly sent". Previously the `USBOutTransferResult` was discarded
  and `transferred = true` was set unconditionally.
- **fix(transport-node-usb):** ACK busy check now includes `ack[0] === 3`
  (endpoint state) in addition to `ack[1] === 3` (acknowledgement kind),
  matching the browser `ackState` helper added in 0.51.13.
- **docs(ROADMAP):** Replaced pre-0.5.0 "Done (this batch)" section with a
  current-state "Completed" list. Consolidated Near/Mid-term items; removed
  completed-in-0.5.0 and historical batch notes.
- **docs(check-workshop-light):** Added a classification header above the
  source-level checks block identifying which checks are safety tripwires
  (write-path structural boundaries) vs. cosmetic/labeling checks. Reduces
  confusion when a UI change breaks a cosmetic check.
- **test:** Two new USB transport tests: stalled bulk OUT is not marked
  transferred and does not enter ACK polling; short bulk OUT likewise. One new
  Node transport test: endpoint-state byte-0 = 3 triggers retry and exhausts
  all 10 polls. Suite: **233** (was 230).

## 0.51.15 — 2026-11-10

- **fix(ui):** `portChanges` now treats an empty read-back payload (proto3
  implicit zero) as semantically equivalent to explicit `08 00` when deciding
  whether a port already matches the requested state. Previously a register
  that read back as empty while `choice='disable'` would always stage a
  redundant disable write, contradicting the documented promise "a port whose
  freshly read payload already matches is never written."
- **fix(ui):** Removed misleading `continueOnFailure: true` from the last step
  of the light-toggle off path. The flag has no behavioral effect on the final
  step (no subsequent step exists); a clarifying comment replaces it.
- **fix(tools):** `export-for-review.mjs` now prints an explicit privacy
  warning to stdout when run, and embeds a warning in the output file header.
  The script is also added to `public-exclude.txt` so its developer-path
  references do not trigger the public-tree privacy scan.
- **fix(engine):** `importWorkshop` now has a comment explaining why
  `json.log` is intentionally not restored — to prevent imported write history
  from misleading the user about the current session's activity.
- **docs:** ROADMAP.md documents the `continueOnFailure` exception to the
  stop-on-first-unverified rule, listing the exact permitted scope.
- **test:** Added behavioral regression test for the `portChanges` empty-payload
  fix: verifies that an empty-hex port read (implicit off) is not staged for
  disable, while an explicit-on read is. Suite: **230** (was 229).

## 0.51.14 — 2026-11-10

- **fix(report-pdf):** Cadence bar was capped at 83% because the percent
  result of `cadenceFill()` was divided by 120 instead of 100. Bar now
  correctly reaches full width at 120 rpm.
- **fix(engine):** `drain()` now catches `readNextFrame` throws; an
  unexpected transport error no longer propagates as an unhandled rejection.
- **fix(engine):** `probeRemoteRegisters()` now checks `ctxCurrent` before
  storing results, so a transport loss during the probe cannot overwrite the
  cleared state set by `handleTransportLoss`.
- **fix(engine):** `handleTransportLoss` now always resets `state.mode`
  regardless of whether the prior mode was `'demo'`.
- **fix(engine):** `rawRead` / `rawReadWithAttempts` now accept per-transport
  timeout and attempt parameters; BLE-MCSP sessions use 5 attempts with
  700 ms / 1000 ms timeouts (was 3 × 450/700 ms for all transports).
- **fix(engine):** `runPlan` grant now uses `steps[i].bytes != null` as the
  existence check and normalises empty string to `'(empty)'`, so a step with
  an explicit empty payload is never incorrectly blocked by the approval gate.
- **fix(engine):** `BIKE_LIGHT_CONFIGURATION_OEM` (0x181F) now has its own
  `decodeField1Varint` branch, matching `BIKE_LIGHT_CONFIGURATION`.
- **fix(ui):** `promptReconnect` sets `connectAttemptInProgress = true`
  before opening the dialog, closing a race where a concurrent "Connect USB"
  click could start a second session while the picker was open.
- **fix(ui):** Light toggle hint now distinguishes `available === null`
  (unknown) from `available === false` (disabled). Apply button label and
  colour also corrected for the unknown state.
- **fix(ui):** `applyLight` wraps `lightSteps()` in try/catch; an unknown
  op no longer silently drops the Apply action.
- **fix(ui):** `serviceTarget()` sanitises NaN timestamps from invalid date
  inputs so a malformed custom date cannot reach `encodeServiceDue`.
- **fix(ui):** `previewPdf` creates the new object URL before revoking the
  old one, preventing a brief stale reference.
- **fix(ui):** Progress bar `pct` guarded against NaN when total is zero.
- **fix(ui):** `"live via USB"` label in the overview now correctly shows
  `"live via Bluetooth (MCSP)"` or `"live via Bluetooth (Live Data)"` for
  non-USB sessions.
- **fix(issues):** `strip()` now also decodes `&lt;`, `&gt;`, `&quot;`, and
  `&#160;` / `&#xA0;` from Bosch error catalog HTML.
- **fix(usb-ack):** `ackState` now also checks `bytes[0] === 3` (endpoint
  state) as the comment documents, not only `bytes[1]`.
- **fix(connection-doctor):** `InvalidStateError` and "no longer connected"
  messages are now classified as `open-failed` with appropriate advice,
  rather than falling through to the generic handler.
- **fix(write-policy):** `planLight` guards use `== null` (catches both
  `null` and `undefined`) instead of `=== null` for `current.available`.
- **fix(demo):** Light switch prerequisite now uses `p[1] !== 0x00` for
  consistency with `boolTrue()`, accepting any valid non-zero protobuf bool.
- **refactor(engine):** Extracted `idleOrFile()` helper for the repeated
  `Object.keys(state.values).length ? 'file' : 'idle'` expression (10 uses).
- **refactor(ui):** `ok()` and `val()` reduce V() lookup count per call.
  `yn` shadow renamed `ynBool` in `bleLiveCard`. `tr` shadow renamed
  `topReconnectBtn`. `reconnectModes()` destructures `apiAvail()` once.
  `portPayloadLabel` references `PORT_PAYLOAD` constants. Redundant ternary
  in `pendingItem` removed. Dead `PENDING_TIER_LABEL` entries removed.
  `entryReadable(null)` now returns `false`. `indexOf` → `includes`.
  `btnReread` / `btnDisconnect` cached. `evidence` uses `?? 'Untested'`.
  `runFor` error message clarified. `serviceReasons` computed once.
  `?? null` replaces `=== undefined ? null :` pattern. Dead `wlNoMatch` id
  removed. Duplicate "max 64 bytes" hint removed. Indentation fixed.
  Arrow wrapper functions removed. `entry.unit` escaped in Write Lab label.
- **refactor(report-pdf):** Dead `GEO.lamp` coordinate removed.
- **refactor(css):** `api-hint` spacing tokens use `var(--s1)` instead of
  hardcoded `4px`.
- **docs:** WORKSHOP.md toggle description corrected (bounce only for off,
  not both directions).
- **test:** Cadence test updated for `/100` fix. `writeLabResultsHtml`,
  `demoNoticeHtml`, `writeLabFriendlyInput` added to SCANNED_HELPERS;
  stale `banner` and `stamp` removed from SAFE_FRAGMENTS. check-all now
  has 279 checks (was 276). Suite count unchanged at 229.

## 0.51.13 — 2026-11-10

- **fix(demo):** `demo.js` now handles explicit `08 00` for false in addition
  to empty payload when checking BIKE_LIGHT prerequisites and clearing the
  light state on BIKE_LIGHT_AVAILABLE=false. Writers send `[0x08, 0x00]`
  since 0.51.9; the demo was still checking `!p.length` (proto3 implicit).
- **fix(ui):** `demoNote` was double-wrapped — the `demoNote` string already
  contains a full `<div class="section">`, so the surrounding conditional
  wrapper was removed.
- **fix(ui):** `reconnectModes()` now returns `reason: ''` for BLE-MCSP and
  BLE Live when the mode is available, matching the USB mode's pattern.
  Previously the reason was always set to the "module not loaded" string
  even when the mode was fully available.
- **fix(ui):** `yesNo` null-guard uses `== null` consistently with all other
  nullish helpers in the file.
- **refactor(engine):** `consecutiveFailures` asymmetry (send += 2, keepalive
  += 1) documented with a block comment explaining the rationale. First-look
  settle time comment added. Third-look BLE-only comment clarified.
- **refactor(policy):** `planLightSwitch` comment updated: describes the
  function as symmetric (both ON and OFF), notes that `lightToggle()` only
  calls it for the ON path. `bytesFor` LIGHT_CONFIG range-validated.
- **refactor(css):** Removed duplicate `.presets { flex-wrap: wrap; }` rule.
- **docs:** `hardware-test-plan.md` row 3c split into 3c (light on) and 3d
  (light off via AVAILABLE bounce). `README.md` "stored payload" →
  "freshly read payload". `workshop-write-safety.md` suite count updated.
- **test:** Renamed `planLightSwitch` test to clarify it covers both
  directions but `lightToggle()` only uses it for ON. Added UI test for the
  turn-off 2-step AVAILABLE bounce: asserts 2 frames, both BIKE_LIGHT_AVAILABLE,
  both applied, and BIKE_LIGHT reads off after an explicit re-read.
  Suite: **229** (was 228).

## 0.51.12 — 2026-11-09

- **refactor(engine):** Trailing space removed from `sessionMode` comment.
  Added a comment explaining the known `state.mode`/`state.demo` divergence
  after a simulated connection loss during demo mode.
- **refactor(policy):** `planLightSwitch` doc comment updated: "dedicated
  runtime on/off action" → "turn-on action" with note that turn-off uses the
  AVAILABLE bounce. `bytesFor` for `LIGHT_CONFIG` now validates the value is
  finite before string-concatenating.
- **refactor(ui):** Comments tightened throughout `lightToggle`: ON branch
  explains metadata-borrow pattern from `planLightSwitch`; OFF bounce step 2
  explains why `continueOnFailure: true` is safe. `portPayloadLabel` comment
  clarifies that write payloads are always explicit `08 00`; empty read-backs
  are still treated as off (proto3 implicit zero). BLE tab-disable comment
  drops the temporal hedge "at this time". `lightPlanResult` comment updated
  from "planLightSwitch" to "lightToggle()". `bikeLight` value in
  `bleLiveCard` normalised to lowercase (`'on'`/`'off'`) to match sibling
  fields.
- **docs:** `docs/workshop-write-safety.md` action matrix row updated: "Switch
  light on/off (runtime)" → "Toggle light" with correct register description
  for the availability bounce. Light switch exception paragraph rewritten to
  describe the turn-on/turn-off asymmetry. `WORKSHOP.md` and `README.md`
  updated with new button name and turn-off mechanism. `docs/write-path-map.md`
  light switch section updated.

## 0.51.11 — 2026-11-09

- **fix(ui):** Light switch button renamed to "Toggle light" and modal title
  changed to "Toggle light". The operation does not reliably set the light to
  a specific state on all firmware — it toggles via an AVAILABLE bounce — so
  directional labels ("Turn light on/off") were misleading.

## 0.51.10 — 2026-11-09

- **fix(ui):** "Turn light off" now uses a reliable two-step sequence on all
  firmware: write `BIKE_LIGHT_AVAILABLE=false` (physically cuts the output and
  clears `BIKE_LIGHT`), then immediately write `BIKE_LIGHT_AVAILABLE=true`
  (re-enables the port as installed). The net result — light off, port still
  installed — is confirmed from two debug logs: a direct `BIKE_LIGHT=08 00`
  write is silently ignored by the BRC3100 firmware while AVAILABLE=true, but
  the AVAILABLE toggle always works. "Turn light on" still uses the direct
  `BIKE_LIGHT=true` write, which works on all tested firmware.
- **fix(ui):** Power port registers now show "on" for payload `08 01` and "off"
  for `08 00` / empty in both the Overview table and the Configuration card's
  "currently" label. Raw hex is no longer shown as the primary display.

## 0.51.9 — 2026-11-09

- **fix(engine/policy):** Light switch and light-available writers now send
  explicit `08 00` (proto3 field-1 varint zero) for the false/off state instead
  of an empty payload (proto3 implicit default). Both encodings are
  semantically identical in proto3, but some Bosch drive unit firmware versions
  require the field to be present on the wire and silently ignore the implicit
  empty payload. The write frame for "off" changes from `30 05 …` (5 bytes,
  no payload) to `30 07 … 08 00` (7 bytes, explicit zero). The read-back
  verification, approval check, and all safety gates are unaffected.
- **feat(ui, debug-log):** The debug log (protocol trace) is now available
  inline on the Session Log tab as a collapsible "Debug log" section, in
  addition to the existing download button. Opening the section renders the
  full log text into a scrollable `<pre>` element. Respects the Anonymise
  identifiers toggle. `Bes3DebugLog.getText(options)` exposed for this purpose.

## 0.51.8 — 2026-11-09

- **fix(engine/policy):** Reverted `ackSufficient` from `lightSwitch` and
  `lightAvailable`, and removed the option from `judgeWrite`. The workaround
  was added to suppress "acknowledged, not confirmed" failures, but those
  failures were caused by writing `BIKE_LIGHT` while `BIKE_LIGHT_AVAILABLE`
  was false — a condition now blocked by the availability guard in 0.51.7.
  With the guard in place the light is only switched when it is installed, so
  the normal read-back verification is correct and sufficient.

## 0.51.7 — 2026-11-09

- **fix(ui):** Restored the 0.3.x behaviour: the direct "Turn light on/off"
  button is now only shown when `BIKE_LIGHT_AVAILABLE` is `true`. When light
  output is not enabled the button is replaced by a hint: "Enable light output
  above to use the switch." This prevents sending `BIKE_LIGHT` writes that the
  drive unit silently ignores because light output is not installed.
  Root cause: at 0.3 the button was guarded by `d.light.available === true`
  (line 769 of that version); the guard was lost when the card was redesigned
  in 0.51.x.
- **fix(ui):** `lightToggle()` now also checks `cur.available !== true` and
  toasts an explanation, matching the button visibility guard.

## 0.51.6 — 2026-11-09

- **fix(engine/policy):** Light switch and light available writes now accept a
  SUCCESS ACK as confirmation when the read-back disagrees (`ackSufficient`
  option). Debug log analysis of a BRC3100 confirmed that `BIKE_LIGHT` (0x181c)
  and `BIKE_LIGHT_AVAILABLE` (0x1820) behave as command registers on this
  firmware: the register reflects the current hardware/sensor state, not the
  last written value, so the read-back never matches the off-command even though
  the physical state changes. The write still goes through the full grant,
  approval, and single-writer lock; the ACK-based verdict is visible in the
  session log as "accepted (acknowledged — read-back inconclusive)".
- **fix(ui):** Light batch steps (`lightSteps()`) now carry `continueOnFailure:
  true` so that a non-confirmed switch-off no longer skips the remaining steps
  ("Mark bike light as not installed", "Set light power"). This was the
  immediate symptom reported after the previous fix.
- **fix(policy):** `judgeWrite` extended with `ackSufficient` option — when set
  and the write was ACKed but the read-back does not confirm, `applied` is `true`
  with a distinct `statusName`. The `readable: false` path is unaffected.
- **test:** Updated `acknowledged + differing read-back` engine check to assert
  the new `ackSufficient` behavior for `lightSwitch`.

## 0.51.5 — 2026-11-09

- **fix(engine):** Write verification read-back timing is now transport-aware.
  BLE MCSP sessions use a longer first settle (1500 ms, was 700 ms), a longer
  second-look gap (1500 ms, was 900 ms), and a third read-back attempt after a
  further 2000 ms when the write was ACKed but not yet confirmed. This addresses
  "acknowledged, not confirmed" failures for `BIKE_LIGHT` and other registers
  over Bluetooth where GATT round-trip latency is higher than USB.
- **fix(engine):** `runPlan` now supports a per-step `continueOnFailure` flag.
  When set, a non-applied result does not stop the remaining steps in the batch.
  Port steps use this flag so a mismatched `LOW_POWER_PORT_ACTIVE` read-back no
  longer skips `HIGH_POWER_PORT_ACTIVE`.
- **fix(engine):** `LOW_POWER_PORT_ACTIVE` and `HIGH_POWER_PORT_ACTIVE` added to
  the READ_PLAN — both registers are read automatically on every connect/re-read
  and no longer require a separate "Read port states" button press before staging.
- **fix(ui):** `applyPorts` now silently reads any port whose state is unknown
  before staging the batch. The "Read X first" gate no longer blocks the user
  after a fresh connect.
- **feat(ui):** Accessory power port states (`LOW_POWER_PORT_ACTIVE`,
  `HIGH_POWER_PORT_ACTIVE`) are now shown on the Overview page in a dedicated
  "Accessory power ports" section, labelled Experimental.
- **fix(ui):** `runStepsModal` result summary now respects `continueOnFailure`:
  the "No further steps were sent" clause is omitted when the batch continued
  past a failure; a "N of M steps confirmed" count is shown instead.
- **fix(ui):** Port steps gain `portCurrentDisplay` from fresh read-back so the
  "currently …" label in the staged row is accurate after the auto-read.

## 0.51.4 — 2026-11-09

- **fix(transport-webble):** Live Data BLE `requestDevice` now filters on the
  Live Data service UUID (`0000eb20-eaa2-11e9-81b4-2a2ae2dbcce4`) directly
  instead of `0xfe02`. Chrome only guarantees notification delivery for
  services listed in `filters`; using `optionalServices` only caused
  notifications to be silently dropped on some platforms.
- **fix(ui):** BLE MCSP session is now read-only in the UI: the Configuration
  tab is disabled and grayed out with a tooltip explaining the restriction;
  if the user was on that tab when BLE connects they are redirected to
  Overview. The connection pill shows "Connected (BLE, read-only)". A
  read-only notice banner appears at the top of the Configuration view.
- **feat(ui):** Bluetooth pairing hint added to the start page and reconnect
  picker — recommends pairing in OS Bluetooth settings before connecting.
- **fix(ui):** Live Data card cleaned up: only received fields are shown (no
  "not available" rows for unseen fields); "Waiting…" state shows a single
  message instead of 13 empty rows; UUID moved out of the subtitle; section
  title shortened to "Bluetooth Live Data".
- **test:** Updated telemetry card assertion to match new section title.

## 0.51.3 — 2026-11-09

- **feat(ui):** Contextual API availability hints for WebUSB and Web Bluetooth.
  - USB and Bluetooth availability are detected independently via
    `'usb' in navigator` and `'bluetooth' in navigator`.
  - `window.isSecureContext` distinguishes an insecure HTTP origin from
    other causes (browser/platform/policy restriction).
  - On an insecure origin the hint explains that browser USB/Bluetooth access
    requires a secure context, recommends HTTPS, and for local Edge
    development shows step-by-step instructions to enable the insecure-origin
    flag with the page's exact `window.location.origin` as selectable,
    copyable text. Includes a plain-text copy of the Edge flags address so it
    can be pasted without clicking. A short warning notes this does not
    encrypt HTTP traffic.
  - On a secure context with a missing API the hint explains that the browser
    or platform may not support the API or that a policy restricts it, without
    claiming to know the cause.
  - Hints appear on the start view below the affected connection buttons and
    in the reconnect picker alongside unavailable modes. Supported modes
    remain usable.
  - New `copyApiHintOrigin` and `copyApiHintEdgeUrl` click actions.
  - Old static `#usbWarn` paragraph superseded; button disabling retained.
- **test:** Six new source-level checks covering: no hint when API available;
  insecure-context branch gating; Edge URL absent from secure-context guidance;
  independent USB/Bluetooth availability checks; origin escaping and copy
  actions; HTTP-traffic warning; reconnect picker insecure-context reasons.
  Suite count: **228** (was 222).

## 0.51.2 — 2026-11-09

- **fix(engine):** `scanIssues()` in `clearFaultMemory` now receives the
  operation context so a concurrent `readAll` cannot race the post-clear
  re-scan and produce non-deterministic fault-memory state.
- **fix(engine):** `state.transportKind` is now cleared to `null` in
  `handleTransportLoss`, matching the already-cleared `transport` pointer.
- **fix(engine):** Switching to Live Data BLE now archives and resets
  `state.log`, so prior-session write entries no longer appear in exports
  taken during a Live Data BLE session.
- **fix(ui):** `$('runResult').innerHTML` in `runStepsModal` is now null-guarded;
  closing the modal before the write plan acquires the engine lock no longer
  throws a TypeError and shows an "Action failed" toast.
- **fix(ui):** Escape now dismisses single-button informational and error modals
  (e.g. "Connection failed", "Action failed"); previously only cancel-variant
  multi-button modals could be dismissed with the keyboard.
- **fix(ui):** Modal focus restoration now re-queries the opener by `id` after
  close, so focus returns correctly even when the opener was re-rendered while
  the modal was open.
- **fix(ui):** The pending-changes table now shows human-readable tier labels
  ("Verified", "High impact", "Read-only in registry") instead of raw policy
  strings.
- **refactor(ui):** Several stale comments updated; dead `switchOn` light-draft
  field removed; `lightToggle` step now built from `POLICY.planLightSwitch` to
  keep bytes and address in sync with the writer; fallback bike name corrected
  to "eBike"; indentation fix in Write Lab target reset.
- **refactor(css):** Removed two unused `.wcard__icon` modifier classes.
- **refactor(debug-log):** Historical "Bug fix" comment rewritten as
  present-tense rationale.
- **refactor(engine):** Live Data BLE ordering comment rewritten as a
  present-tense explanation.
- **refactor(docs):** Redundant power-port safety sentences removed from README
  and `docs/workshop-write-safety.md`.
- **test:** Updated staging test to assert human-readable tier label "Verified";
  removed one duplicate `cardChip('ports')` assertion.

## 0.51.1 — 2026-11-08

- The long payload-assumption notice was removed from the Power ports card. The
  card keeps its individual **Experimental · Untested** header chip, and the
  staged-row warning still states that the encoding and electrical effect are
  unverified; the evidence boundary remains in the documentation.

## 0.51.0 — 2026-11-08

- **Power ports are normal-tier.** `DriveUnit.LOW_POWER_PORT_ACTIVE` and
  `DriveUnit.HIGH_POWER_PORT_ACTIVE` are now explicitly normal-tier via
  `NORMAL_TIER_OVERRIDE`, so the staged Power ports batch applies like the light
  and service controls: no "Confirm high-impact registers" dialog. The one-shot
  grant, single write and independent read-back are unchanged, and the Write Lab
  keeps the typed-name gate for every other `PORT` register. The tier counts
  become 1 blocked / 861 read-only / 22 high-impact / 11 normal.
- **Reconnect with a connection-mode picker.** Every reconnect control (top bar
  and the banner in each tab) now opens one shared picker offering **USB**,
  **Bluetooth (MCSP)** and **Bluetooth (Live Data, read-only)**. The last used
  mode is preselected; an unavailable mode is disabled with the reason (WebUSB
  or Web Bluetooth missing, or the transport module not loaded). One attempt at
  a time, progress in the connection pill, and controls restored on failure or
  cancellation. Switching transport clears staged drafts/pending changes and
  never replays a write.
- **Direct light on/off button (limited staging exception).** The staged
  "switch the light on now" checkbox is gone. The light card now shows a button
  derived from the read `DriveUnit.BIKE_LIGHT` state: *Turn light off* when on,
  *Turn light on* when off, and *Light state unknown* plus a read-only refresh
  when unread. One click performs exactly one light-switch write through the
  existing writer pipeline, with the same gates, audit log and independent
  read-back. It never stages a row and never touches other pending changes.
  Success is shown only after a matching fresh read-back; an acknowledged write
  with a mismatching read-back is reported as unverified. Availability, startup
  mode and power controls are unchanged.
- **Bluetooth MCSP: serialized GATT writes.** Handshake commands, normal MCSP
  requests and the automatic `MobileApp` peer responses now share one
  session-scoped TX chain, so two GATT write operations can no longer be in
  flight at once (the field log's "GATT operation already in progress"). A
  rejected write reaches its caller but does not block the queue; `close()`
  rejects queued work, ignores late notifications and forbids old-session work
  from running after a reconnect. Protocol responses are still awaited outside
  the chain, so incoming peer requests stay answerable.
- **Bluetooth failures are labelled correctly.** A failed Bluetooth send is no
  longer reported as a "USB transfer failed"; the loss message names the
  transport that actually failed. Connection-loss handling is idempotent.
- **Bluetooth Live Data: telemetry fixed.** The live session is published before
  notifications start, so the first frame is no longer dropped; the current
  value is read before subscribing so a snapshot cannot overwrite newer
  telemetry; a notify-only characteristic no longer aborts the connection; zero
  values are kept as valid. The telemetry card distinguishes waiting for the
  first value, live, stale (with the last reception time) and per-field
  "not available". Disconnect keeps the last values but marks them stale.
  Reconnect registers exactly one listener and removes it on disconnect.
- The light switch is documented as a limited exception to the staged Apply
  flow, not to verification. Both suites cover the reconnect picker, the direct
  light action, GATT serialization/cleanup and the Live Data state machine.

## 0.50.0 — 2026-11-07

- **Power ports card (experimental, untested).** The Configuration tab now has a
  dedicated card for `DriveUnit.LOW_POWER_PORT_ACTIVE` (0x1831) and
  `DriveUnit.HIGH_POWER_PORT_ACTIVE` (0x1832). Each port offers Unchanged /
  Enable / Disable; unchanged ports are never written. A read-only "Read port
  states" button refreshes both values, and unknown values are never treated as
  off. Each changed port is staged as a registry-bound `GENERIC_WRITE` step, so
  it keeps the high-impact typed register-name gate, the one-shot grant, a
  single write and an independent read-back. The batch stops at the first
  unverified step and is never retried or rolled back.
- **No new write operation.** The card reuses the existing generic writer and
  the existing write policy; no policy operation, writer method, address,
  approval gate or write-verification rule was added or changed.
- **Evidence boundary.** The registers are listed with kind `unknown` and no
  confirmed encoding. The `08 01` / `08 00` payloads are labelled as an
  unverified assumption in the card, the pending-changes warning and the
  documentation. A matching read-back is not claimed to prove a physical
  effect, correct wiring, or persistence after a restart. No hardware validation
  has been performed.
- Demo data now seeds both port registers so the card can be exercised without
  a bike; the demo generator keeps the same seeds.
- **Configuration tab.** The tab is now labelled **Configuration** (was
  "Configure"); the user-facing strings and docs use the same name.
- **Configuration layout.** Cards now stack one after another instead of side by
  side, so a later card never leaves a half-empty row. All five cards are
  dropdowns, closed by default and opened by clicking the header. Each open
  state is kept across the re-renders caused by its own controls and cleared on
  a session change. Visible prose in the tab was reduced to facts.
- **Card icons.** Each Configuration card now has its own line glyph (bulb,
  calendar, plug, shield, wrench) drawn with one stroke weight and one shared
  neutral tile/line colour, matching the monochrome vector glyphs in the PDF
  report. The previous mix of one amber icon and four identical wrenches is
  gone.
- **One warning chip per card.** Each Configuration card carries exactly one
  evidence chip in its header, derived from that card's operations: Bike light
  "Mixed evidence", Service interval "Observed working", and Power ports / ID
  sync / Write Lab "Untested". Per-option chips and repeated experimental text in
  subtitles were removed. Subtitles are short factual one-liners.
- **Diagnostic report battery icons.** The eight battery-information tiles no
  longer reuse one battery outline. Each metric has its own line glyph (charge
  bars, bolt, circular arrow for cycles, ascending bars, min/max thermometer,
  health shield, half-filled cell) drawn with one stroke width and one ink
  colour. All report glyphs share one clean line style: 0.5 mm stroke, rounded
  caps and joins, restored afterwards so frames and tables keep their square
  style. The cycle arrow is a smooth 24-segment arc, battery terminals are
  proper nubs, and min/max markers are compact. The glyph set is exported as a
  testable presentation helper.
- **Prose reduced.** User-facing strings and documentation were shortened to
  facts; the "Cleared on disconnect…" style notices and marketing phrasing were
  removed.
- **No unchanged writes.** A port whose freshly read payload already equals the
  requested payload is not staged, matching the light card. Restaging a card
  replaces only that card's own pending rows, never another card's. A port with
  an unread value is refused instead of being guessed as off, and the port
  draft is cleared on a session change.

## 0.49.0 — 2026-11-07

- **Streaming BLE reassembly.** The Web Bluetooth transport now keeps a byte
  stream buffer and per-channel accumulators, so a segmentation header or
  payload split across notifications, several frames in one notification, and
  fragmented message-bus bodies are reassembled instead of being dropped. State
  is cleared on every (re)connect and on close.
- **Complete `MobileApp` (`0x40xx`) responder.** The bike's startup requests are
  answered from `0x41xx` with the documented reads (UI priority, issue types,
  static feature properties, altitude-graph samples), an explicit `UNSUPPORTED`
  or `MALFORMED` status when a request is refused, a validated `STARTUP_STAGE`
  write, and the `0x9b` altitude-graph RPC. Response types and notifications are
  never answered. The requested segmentation packet defaults to 244 bytes.
- **Write Lab visibility.** The card previews the exact write frame (target,
  payload and body length, hex), annotates the payload as protobuf, shows the
  enum wire value in the value picker, offers "Use current value" from the last
  read without sending a request, shows the acknowledgement status in the
  result, session log and failure notice, shows the `N / 64 bytes` budget, and
  adds Copy payload / Copy frame helpers. No write gate changed.
- **Clean-room protocol notes.** `docs/protocol-notes.md` documents the
  segmentation and message-bus framing, status codes, the `MobileApp` peer and
  the startup stage, and records the single-octet limit of the shared parser.
- **Version stamp.** The version is now written into `index.html` (header,
  footer and `data-version`), so a stale cached script bundle cannot silently
  show an older number. A source check keeps the stamp in step with
  `POLICY.VERSION`, and the footer reports when the loaded scripts and the
  deployed build disagree.
- **Documentation accuracy.** The README now states facts instead of narrative.
  The `BIKE_LIGHT_POWER` (`0x1822`) description separates the Workshop's own
  `round(input × 10)` encoding and input bounds from verified behaviour: the
  scaling and the register's electrical meaning are not independently
  established. `docs/investigation-light-power.md`, `WORKSHOP.md`,
  `docs/workshop-write-safety.md` and `docs/write-path-map.md` were corrected to
  the same evidence boundary.

## 0.48.0 — 2026-11-07

- **Assistance-mode colours in the PDF report.** Both the Assistance modes
  parameter table (page 4) and the Assistance modes application list (page 5) in
  the PDF report now render a colour swatch next to each mode name matching the
  on-screen dashboard and ride-statistics charts.

## 0.47.0 — 2026-10-31

- **The report embeds the component photos loaded with the header button.** The
  Components page and the software-versions list now draw the photo of every
  component once the session's photos are loaded, instead of only the vector
  icon. The photos are converted to embeddable JPEG data before the document is
  built, so the preview and the download both contain them. Without the opt-in
  the report keeps the vector icons.

## 0.46.0 — 2026-10-30

- **One component-photo control in the header.** The per-tab photo controls are
  gone: a single icon button in the top bar loads the component photos once per
  session (hover text explains the external request to `cdn.jsdelivr.net`, the
  session-only scope and the vector-icon fallback). Its state (not loaded,
  loading, loaded, failed) is shown on the icon and stays visible in every tab;
  once loaded, the photos are used in the Overview component cards and in the
  PDF report.

## 0.45.0 — 2026-10-29

- **Web Bluetooth support (`rweijnen/bosch-bes3-reader` transports).** Added and
  wired both Web Bluetooth transports from `rweijnen/bosch-bes3-reader`:
  - `web/transport-webble-mcsp.js` (`window.Bes3BleMcsp`) — full MCSP/MessageBus
    over BLE (`00000010-eaa2-11e9-81b4-2a2ae2dbcce4`), including the channel-0
    segmentation handshake, the `MobileApp` peer startup responder (`0x40aa`
    `stagedStartup=true` and `0x40a9` `STARTUP_STAGE == 9`), and `0x0e10` ↔
    `0x4180` source/destination address translation. Supports full component
    readouts and verified staged writes through the existing engine gates.
  - `web/transport-webble.js` (`window.Bes3LiveDataBle`) — Bosch's official,
    read-only eBike Live Data Interface (`0000eb20-eaa2-11e9-81b4-2a2ae2dbcce4`),
    with bounded varint/frame decoding and a live 13-field telemetry card on
    Overview.

## 0.44.0 — 2026-10-29

- **Upfront ballast cleanup.** Removed the standalone Registry Browser tab
  (`web/workshop/registry-browser.js`), the separate Battery health heuristic
  card (`web/workshop/battery-health.js`, since the KPI grid and Battery &
  system card already display SoH, cycles, lifetime energy and pack
  temperatures), and the unreferenced root `icon.svg`. Moved the internal draft
  proposal/decision documents (`csp-proposal.md`, `image-map-proposal.md`,
  `proposal-general-config.md`, `decision-write-flow.md`) into `docs/internal/`.
  The Workshop returns to the core four-tab layout (`Overview`, `Configure`,
  `Diagnostic Report`, `Session Log`).

## 0.43.2 — 2026-10-25

- **Service interval presets explain the replace behaviour.** A note next to the
  presets states that setting a date or a distance replaces the other stored
  value and that the custom option stores both. What the presets write is
  unchanged.

## 0.43.1 — 2026-10-25

- **The public tree no longer requests the excluded PDF photo map.** A small
  `web/workshop/local-assets.js` marker ships `true` privately and is rewritten
  to `false` by `tools/public-tree.mjs`; the lazy loader checks it first, so the
  public page never asks for `part-images-pdf.js`. A source check pins the marker
  order, the guard, and the public-tree rewrite.

## 0.43.0 — 2026-10-25

- **One shared component-photo control.** The Overview and the report tab now use
  the same stateful button (not loaded, loading, loaded, failed). It stays
  session-only and OFF by default, and the privacy note states that loading
  contacts `cdn.jsdelivr.net`. Turning the session opt-in off returns both
  controls to “not loaded”.

## 0.42.2 — 2026-10-25

- **Clear service interval is always offered.** The Clear button is enabled
  whenever the session may write, even when the stored reminder was not read.
  Staging a clear first performs a read-only read of `0x2185`, then adds the
  empty-payload clear to the normal Pending changes batch, where it still needs
  Apply, approval and read-back. Invalid custom date/distance still shows its
  reason next to the button. No gate, tier or read-back rule changed.

## 0.42.1 — 2026-10-25

- **A distance-only or date-only service reminder is now rendered.** The cause
  was in `web/workshop/ui.js`: `summary()` read `RemoteControl.SERVICE_DUE` with
  `val()`, which returns `null` for the decoded object, so `service.set` was
  always false and both the Overview KPI and the Configure card said “Not set”.
  The rendering now reads the decoded object directly and shows the stored
  part(s) with the missing part, for example `2,522 km (no date)` or
  `date: 25 Oct 2027 (no distance)`. Decoders, the read path and every gate are
  unchanged. Tests use the three read-back fixtures and also prove the card
  updates after a verified write without a manual Re-read.

## 0.42.0 — 2026-10-25

- **Cadence bar now spans 0–120 rpm.** The report preview and the PDF use a
  120 rpm maximum, with updated labels; the shared `cadenceFill` clamps at 120
  and tests cover the new scale. Decoding and the read path are unchanged.

## 0.41.0 — 2026-10-25

- **Report shows average consumption for the Other segment.** The preview and the
  PDF add an amber Other bar to the average-consumption chart, using residual
  energy divided by residual distance with the same Wh/km unit and two-decimal
  rounding as the tracked modes. It is hidden when residual distance is zero or
  either total is missing.

## 0.40.2 — 2026-10-25

- **Public-tree references are now enforced.** `index.html` no longer names
  `web/workshop/part-images-pdf.js`, which the public tree excludes; the map is
  loaded lazily and quietly when present, so the private tree keeps its embedded
  photos while the public tree uses the vector fallback. `check-all.mjs` now
  blocks any `index.html` resource that matches `tools/public-exclude.txt`, and
  a missing script is always blocking (the optional-script exception is gone).

## 0.40.1 — 2026-10-25

- **Service interval date and distance inputs are readable.** The custom
  date/km fields now use the base font size and a sensible minimum width in both
  themes, and take the full column on narrow screens. A source check pins the
  rule.

## 0.40.0 — 2026-10-25

- **Registry tab shows its data source.** The top of the view now names the
  upstream project with a link, the CC BY 4.0 licence, the source file
  (`src/address-registry.json`), the generated file
  (`src/address-registry.generated.js`), the number of entries, and the registry
  `_meta.registryVersion` when present.

## 0.39.0 — 2026-10-25

- **PDF photo opt-in is now a stateful button.** The Diagnostic Report tab shows
  *Load component photos* with an explicit status (not loaded, loading, loaded,
  failed). It stays session-only and OFF by default, and the note states that
  loading contacts `cdn.jsdelivr.net`. The Overview keeps its own opt-in control.

## 0.38.0 — 2026-10-25

- **PDF component thumbnails fall back to vector icons.** When the embedded
  base64 images are absent (the public tree) and remote photos are not opted in,
  the report now draws a stylised, dependency-free vector icon for every
  component type that receives a thumbnail: drive unit, battery, second battery,
  control unit, Mini Remote, display, ConnectModule and ABS. The images are
  still preferred when available.

## 0.37.1 — 2026-10-25

- **Service interval Clear now explains why it is disabled.** When the stored
  `RemoteControl.SERVICE_DUE` read carries neither a date nor a distance, the
  Clear button stays disabled (unchanged) and the reason is shown next to it,
  like the Write Lab's unmet-reason text. Invalid custom date/distance input is
  also explained. No gate, tier or write condition changed.

## 0.37.0 — 2026-10-25

- **Streamlined for GitHub upload.** The Overview now puts **Components** before
  **Battery health** and keeps a single **Fault memory** section. The redundant
  Readout comparison, Software inventory diff, Fault summary, second-hand check,
  shop mode, units toggle, evidence export, re-read diff, staged-panel
  enhancements and Test Plan module were removed, together with the optional
  PWA/service-worker files. The read-only Connection doctor, Battery health and
  Registry browser remain.
- **Bike light power rating (`0x1822`) is marked `known-issue` (observed not
  working).** The control stays available with a clear warning, but the evidence
  label no longer claims it works: writing the register was observed not to
  change the actual lamp power or output, even when acknowledged and read back.

## 0.36.0 — 2026-10-25

- **Optional offline/PWA support.** A `manifest.webmanifest` and a service
  worker cache same-origin static files only. Component photos are never cached
  and external requests are skipped. Registration is limited to `https://` or
  `localhost`; opening `index.html` from `file://` keeps working unchanged.
  Instructions are in `WORKSHOP.md`.

## 0.35.0 — 2026-10-25

- **Keep the last good readout during a re-read (display only).** The Workshop
  keeps a snapshot of the last completed readout, shows its key values instead
  of a blank dashboard while a re-read is running, and lists the registers whose
  value or status changed when the new read finishes. The engine's read path,
  the write path and the connection handling are unchanged.

## 0.34.0 — 2026-10-25

- **Anonymised evidence export (download only).** The Session Log can build and
  download a small research bundle containing the registers that were read,
  their status and decoded type, and which components reported a software
  version. Serial numbers, System IDs, key-lock numbers, BLE records and raw
  identifier bytes are excluded, and nothing is uploaded.

## 0.33.0 — 2026-10-25

- **Service shop mode (display only).** The report view remembers an optional
  customer reference and workshop name in this browser, accepts a local PNG/JPEG
  shop logo held in memory, and offers A4 or Letter output. These fields never
  reach the bike, the JSON readout or any network request. There is no language
  switch.

## 0.32.0 — 2026-10-25

- **Units and locale (display only).** The Overview seeds `km`/`mi` and `°C`/`°F`
  from `RemoteControl.UNITS` once per readout and offers a session-only manual
  override. Distances, service intervals and pack temperatures are formatted
  with `Intl`. No value is written back and no preference is persisted.

## 0.31.0 — 2026-10-25

- **Staged panel clarity (display only).** Every staged row now has a
  plain-language summary, two rows that target the same address raise a visible
  warning, and an export-only JSON plan can be downloaded for review. The plan
  is never imported and the apply flow, order, gates and tiers are unchanged.

## 0.30.0 — 2026-10-25

- **Fault memory UX improvements (read-only).** Stored faults are grouped by
  component and sorted by the last reported occurrence, with activation counts
  and a per-code copy button. When two readouts are loaded in the comparison
  card, an activation-count trend shows which codes changed. Clearing remains a
  separate experimental action.

## 0.29.0 — 2026-10-25

- **Second-hand check report (read-only).** The Diagnostic Report view now offers
  a one-page PDF for buyers: odometer vs motor odometer plausibility, tuning
  detection, System ID match, state of health, stored fault memory, service due
  and the detected component list. It honours the anonymise switch, runs
  entirely locally and makes no network request.

## 0.28.0 — 2026-10-25

- **Software inventory diff (read-only, local only).** A new Overview card lists
  every component's `SOFTWARE_VERSION` from the two readouts already loaded in
  the comparison card (or the current readout) and flags differences. It makes
  no online lookup and is a hint to visit a dealer, not a diagnosis.

## 0.27.0 — 2026-10-25

- **Public-release readiness and optional remote component photos.** Internal
  working documents and reviews now live under `docs/internal/`, and
  `tools/public-tree.mjs` builds and verifies the public release tree from
  `tools/public-exclude.txt` (running `check-all.mjs`,
  `check-workshop-light.mjs`, and a privacy scan). `web/workshop/part-images.js`
  owns component photo resolution: local `web/parts/` first when present; when
  absent in the public tree, generic SVG icons by default with an explicit,
  session-only opt-in to load component photos from the pinned upstream commit on
  `cdn.jsdelivr.net` (and canvas conversion for PDF reports, omitting photos
  without error when absent or offline). `tools/check-all.mjs` forbids
  runtime-loading external URLs outside that single constant across HTML, CSS,
  and all Workshop scripts. Added `docs/public-release.md`,
  `THIRD_PARTY_NOTICES.md`, `SECURITY.md`, and `CONTRIBUTING.md`, and updated CI
  to run on Node 20 and Node 24.

## 0.26.0 — 2026-10-25

- **Read-only address-registry browser.** A new Registry view lists the existing
  registry with component, register, address, kind, policy tier, evidence and
  readable state, plus a filter. A `Read now` button appears only for readable
  entries and calls the existing `readKey` read path; without a live session it
  is disabled. The view has no write button or staging link. The existing
  read-only remote probe is reachable from this view.

## 0.25.0 — 2026-10-25

- **Battery health card (read-only heuristic).** The Overview now shows SoH,
  full charge cycles, lifetime energy, Wh per full cycle and minimum/maximum
  pack temperature. A conservative traffic light uses one documented
  `THRESHOLDS` object and the visible note `Heuristic, not a Bosch rating.`
  When a second readout is loaded through the comparison card, the same card
  shows the SoH, cycle, energy and odometer trend. No battery write or rating
  path was added.

## 0.24.0 — 2026-10-25

- **Readout comparison (read-only, in memory only).** Load two saved Workshop
  JSON readouts, or compare the current readout with a saved one. The card
  shows SoH, full cycles, odometer, fault-code presence and decoded register
  differences. It validates the same 8 MB / 5,000-register / date shape as the
  existing import, never imports into the live session and never exports
  comparison state.

## 0.23.0 — 2026-10-25

- **Read-only hardware test-plan runner.** A new Test Plan view turns Phases
  1–2 of `docs/hardware-test-plan.md` into a guided checklist with pass, fail,
  skip and a note per step. The only action buttons call the existing read-only
  `readAll` path. Results stay in memory, are exported as an optional
  `testPlan` field, and are restored on import; anonymised exports omit notes.
  Phases 3–5 (writes) are not offered.

## 0.22.0 — 2026-10-25

- **Connection doctor (read-only).** A failed connect now opens a checklist
  built only from the error and session state the Workshop already has:
  cancelled picker, access denied, open failure, claim failure, no answer/first
  read timeout, lost connection, or a generic fallback. It includes the Linux
  udev rule for vendor id `108c` and the Windows Zadig/WinUSB steps as
  copyable text. It never opens a device or sends a frame.

## 0.21.2 — 2026-10-25

- **Mini Remote is shown only when it is actually detected.** The Overview card,
  the probe block and the PDF note now require the existing strict `BRC3300` /
  `hasMiniRemote` marker from the BLE peer database. Without that marker there
  is no Remote card, no placeholder and no PDF mention, including for imported
  readouts and the demo. The read-only probe code remains available for the
  Registry browser. No write path or detection rule changed.

## 0.21.1 — 2026-10-24

- **Review #4 non-gated fixes & quality improvements:**
  - `rawRpc` now checks `sent.ok` instead of treating the `send()` result object as a boolean, skipping response waits when a frame could not be sent (R4-H1).
  - `readAll()`, `readAssistModes()`, and `scanIssues()` are now bound to a single transport session context and run-id so an interrupted read cannot continue across a reconnect or overwrite the post-disconnect mode, and concurrent `readAll()` calls share one in-flight run (R4-H2).
  - The Re-read button is hidden/disabled while reading, connecting, or applying a write batch, clears stale staged rows on re-read, and catches errors via the modal dialog (R4-H3).
  - Prior session write logs are archived in `state.logHistory` across reconnects and session restarts, and an unverified transmitted write from the previous session displays a recovery banner on reconnect (R4-H4).
  - Removed the external `api.fontshare.com` stylesheet and preconnect from `index.html` so page loads make zero external requests; enforced by `tools/check-all.mjs` (R4-M3).
  - Added `W.closeReadout()` to reset all readout state (`values`, `components`, `assistModes`, `issues`, `remoteProbe`, `readAt`) when closing a saved file (R4-L1).
  - `connect()` now requests the WebUSB device before disconnecting an existing session so cancelling the device picker leaves a running demo or live session intact (R4-L2).
  - Fault memory truncation (>40 entries per component) is tracked on `state.issuesTruncated` and surfaced in the UI (`40+`) and JSON export/import (R4-L3).
  - **Approved protocol & USB transport fixes (R4-M1, R4-M2, R4-M4):** `parseReadResponseFrame` and `parseNotifyMessage` now reject truncated frames (`bytes.length < 2 + len`), and `buildFrame` throws a `RangeError` if a frame body exceeds 255 bytes; ported the mandatory USB bridge init + 9-frame MCSP handshake to `node/transport-node-usb.js`, serialized `node/cli.js` keepalive and reads via an `exclusive()` mutex with exact `READ_RESPONSE` + `seq` matching and `SIGINT`/`SIGTERM` cleanup; `web/transport-webusb.js` now releases interface 0 on close, clears endpoint stalls (`clearHalt`), and ignores short `transferIn` reads.

## 0.21.0 — 2026-10-23

- **Staged batch approval replaces the per-write approval dialog.** Configure
  actions now add rows to a `Pending changes` panel. Each row shows the
  register, decoded old → new value, exact payload, tier and evidence. One
  `Apply N changes` action sends the visible rows in order. This is the
  explicitly approved gate change for Batch 6; it does not change addresses,
  payload encodings, keepalive behaviour or tiers.
- **One typed register-name gate per Apply batch.** `high-impact` and
  `registry-readonly` rows ask for every full `Component.NAME` once, in one
  dialog, before the batch starts. Each typed name is copied to its step so the
  engine's writer-boundary check still runs. A later retry is a new batch and
  asks again.
- **Discard and Escape send nothing.** Discard all, Remove, Edit and Escape
  clear or change staged rows without a frame. A staged light change that keeps
  or turns the output available still requires the lamp safety checkbox.
- **The batch stops at the first unverified step.** Applied rows leave the
  panel; unapplied rows stay visible for a deliberate retry or discard. Nothing
  is retried or rolled back automatically.
- **Fake-DOM coverage** for staging, edit, discard/Escape, apply order, frame
  counts, read-back, stop-on-first-unverified, the once-per-batch typed gate,
  evidence labels and anonymised export privacy. No new dependencies.
- **Review #3 fixes:** bounded decoders, malformed-frame rejection, import date
  and BLE payload validation, certificate/PDF redaction, demo provenance and
  probe restoration, keepalive send-result handling and safe reconnects.
- The demo still rehearses the same engine gate; live Fault-Clear stays
  disabled.

## 0.20.2 — 2026-10-23

- **Batch 5 is merged locally.** The reviewed Batch 5 fixes are now on `main`
  (`2be891e`) and tagged `batch-5`; `backup/pre-batch-5-merge` marks the
  pre-merge commit. There is no remote and nothing was pushed.
- **The Batch 4 and Batch 5 summaries now match the history.** Both branches
  were merged locally; the summaries no longer claim that their work is
  unmerged. The Batch 5 notes keep the original findings and add a short
  post-merge note.
- **Decoder hardening from Batch 5 is recorded in the release history.** The
  ServiceDue length checks, safe-varint limit, Mini Remote marker check,
  missing-registry fail-closed path, hostile-import coverage and the CI gate are
  part of this patch release.
- No write gate changed in this patch.

## 0.20.1 — 2026-10-20

- **Untracked assistance modes are now shown as Other.** The distance and energy
  charts, their legends and the PDF append an amber **Other** segment as the
  last entry. It is `total − sum(tracked modes)`, using the bike's own
  `DriveUnit.ODOMETER` and `Battery.TOTAL_ENERGY`; the residual is clamped to
  zero, hidden when it would round to `0.0 km` / `0.00 kWh`, and skipped
  independently if a total is missing or non-numeric. A shared footnote
  explains that Other means riding in modes the bike does not track (for
  example eMTB or Turbo). The demo bike now shows non-zero Other values.
- **Remote-register probe results no longer stretch the layout.** The probe now
  renders into its own bounded, scrollable `Register | Value` table with a
  caption and a summary such as “100 of 150 registers read”. Rows that returned
  no value are hidden by default behind an `aria-expanded` toggle, long names
  and hex values wrap, and the component grid keeps `min-width: 0` so a card
  cannot overlap its neighbour at narrow widths. The probe remains read-only.
- **The cadence bar now shows its actual fill.** The report preview and PDF
  share a clamped `cadenceFill` helper (0, 64, 100, 150, -5, NaN and numeric
  strings are covered by tests), the track is grey and the fill blue, and the
  rpm text stays black at full contrast. A saved readout that carries the value
  as a string no longer produces a full-looking or malformed bar.
- **A declined or failed read-back is now "read-back unknown".** The marker that
  is handed to `POLICY.judgeWrite` is only formed when the re-read succeeded
  (`after.status === 'ok'`): the decoded value when the register has one, the
  raw payload otherwise. A re-read the bike declined or that never arrived is no
  read at all, so the verdict is "acknowledged, read-back unknown" instead of
  "acknowledged, not confirmed". A byte-identical raw read-back of a payload the
  decoder cannot interpret still counts as a match, and a register whose value
  is `false` still counts as a read.
- **Stale comments corrected.** `genericTargetReason` no longer claims that the
  writer boundary rejects read-only targets (they are allowed with the typed
  register name), the Write Lab comment no longer mentions a
  `highImpactConfirmed` flag (the grant carries the typed name itself), and the
  `runPlan` documentation now sits above `runPlan` instead of above
  `requireDecision`.
- **The Write Lab list is memoised (M8).** The tier of every registry entry is
  built in one pass and cached in the policy; the cache is dropped only when the
  registry itself changes. The Write Lab target list and the filtered result
  list are cached as well, so a render (and a keystroke) no longer walks the 895
  registry entries more than once.
- No write gate changed.

## 0.20.0 — 2026-10-20

- **The light theme reaches the WCAG AA contrast (4.5:1) for the small
  labels.** The muted ink (`--ink-3`), the "verified" chip (`--ok`) and the
  warning chip (`--warn`) were darkened; the measured ratios (WCAG 2.x,
  computed from the CSS tokens) are now:
  - `--ink-3` #5f6670 on `--bg` #f4f4f1: **5.26:1** (was 3.51:1)
  - `--ink-3` #5f6670 on `--surface` #ffffff: **5.80:1** (was 3.87:1)
  - `--ok` #1a7a42 on `--ok-soft` #e4f4ea: **4.72:1** (was 3.84:1)
  - `--warn` #a25400 on `--warn-soft` #fdf0dd: **4.91:1** (was 4.16:1)
  - unchanged and already passing: `--bad` 4.67:1, `--beam-ink` 7.51:1,
    `--primary` 5.18:1, `--ink-2` 8.13:1
- **The modal keeps the focus where it belongs.** The element that had the
  focus before a dialog opened gets it back when the dialog closes, Tab is
  trapped inside the open dialog, and the per-write approval gives the focus to
  the "Approve this one write" button.
- **The re-read control stays reachable on a narrow screen.** It is no longer
  hidden below 520 px (re-reading is the app's own verification step); it is
  only rendered more compactly there.
- The regression suite checks the contrast ratios of the light theme and the
  three source rules above.
- No write path changed.

## 0.19.0 — 2026-10-20

- **The regression suite covers the gaps of the code review.**
  - The emulated live mode is asserted: a direct writer and a plan without an
    approval handler are both blocked with zero write frames.
  - The service-interval writer is executed end to end: one write frame, applied
    and the same timestamp and odometer read back.
  - Every kind of the address registry now has a decoder fixture; a new kind in
    the registry fails the suite until it has one.
  - Write frames (type 2) and RPC frames (type 4) are counted separately, and
    the counters are reset before every check, so a check only sees its own
    frames.
- **The simulated bike's response latency is injectable.** The harness runs
  without it (the suite is faster), and one check exercises the delayed path on
  purpose.
- **The USB write acknowledgement state machine is pure and tested.** It moved
  into `web/workshop/usb-ack.js`: the busy retry, the error status, the short
  answer, the 64-byte padding and the size guard are unit tested with a fake
  device instead of hardware. The transport uses the same functions.
- **The quality gate parses more.** It now parses `node/` and every script
  under `tools/` as well, and the pre-commit hook runs the gate (it takes about
  a second and needs no network).
- The suite prints the duration of every check.
- No write path changed.

## 0.18.0 — 2026-10-20

- **The Remote card can probe the remote registers.** The new "Probe remote
  registers" button sends **read requests only**: one read per register, no
  retries, nothing written, and no approval needed because no mutation is sent.
  It reads every readable registry entry whose name or label mentions the
  remote, the BLE stack, buttons, pairing or the eShift (127 registers with the
  current registry) and shows the address, the register name, the raw hex and
  the decoded value; declined registers are marked.
- The probe results travel with the JSON readout export (remoteProbe).
- The probe is honest about its limits: the Mini Remote pairs over Bluetooth
  and does not have to appear in the wired registers, so the result may stay
  empty on a bike where the remote works.
- The probed registers are documented in docs/mini-remote-detection.md.
- The Mini Remote document now states that the 2026-10-19 hardware log exists
  next to the repository (outside version control) and quotes its two
  light-power write lines, instead of claiming that it is missing.
- No write path changed.

## 0.17.0 — 2026-10-20

- **The JSON readout export and the debug log can be anonymised.** The log view
  offers the same "Anonymise identifiers" switch as the PDF report (off by
  default). In the JSON export the personal identifiers (the serial numbers,
  the System ID, the OEM bike ID, the key-lock number) are masked and their raw
  bytes are dropped; in the debug log the payload bytes of every entry are
  removed. An anonymised JSON export can still be opened again.
- **The exports say what they contain.** The log view states next to the export
  buttons which personal data the files can contain, and the debug log itself
  names them in its header.
- The debug log is now titled "BES3 Workshop debug log" (it was still called
  "BES3 Reader").
- README.md and WORKSHOP.md describe the exports and their anonymisation.
- No write path changed.

## 0.16.0 — 2026-10-20

- **Deactivated assist modes are listed.** The bike can have more assist-mode
  slots (name, colour) than it reports configuration ids for. Such a slot is
  now shown in the ride statistics card under "Deactivated modes", marked as
  deactivated, with the note that its statistics cannot be read.
- **Why there are no numbers for them.** Every statistics call is keyed by a
  configuration id, and the bike reports ids for the *active* modes only: the
  unused slot of `ACTIVE_ASSIST_MODES` carries an empty id. The complete
  drive-unit RPC block and every candidate register were checked (see
  `docs/investigation-assist-modes.md`); none of them enumerates the
  deactivated modes or carries their ids. No id is guessed and no extra read
  request is sent for such a slot.
- The statistics of every mode the bike reports an id for are read as before.
- No write path changed.

## 0.15.0 — 2026-10-20

- **The typed register name is verified by the engine, not by the UI.** The
  grant now carries the typed name itself (`typedName`) instead of a boolean.
  `writeVerified` compares it with the target register
  (`Component.NAME`) for the `high-impact` and `registry-readonly` tiers, so a
  UI that forgets the confirmation cannot turn it into a permission. A wrong or
  missing name is blocked with zero frames.
- **Mutating RPCs are sent at most once and are bound to the session.** The
  fault-memory clear now uses a single-attempt, context-bound RPC path: a
  failing delete is not retried, and a session change stops the batch. Read RPCs
  keep their retries.
- **"Transferred" and "not transferred" are now distinguished.** When the USB
  transport fails after the frame was handed to the device, the error says so
  and the step reports "transferred, not acknowledged" instead of a plain
  transfer failure.
- **The demo shows the approval dialog too.** `requireApproval` is now also set
  for demo sessions, so a demo run rehearses exactly the live gate: the
  per-write approval dialog appears and the grant binding is enforced.
- **The fault-memory dialog states the exact number of mutations.** The batch
  (one delete-all plus one delete per stored entry, per command tier) is
  labelled with its exact count before it is sent. Live fault clearing stays
  disabled.
- **The simulated bike can fail.** A demo-only control lets the user choose
  "decline", "acknowledged but unchanged" or "never answered", so every result
  state can be seen without a device.
- **The demo's writable set comes from the address registry** instead of a
  hardcoded snapshot, plus the two System ID registers the dedicated writer
  uses.
- The USB disconnect handler now only reacts to the connected device and is
  removed on disconnect, so unplugging another USB device no longer drops a
  healthy session.
- `drain()` tolerates a closed transport and the write path checks the session
  before draining.
- The USB transport no longer ignores the `byteOffset`/`byteLength` of a
  `DataView`.
- No write gate was weakened; every gate is enforced by the engine as before.

## 0.14.0 — 2026-10-20

- **Every value that reaches the DOM is escaped.** The read view, the ride
  statistics, the fault-memory cards and the KPI cards now pass device text and
  imported text through `esc()`; numbers through `escNum()` and the assist-mode
  colours through `escColor()` (a colour that is not a plain hex value falls
  back to a neutral one). The assist-mode colours, the UDAM numbers, the fault
  counters, the state of charge and the light-power fields were the places
  where unescaped values could reach the markup.
- **The quality gate now enforces it.** `tools/check-all.mjs` checks every
  `${…}` inside an `innerHTML =` template: it must be escaped, a literal, or an
  explicitly allow-listed helper or fragment. The allow-list is reviewed and
  documented in the gate; there is no blanket exception. The gate also self-tests
  the rule so it cannot silently pass everything.
- **Imported readouts are validated.** A readout file is untrusted input. Both
  import paths now rebuild every value from scratch: the shape is checked (a bad
  `values`, `issues` or `assistModes` is rejected with a clear message), strings
  are bounded, lists and objects are capped, `__proto__`/`constructor`/`prototype`
  keys are dropped, and the file size is limited to 8 MB before it is read. An
  imported readout still can never write.
- **A failing render is no longer silent.** When a render listener throws, the
  engine publishes the error and the UI shows a message instead of freezing the
  view without a word.
- The values used by the UI (`val()`, `disp()`) are coerced to a primitive, so a
  malformed value cannot break the renderer.
- No write gate changed.

## 0.13.0 — 2026-10-20

- **The typed `WRITE` arming of the Write Lab was removed**, with the user's
  explicit permission. The "Arm Write Lab" button, the typed `WRITE` prompt and
  the arm/disarm helpers are gone. Every other gate stays exactly as it was:
  the session consent, the per-write approval in live mode, the bound one-shot
  grant, the tier checks, the typed `Component.NAME` for the `high-impact` and
  `registry-readonly` tiers, the read-first rule and the read-back.
- **The consent moved to the Configure tab.** The "enable experimental writes"
  checkbox is gone. Opening the Configure tab asks once per session with the
  existing "Enable experimental writes?" dialog. Cancelling leaves the Configure
  controls read-only and shows a banner with an "Enable experimental writes"
  button that opens the same dialog again. The authorization still clears on
  disconnect, connection loss, opening a saved readout and a demo switch, and
  the dialog is asked again afterwards.
- **The Write Lab is simpler.** Component chips, a search field with a live
  result list, the selected register, the current value and the registry kind,
  a value editor matched to the register kind, a collapsible "Raw payload (hex)"
  (collapsed by default) and **one** Write button. The Write | Call toggle is
  gone (Call never had a code path) and the tier warnings now appear only in the
  confirmation dialogs, not as permanent text on the card.
- **The Write Lab can write again (two defects fixed).**
  - A second modal no longer replaces an open one and leaves its promise
    pending: the modal slot is a stack, and a replaced modal is *cancelled*
    (resolved with `false`, never with a confirmation).
  - The progress modal no longer sticks on "Please wait …" when a plan throws:
    the plan runs in a `try/catch`, the error is shown in the modal and the
    modal can be closed while it runs.
  - A raw payload whose value the decoder cannot interpret is now confirmed by
    the read-back: the re-read bytes matched, so the verdict is "confirmed by
    read-back" instead of "read-back unknown". This is a verdict fix, not a gate
    change — a mismatching re-read is still not applied.
- The Write Lab draft (payload, typed register name, search, filter) is cleared
  whenever the target changes and on every session change, so a confirmation
  typed for one register can never be used for another.
- The System ID write is only offered when the drive unit reports a well-formed
  UUID, and every action in the UI reports a failure in a modal instead of
  failing silently.
- The missing prerequisite is now decided by one pure policy function,
  `POLICY.writeLabNextStep(state)`, with unit tests for every combination.
- No other write gate was changed.

## 0.12.0 — 2026-10-20

- **Average rider cadence is now decoded in rpm.** `DriveUnit.AVERAGE_RIDER_CADENCE`
  (0x1876) counts half revolutions per minute, so the raw count is twice the
  cadence. The raw value read on the reference bike (`08 80 01` = 128) is
  **64 rpm**, not 128 rpm. The decoder now returns and displays 64 rpm; the
  raw count stays available as `rawCount` and the raw hex is unchanged. The
  scale was derived by comparing a read of this bike with a Bosch
  DiagnosticTool report of the same bike; the address registry lists the
  register with kind `unknown` and no unit, so this scale is not documented
  upstream and is kept as the project's own measurement.
- The PDF diagnostic report shows the cadence as **one horizontal bar** from
  0 to 100 rpm (labels at both ends, the fill clamped to the bar, the value
  printed as text) instead of the previous rolled gauge.
- The Overview no longer repeats the "Configure light & service" and
  "PDF diagnostic report" buttons; the Configure and Report tabs already
  provide both.
- No write gate changed.

## 0.11.1 — 2026-10-20

- The typed register-name confirmation is now single-use: `applyGenericWrite`
  clears `draft.advanced.highImpactName` in a `finally` block, so a
  `high-impact` or `registry-readonly` register asks again for every write,
  including after a cancel, a block or an error. Choosing another register also
  clears it. The value is only cleared after the write has been handed to
  `runPlan`, never before.
- The guided Write Lab flow no longer shows a redundant "Enable experimental
  writes?" prompt before the real consent dialog. `experimentalConfirm()` is the
  single opt-in dialog and still sends nothing when cancelled.
- No write gate, retry or rollback behaviour changed.

## 0.11.0 — 2026-10-19

- The Write Lab can now send a write to a `registry-readonly` register (a
  registry entry with `writable:false`) under the same rules as `high-impact`:
  the user must type the full `Component.NAME` and the approval grant must carry
  `highImpactConfirmed: true`. The reason shown is "Read-only in the registry.
  The bike will usually refuse this write."
- `blocked` stays blocked: a register that is not in the registry, or
  `DriveUnit.BIKE_LIGHT_POWER` (reserved for its dedicated control), is still
  refused at the boundary with zero frames.
- The writer boundary applies the typed-name requirement to both `high-impact`
  and `registry-readonly` tiers and the `GENERIC_WRITE` grant branch requires
  `highImpactConfirmed === true` for either; `Writers.generic` no longer rejects
  a read-only target outright. `judgeWrite`/read-back behaviour is unchanged:
  readable targets are re-read and compared, write-only targets stay
  `unverified (cannot be read back)` with `applied:false`.
- The Write Lab card, guided flow and approval box now show a "Read-only in
  registry" banner instead of refusing the register; the register name input is
  offered for both tiers.
- The read-only precheck in `writeVerified` is scoped to the generic writer, so
  dedicated fixed-operation writers keep their own gate; a regression test pins
  the System ID sync (also a read-only registry entry) at one frame.
- No write gate, retry or rollback behaviour was weakened; the new tier only
  adds another typed confirmation in front of an already-approved write.

## 0.10.0 — 2026-10-19

- The Write Lab now lists the full address registry (894 non-blocked entries)
  instead of only the 34 writable ones. Read-only entries are reference only;
  the picker marks them and the writer rejects them before any I/O with zero
  frames.
- Split the policy into four tiers: `blocked` (not in the registry, or
  `DriveUnit.BIKE_LIGHT_POWER`), `registry-readonly` (`writable:false`),
  `high-impact` (the pair list or a sensitive name pattern such as `LOCK`,
  `RESET`, `UPDATE`, `BOOT`, `KEY`, `SPEED`, `PORT`, `TEST_MODE`), and `normal`.
  The tier counts are pinned by tests: 1 / 861 / 24 / 9.
- Added generated `docs/write-lab-tier-list.md` (regenerated by
  `tools/build-write-lab-tier-list.mjs`) with every entry, its address, kind,
  writability, readability and tier.
- Write-only registers (registry `readable:false`; 2 writable, 91 read-only) are
  handled explicitly: the guided flow skips the read step, `writeVerified` sends
  one frame and does not re-read, and `judgeWrite(..., { readable:false })`
  reports `unverified (cannot be read back)` with `applied:false`.
- The writer boundary and grant binding re-check `registry-readonly` and
  `high-impact`; the existing read-only, reserved and binding rejections still
  produce zero mutation frames.
- No write gate, retry or rollback behaviour was weakened.

## 0.9.0 — 2026-10-19

- Replaced the Write Lab register dropdown with a live result list. Typing
  filters the list in place so the search field keeps focus; Arrow Up/Down moves
  the highlight, Enter or a click selects, and a no-match message appears when
  nothing matches. Each entry shows `Label — Component.NAME (0xADDR)` and marks
  high-impact registers.
- Made the component filter single-select: clicking the active chip clears the
  filter and shows all components.
- Added a guided write flow for both Write buttons: enable experimental writes,
  arm with typed `WRITE`, read the register now (read only), type the
  high-impact name, then the normal confirmation and per-write approval.
  Cancelling any step sends nothing. The buttons are no longer permanently
  disabled and the unmet steps remain listed next to the button.
- Removed the redundant high-impact field override before the final write check
  so a name confirmed in the guided step is not discarded.
- Source checks updated: the in-place result list, arrow-key selection,
  no-match state, single-select filter and guided flow are pinned.
- No write gate, payload or safety check was weakened.

## 0.8.0 — 2026-10-19

- De-cluttered the evidence chips. Each hardware-changing card (Bike light,
  Service interval, ID conflict & System ID sync, Fault memory) now has exactly
  one `Experimental` chip in its header, and the control rows show only the
  evidence label (`Observed working` / `Untested` / `Known issue` /
  `Unavailable`) with the full note kept as the tooltip.
- Removed the repeated inline `Experimental` chips and the "Experimental:"
  prefixes inside the light card; the Write Lab title is now plain "Write Lab"
  with a single `Experimental · Untested` header chip, and its standalone warning
  banner was merged into the card's one warning paragraph.
- Source checks updated and one added: the header-chip helper, the four header
  chips, the absence of inline `Experimental` chips, and the plain Write Lab
  title with one combined paragraph are pinned.
- Presentation only; no write gate, payload or safety check changed.

## 0.7.0 — 2026-10-19

- Light power `DriveUnit.BIKE_LIGHT_POWER` (0x1822): evidence raised from
  `known-issue` to `observed-working` after 12.0 W (`08 78`) and 15.0 W
  (`08 96 01`) were written and confirmed by read-back on the reference bike on
  2026-10-19. The writer stays experimental and bounded to 1.0–18.0 W in 0.1 W
  steps, with per-write approval, read-back, no retries and no rollback; the
  lamp effect and other bikes/firmware remain unverified.
- The light-power hint and approval box now state the observed values and keep
  the lamp-effect limit instead of repeating the old "reported not to change"
  wording.
- Updated `docs/investigation-light-power.md`,
  `docs/workshop-write-safety.md`, `docs/hardware-test-plan.md` and
  `docs/ROADMAP.md`. The cited 2026-10-19 debug log lives next to the
repository, outside the git tree (it contains bike-specific data); that is
recorded in the investigation note rather than papered over.
- Policy and source checks updated: the evidence label is
  `observed-working`; the note must cite both payloads and the read-back; the
  approval note must keep the lamp-effect limit and the no-retry/no-rollback
  statement.

## 0.6.0 — 2026-10-19

- Mini Remote detection: compared the Workshop with the upstream reader and
  found that it has no Mini Remote logic at all (`decodeBlePeers`,
  `hasMiniRemote`, `BRC3300` are Workshop-only). There was nothing to port.
- The Mini Remote card no longer says "None detected". It now states that the
  bike did not list a Mini Remote over USB, that the remote pairs over
  Bluetooth, and it exposes the raw `BLE_CENTRAL_DATABASE` (0x2210),
  `DEVICE_DATABASE` (0x2332), `DEVICE_AVAILABILITY` (0x2331) and
  `AVAILABLE_BUTTONS` (0x2041) values in a collapsible area.
- Added `docs/mini-remote-detection.md` with the upstream comparison and the
  values observed on the reference bike (`0a 00` / empty databases).
- Added decoder and source checks: the real USB values decode as empty with no
  Mini Remote, an imported export keeps that result, a synthetic `BRC3300`
  record is still detected, and the card text is pinned.
- Read-only presentation change; no write gate was altered.

## 0.5.1 — 2026-10-19

- Added source-level write-path invariants to `tools/check-workshop-light.mjs`
  (check 45): exactly one `buildWriteFrame()` call site and one `rawWrite()`
  call site, both inside `engine.js`; every `Writers.*` method funnels through
  `writeVerified()`; no write frame is built outside the engine; no retry loop
  around the transmit; no web storage in the write/authorization path; and
  `runPlan` is the only place a one-shot approval grant is issued.
- Added `docs/write-path-map.md`, which lists every mutating entry point
  (`Writers.*`, `runPlan`, `clearFaultMemory`) and the gates it passes, in
  order.
- No behavior change; safety gates are unchanged.

## 0.5.0 — 2026-10-19

- The Workshop is now the application: `workshop.html` was renamed to
  `index.html`, and the separate Classic Reader page (`index.html`) and its
  script (`web/app.js`) were removed. The single entry point is `index.html`.
- Removed every Classic Reader / Expert View link, button and usage note from
  the UI, `README.md`, `WORKSHOP.md` and `docs/`; the two-interface description
  is gone. Upstream attribution for `rweijnen/bosch-bes3-reader` is preserved
  (the Classic Reader remains part of that upstream project and of this
  repository's git history).
- `tools/check-all.mjs` now validates the single `index.html` page; the former
  `data-pplx-inline-edit` baseline limitation is gone with the Classic page it
  applied to.
- `docs/classic-reader-separation.md` is marked historical (superseded by this
  release).
- Safety is unchanged: one write per plan, a bound grant, per-write approval,
  read-back with `judgeWrite`, no retries, and the current value must have been
  read first.

## 0.4.0 — 2026-10-19

- Added a blocking start-of-page risk warning. On every page load the Workshop
  shows "Use at your own risk" with the non-affiliation and reverse-engineering
  wording, a required "I understand and accept these terms." checkbox, and a
  single Continue action that stays disabled until the box is ticked. There is
  no Cancel. Acceptance is kept in memory for this page load only — it is never
  written to `localStorage`/`sessionStorage` and is not remembered across
  reloads. Connect and Demo both re-check acceptance (and show the same warning
  if it is missing), replacing the old pre-connect dialog so there is no
  duplicate warning.
- Replaced the "Advanced writes (registry-bound)" card with the original-style
  Write Lab card: component filter chips, a live search field, a register picker
  (`Label — Component.NAME (0xADDR)`), the current value and registry kind, a
  Write | Call toggle (Call disabled: "Not available in the Workshop yet"), a
  value editor matched to the register kind (raw hex always shown and
  authoritative), and a Write button that lists every unmet reason instead of
  hiding why it is disabled. The card is always visible and collapsible.
- Replaced the five-register `GENERIC_ALLOWLIST` with `POLICY.genericTier()`
  (`blocked` / `high-impact` / `normal`). Everything registry-writable is
  reachable except the explicitly blocked cases (`DriveUnit.BIKE_LIGHT_POWER`
  points at the Light power control; missing or read-only registers are
  blocked). High-impact registers need an extra typed confirmation of the
  register name, show a "High-impact register" banner in the approval box, and
  carry `highImpactConfirmed: true` in the bound grant, which the writer
  boundary re-checks. Dedicated light controls stay normal-tier.
- Safety is unchanged: one write per plan, a bound grant, per-write approval,
  read-back with `judgeWrite`, no retries, and the current value must have been
  read first.

## 0.3.0 — 2026-10-18

- Restored the original light power UI from the baseline: the power setting
  now appears in the same plan as the other light actions (availability,
  configuration, then power). The separate write-power button and lamp-rating
  checkbox are gone. Light power is an optional extra step included only when
  the value differs from the current reading, with the same safety rules and
  approval logic. The UI shows power presets, a dual-range/number input, and the
  dedicated control stays off-by-default, experimental and known-issue.
- Made the Advanced writes card always visible in the Configure tab, with a
  clear "Arm advanced writes" button. While experimental writes are disabled,
  the button is grayed out with an explanation ("Enable experimental writes first").
  The card mirrors the Classic Reader’s Write Lab: a register picker (only
  allowlisted registers), current value displayed after a read, payload input
  (friendly where the kind is known, otherwise raw hex), a write button, and
  read‑back results. The allowlist (`GENERIC_ALLOWLIST`) is unchanged, and the
  allowed registers are listed so it is obvious why the picker is short.
- Added source checks for the new light-power steps in the plan and for the
  visible Advanced card; added a regression test for the non‑allowlisted
  registers still being blocked at the boundary.

## 0.2.1 — 2026-10-18

- Advanced generic writer is now allowlist-only: it can only target
  `RemoteControl.LANGUAGE`, `RemoteControl.UNITS`, `RemoteControl.TIME_FORMAT`,
  `RemoteControl.TIME` and `RemoteControl.LED_COLORS` (fixed in code). Every
  other register is refused with "Not on the generic-writer allowlist.", while
  registers with a dedicated control (light, service interval, System ID) keep
  their specific reason. The engine boundary and the UI target list both use the
  same policy decision, so a non-allowlisted register never produces a frame.
- Fixed the generic-writer approval details so they resolve the register name
  from the step instead of an undefined variable.

## 0.2.0 — 2026-10-18

- Bound approvals: every write's approval grant is tied to the exact operation
  and payload it authorises, so a step can never be approved for one write and
  used for another (fail closed).
- Bounded light power: the light-power control is limited to 1.0–18.0 W in
  0.1 W steps, validated in the policy before any transport I/O.
- Registry-bound generic writer (advanced): raw writes only ever target a
  register the address registry marks writable, off by default, armed per
  session with a typed confirmation, and re-checked at the writer boundary.
- Pre-connect warning: an explicit, never-remembered acknowledgement is required
  before opening a USB device; demo mode shows its own notice.
- Consistency fixes: evidence chips wrap instead of overflowing, the configure
  layout is repaired, and the Mini Remote state is explained in the UI.
