# BES3 Workshop for Bosch Smart System

Read an eBike’s fault memory, check battery health, review settings and create
an A4 diagnostic report in your browser. **English and German** are built in.
Try the simulated bike without connecting hardware or installing packages.

[Quick start](#quick-start) · [Technical guide](WORKSHOP.md) · [Documentation](docs/README.md) · [Changelog](docs/CHANGELOG.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/readout-dark.png">
  <img src="docs/images/readout-light.png" alt="BES3 Workshop demo readout with one stored fault, 1,022.4 km travelled and 95% battery health" width="100%">
</picture>

*Simulated readout in the [desktop](docs/images/readout-light.png) and [mobile](docs/images/readout-mobile.png) layouts.*

BES3 Workshop is an independent interoperability project for Bosch Smart
System (BES3) eBikes. Robert Bosch GmbH has no affiliation with this project
and has neither authorized nor endorsed it.

## Quick start

1. Download the **bes3-workshop-vX.Y.Z.zip** asset from
   [Releases](https://github.com/pogo787/bes3-workshop/releases) and extract
   the whole folder. For the latest source, [download main](https://github.com/pogo787/bes3-workshop/archive/refs/heads/main.zip)
   or clone the repository.
2. Open `index.html` in desktop Chrome or Edge. Keep the surrounding files
   together. There is no build step.
3. Choose **Explore demo** → **Start demo**. Open **Readout** and expand
   **Core readings**. The count shows how many readings are available.
   In the example above, all seven are available and one fault is stored.
4. Open **Report**, choose a language and select **Download PDF**. The globe
   changes the interface language independently.

### Choose a connection

| Start screen | Use it for |
| --- | --- |
| **Connect via USB** | A diagnostic readout and supported settings over WebUSB. Turn on the bike and use a USB data cable at the control unit. |
| **Connect via Bluetooth (MCSP)** | Diagnostic snapshots and settings on compatible bikes. Allow extra time for read-back. |
| **Live Data BLE (Telemetry)** | Read-only ride telemetry such as speed and cadence. Use USB or MCSP for fault memory and battery health. |
| **Open a saved readout (.json)** | Offline review of an earlier readout. A file cannot write to a bike. |

Browser, operating system and controller support vary. For a hosted copy use
HTTPS or localhost. If a connection fails, check **Connection doctor** for
the browser’s error and platform-specific steps. Reconnecting never replays
a pending change.

## Readout

Start with **Findings** for faults and the service reminder. Check the
charge, health, cycles and remaining energy of each responding battery.
The range planner uses recorded consumption and an adjustable reserve.
Changing the reserve only affects the estimate.

- **Diagnostics** offers Quick and Full scans. Full includes readable entries
  without a known decoder. Pause and resume in the same tab.
- **Saved readouts** compares files or browser backups. Select the older
  readout first. Distance trends require matching drive units. Battery trends
  also require the same pack in the same slot. You can still compare
  individual readings when anonymization removes the identifiers.

## Write

**All writes are experimental.** Use only equipment you are authorized to
configure. Keep a full backup before changing settings. Try the workflow in
the demo first.

Guided tools cover the service reminder, lighting, power ports, display and
ride settings, and System ID. **Write Lab** lets you search the registry by
name or address and star entries for the session.

1. Enable editing for this session and stage the intended changes.
2. Review **Pending changes**. Turn on **Technical details** for addresses
   and hexadecimal payloads. Complete any register-name confirmations.
3. Apply the visible batch and compare the requested and read-back values
   for each step. An acknowledgment alone cannot verify a change.

**Toggle light** sends its request immediately, outside the pending batch.
Independent light and port steps may continue after an unverified result.
Check each outcome before trying again. There is no automatic retry or rollback.
See [write safety](docs/workshop-write-safety.md) and the
[upstream review](docs/upstream-review.md) for limitations.

## Report

The full PDF covers findings, ride statistics, components, batteries,
configuration and assistance settings. These are the first two pages from
the simulated bike. Select either preview to enlarge it.

<p align="center">
  <a href="docs/images/report-overview.png"><img src="docs/images/report-overview.png" width="47%" alt="Demo PDF overview with service status and a stored control-unit fault"></a>
  <a href="docs/images/report-statistics.png"><img src="docs/images/report-statistics.png" width="47%" alt="Demo PDF ride statistics showing distance and energy by assistance mode"></a>
</p>

Identifiers are masked by default. For a private report, turn off
**Anonymize identifiers** to include workshop branding, customer and bike
references, notes, recommendations or the last write results. Check the
preview before sharing. The short print and text summaries omit these details.

## Log & Debug

Review the write history or filter the latest 4,000 trace events. Choose
**Try sample trace** to explore replay offline. Use **Compare with trace**
to compare reply times under the same filters. See the
[technical guide](WORKSHOP.md#trace-analysis) for how timing is calculated.

| File | How to use it |
| --- | --- |
| Readout JSON | Open from the start screen or compare under Saved readouts. Keep a full copy for settings recovery. |
| Redacted issue report | Reopen with **Open trace**. It contains event metadata and omits raw messages and payloads. |
| Full debug log | Keep private. It can contain device identifiers and raw bytes. |

## Storage and privacy

Processing and PDF generation run locally. A hosted copy can check its own
deployment version. Public builds use generic component icons until you
opt in to photos from `cdn.jsdelivr.net` for the session.

- Browser backups keep the latest 20 copies in the current browser profile.
  Anyone with access to that profile may be able to read them.
- **Save offline copy** on HTTPS or localhost caches the application.
  Removing the offline copy leaves saved readouts intact.
- Report and log exports have separate privacy controls. Anonymized readouts
  mask identifiers and remove sensitive raw bytes, including write payloads
  and read-back bytes from the write log. You can reopen the file, but
  removed bytes cannot be recovered. Use synthetic examples in public issues.

## Development

Run `bash tools/gate.sh` with Git, Bash and Node 20 or 24. See
[Contributing](CONTRIBUTING.md) for the hook, generators and checks, and
[public packaging](docs/public-release.md) for the release process.

## Foundations & Acknowledgments

Contribution descriptions below are the maintainer-provided summaries; see
[`docs/sources.md`](docs/sources.md) for provenance, upstream file references,
verified commit refs and license detail.

- **[`rweijnen/bosch-bes3-reader`](https://github.com/rweijnen/bosch-bes3-reader)** by **Remko Weijnen** — Protocol core, WebUSB transport, address registry, fault-memory RPCs and part images.
- **[`radiohound/bosch-smart-system-ble`](https://github.com/radiohound/bosch-smart-system-ble)** by **radiohound** — Smart System BLE/MCSP research, write-behavior and response-handling insights, and research informing verify-by-reread.
- **[`revlat/bes3-analyzer`](https://github.com/revlat/bes3-analyzer/tree/main)** by **revlat** — CAN-FD telemetry and signal analysis.
- **[`bg443/BikeBridge`](https://codeberg.org/bg443/BikeBridge)** by **bg443** — Read-only research reference for Bosch BES3 BLE/MCSP segmentation, `MobileApp` peer request handling, registration ordering and assist-mode schemas. **GPL-3.0-or-later; no code copied.**
- **[s3lfcod3r/SelfBike](https://github.com/s3lfcod3r/SelfBike)** by **s3lfcod3r** — Feature reference for BES3 diagnostics, backups and reporting. No code or assets copied.

## License

Two license files with different scopes:

- [`LICENSE`](LICENSE) — **MIT**, covering this project's application code (Workshop UI, engines, transports, tooling).
- [`LICENSE-DATA`](LICENSE-DATA) — **CC BY 4.0**, covering the researched data (the address registry, generated reference documentation and other reverse-engineered datasets). Reproduced verbatim from `rweijnen/bosch-bes3-reader`; it does not extend to bundled component images, third-party libraries or other assets.

Licenses differ per upstream source:

- Code from [`rweijnen/bosch-bes3-reader`](https://github.com/rweijnen/bosch-bes3-reader) — MIT.
- Researched data from the same project — **CC BY 4.0**, attribution required; see [`LICENSE-DATA`](LICENSE-DATA).
- [`radiohound/bosch-smart-system-ble`](https://github.com/radiohound/bosch-smart-system-ble) documentation/data — **CC BY 4.0** (by redundo.app); source code — MIT.
- [`revlat/bes3-analyzer`](https://github.com/revlat/bes3-analyzer/tree/main) — MIT.
- [`bg443/BikeBridge`](https://codeberg.org/bg443/BikeBridge) — **GPL-3.0-or-later**, research reference only. No BikeBridge code, schema files or tables are copied into this repository, so its copyleft does not extend to this project. Nothing from it is relicensed as MIT or CC BY 4.0.
- `jsPDF` (`web/vendor/jspdf.umd.min.js`) — MIT (`(c) 2010-2021 James Hall, (c) 2015-2021 yWorks GmbH`).

See [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) for third-party notices,
[`docs/public-release.md`](docs/public-release.md) for public release
packaging, [`SECURITY.md`](SECURITY.md) for security and safety reporting, and
[`CONTRIBUTING.md`](CONTRIBUTING.md) for contribution rules.
