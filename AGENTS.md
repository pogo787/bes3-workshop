# BES3 Workshop - Agent Instructions

## Language policy
- Always respond in English, even when the user writes in another language.
- Write project documentation, comments, test
  descriptions, and commit messages in English.
- Preserve protocol identifiers, external API names, product names,
  quoted source material, and compatibility-sensitive data.
- Do not rename public interfaces or rewrite existing files solely to
  enforce the language policy without an approved migration plan.
- Default to English. Maintain German translations for interface text,
  accessibility labels and report output. Check both languages after UI changes.

## Repository orientation
- Read README.md and WORKSHOP.md before proposing architectural changes.
- Identify actual entry points, build commands, and test commands.
- Distinguish source files from generated files.
- Inspect relevant sections instead of loading large registries,
  embedded image data, or third-party libraries in full.
- Preserve existing architecture, licenses, and attribution.

## Upstream sources and provenance
- `docs/sources.md` is the canonical list of upstream sources, their
  contribution descriptions, and per-source licensing. Read it before
  reusing or re-attributing upstream material.
- Treat upstream changes as research input only. A newer upstream commit
  is never automatic authorization to alter protocol addresses, writes,
  keepalive behavior, or safety checks; those still require explicit
  approval (see "Hardware and safety").
- Preserve attribution and keep licenses distinct: upstream code is MIT,
  while researched data (for example the address registry) is CC BY 4.0.
  Do not relabel inherited material as MIT.
- Report provenance or license gaps (such as a missing license file)
  instead of silently normalizing them.

## Change discipline
- Present a short plan and affected files before making changes.
- Make small, focused changes.
- Do not add dependencies or replace frameworks without approval.
- Do not perform unrelated formatting or refactoring.
- Never overwrite or discard the user's existing changes.

## Hardware and safety
- Work without a connected bicycle by default.
- Use demo mode and synthetic fixtures.
- Do not access real USB or Bluetooth devices.
- Do not execute write operations against a bicycle.
- Changes to protocol addresses, RPCs, keepalive behavior, write
  verification, or safety checks require explicit approval.
- Do not remove or weaken safety mechanisms.

## Privacy
- Do not read, reproduce, or transmit API keys, customer information,
  private diagnostic exports, or other confidential data.
- Do not assume that a file is anonymized merely because it is named demo.
- Use synthetic or explicitly approved test data.
- Store temporary patch specs, review drafts and scratch notes in the `specs/`
  directory outside the repository (a sibling of the code checkout), never in
  the repository. Sample Bosch serial numbers in those notes then cannot trip
  the repository privacy scan.

## Commands and Git
- Inspect scripts and Git hooks before requesting permission to run them.
- Do not install packages without approval.
- Identify the checkout before any Git operation. A public clone has no private
  push wrapper or internal guides. In a public clone, follow CONTRIBUTING.md
  and leave publication to the maintainer. Never infer push permission from
  a remote named origin.
- In the private checkout, follow the private workflow in
  `docs/internal/agent-skills/bes3-release/SKILL.md`. After a verified change,
  commit and push to the verified local GitLab origin only. Inside the
  restricted container use `tools/gitlab-push.sh --no-push` after committing
  and report the host command. Never add a GitHub remote to this checkout.
- Only the maintainer publishes from a separate filtered clone. Never push
  private history, review exports, internal docs or personal author metadata
  to GitHub. Never force-push, discard changes or bypass permissions.
- Stop on failed checks. Keep a failed push local and report the host
  command. Always include the exact host wrapper command after a private
  commit. Hardware approval requirements apply throughout.

## Verification and reporting
- Stage intended files explicitly, including new files. Run `bash tools/gate.sh`
  with Git, Bash and Node 20 or 24. It checks whitespace, syntax, generated
  files, both suites and the filtered tree. The private checkout also tests
  release permissions and identity offline. Require exit zero and
  `ALL GATES PASSED`. Check the staged diff and working tree before committing.
- Run only approved and relevant checks.
- Never claim a test passed unless it was actually executed successfully.
- Summarize changed files, checks performed, limitations, and remaining risks.

## Output discipline
- Show up to 12 lines of filtered check output and preserve the exit code.
- Read files by line range or search, avoiding full registries and vendor bundles.
- In the private checkout, read the matching guides under
  `docs/internal/agent-skills/` before checks, releases or work on hardware paths.
  Read bes3-boundaries before touching engine.js, protocol.js, messageTypes.js,
  transports or write-policy.js. The hardware rules above also apply to public clones.
