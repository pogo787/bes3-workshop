# Roadmap

The [changelog](CHANGELOG.md) records shipped changes. Priorities can
change as new evidence becomes available.

## Available in 0.79.0

| Area | Current scope |
| --- | --- |
| Readout | Findings, service status, dual batteries, range estimates, quick and full scans, saved readout comparisons and matched battery trends. |
| Write | Guided tools, registry search, session favorites, staged review, per-step results and supported settings recovery. |
| Report | One full English or German PDF, privacy controls, optional workshop branding, notes and write results, plus short summaries. |
| Log & Debug | Filtered trace exports, offline replay, register explorer and comparison of reply timings. |

## Next validation priorities

1. **Connection and readout reliability.** Follow the read-only phases of the
   [hardware test plan](hardware-test-plan.md). Record the transport,
   firmware and which readings were available. Keep identifying data private.
2. **Guided settings.** Compare current behavior with the open questions in
   the [upstream review](upstream-review.md), including clock timing, supported
   mode choices, port permissions and service reminders. Require a reproducible
   test before changing an encoder or adding an editor.
3. **Hardware evidence.** Any authorized write validation should isolate one
   operation and distinguish the read-back, persistence after restart and
   physical effect. [Light power](investigation-light-power.md) remains
   unresolved even where a register accepted the requested value.
4. **Fault clearing.** Keep live clearing disabled. Each state-changing RPC
   needs its own approval and verification design before reconsideration.

## Release criteria

Keep session consent, one-shot grants, typed confirmations, writer locking
and independent read-back in place. Follow the [write path map](write-path-map.md)
for batch stop conditions. Never automatically retry a write.

Run [the repository gate](../CONTRIBUTING.md#required-checks) and check the
filtered public tree. Review interface changes in English and German.
Keep [upstream attribution](sources.md) and data licensing intact.
