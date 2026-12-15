# BES3 Workshop documentation

Start with the [demo and connection guide](../README.md#quick-start).
The [technical guide](../WORKSHOP.md) maps the four tabs to the source files.

## Find an answer

| Question | Guide |
| --- | --- |
| What does a stored fault mean? | [Fault memory and optional error catalogs](diagnostics.md) |
| Why is the Mini Remote missing? | [Mini Remote detection](mini-remote-detection.md) |
| Why do the ride charts show Other? | [Reading the summary](../WORKSHOP.md#reading-the-summary) and [inactive assistance modes](investigation-assist-modes.md) |
| How can I compare or recover settings? | [Diagnostics and recovery](../WORKSHOP.md#diagnostics-and-recovery) |
| What can I change and how is it verified? | [Write safety](workshop-write-safety.md) and [write path map](write-path-map.md) |
| Why can lamp output stay unchanged? | [Light power investigation](investigation-light-power.md) |
| How do I interpret replay timing? | [Trace analysis](../WORKSHOP.md#trace-analysis) |
| What belongs in a public issue? | [Storage and privacy](../README.md#storage-and-privacy) and [contributor guidance](../CONTRIBUTING.md) |

## Protocol references

USB and Bluetooth MCSP provide diagnostic snapshots and access to supported
settings. The separate Bluetooth Live Data interface streams ride telemetry
such as speed, cadence and battery charge. It cannot provide the Workshop
fault memory or battery health readout.

- [Protocol notes](protocol-notes.md) describe framing, segmentation and sessions.
- [Live Data schema](ebike_live_data.proto) is the Bosch specification under
  its own Apache-2.0 license. See the [third-party notices](../THIRD_PARTY_NOTICES.md).
- [Address registry](address-registry.md) lists datapoints by component.
  [Write Lab tiers](write-lab-tier-list.md) describe how the current policy
  classifies them. These references are generated from source.
- [Upstream review](upstream-review.md) records the source comparisons,
  synthetic checks and unresolved hardware questions.
- [Hardware test plan](hardware-test-plan.md) distinguishes past observations
  from proposed tests. The automated checks use simulated transports.

## Project and releases

- [Changelog](CHANGELOG.md) and [roadmap](ROADMAP.md)
- [Contributing and running checks](../CONTRIBUTING.md)
- [Public release packaging](public-release.md)
- [Source attribution and licensing](sources.md)
- [Security reporting](../SECURITY.md)
