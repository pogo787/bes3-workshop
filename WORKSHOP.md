# BES3 Workshop — Technical Guide & Architecture

**BES3 Workshop** (`index.html`) is a browser application for reading, configuring and documenting **Bosch Smart System (BES3)** eBikes via WebUSB and Web Bluetooth (`web/transport-webusb.js`, `web/transport-webble-mcsp.js`, `web/transport-webble.js`).

Open `index.html` in **Chrome** or **Edge** on Windows, macOS or Linux (`file://` works without a local server).

---

## How the application fits together

Start with the [demo walkthrough](README.md#quick-start). The four tabs
share one session. English is the default, with German translations in
`web/workshop/locale.js`. The report can use a separate language.

| Area | Entry points under `web/workshop/` | Responsibility |
| --- | --- | --- |
| Readout | `engine.js`, `diagnostic-scan.js`, `battery-check.js`, `snapshots.js` | Read registered values, show data coverage and findings, compare saved readouts. |
| Write | `ui.js`, `preferences.js`, `write-policy.js`, `write-review.js` | Prepare changes, authorize a batch and show results. The engine enforces each grant. |
| Report | `report-view.js`, `report-pdf.js`, `print-report.js` | Manage the private draft, render the full A4 PDF and create short summaries. |
| Log & Debug | `trace-view.js`, `trace-analysis.js`, `../debug-log.js` | Record events, redact issue files and replay or compare traces offline. |

`web/workshop/demo.js` provides the simulated transport. A saved readout
opens in file mode. For an optional command-line reader, see
[`node/cli.js`](node/cli.js). Its dependencies are separate from the browser app.

## Trace analysis

Replay advances four events per second in recorded order. The displayed
timestamps retain their original spacing. Replay sends no device traffic.
Selecting an operation hides the comparison column because operation IDs
belong to one trace. Otherwise the same filters apply to both traces.

The median and nearest-rank 95th percentile use successful and declined
read, verification, write and RPC replies with valid durations. Timeouts
count as problems. A total write duration after verification is excluded
to avoid counting the same transaction twice.

## Reading the summary

**Range planner** uses remaining energy across all detected packs and divides it by recorded consumption. The historical average uses the sum of paired energy readings divided by the corresponding total distance. Individual options require an active mode with both counters. The reserve slider withholds a percentage of the remaining watt-hours for this estimate only. It never changes battery settings or the report.

**Reconnect** uses one picker for USB, Bluetooth (MCSP) and Bluetooth (Live Data, read-only). The last used mode is preselected, an unavailable mode is disabled with its reason, and only one attempt runs at a time. Switching transport clears staged changes; nothing is replayed. The Live Data card shows *waiting for first value*, *live*, *stale* (with the last reception time) and *not available* per field; zero is a valid value.

Ride statistics can include an amber **Other** segment as the last entry in the distance and energy charts. It is calculated separately for each quantity as the bike's own total (`DriveUnit.ODOMETER` in metres or `Battery.TOTAL_ENERGY` in Wh) minus the sum of the tracked assistance modes, clamped to zero and hidden when it would round to `0.0 km` or `0.00 kWh`. If a total is missing or not numeric, Other is skipped for that quantity rather than guessed.

---

## Diagnostics and recovery

`web/workshop/diagnostic-scan.js` schedules one registered read at a time
through the engine. A quick scan includes known kinds. Full adds unknown
kinds. Both skip command and sensitive key entries. A matching serial and
address sequence are required to resume after a dropout. The cursor lasts
only for this page. Scan results are available in full JSON exports and can
be compared under Readout → Saved readouts. Extended scan values can include identifiers.

`preferences.js` matches the current registry to five guided editors. A clock
change uses the time at staging. Walk assist needs a recognised payload and
keeps the existing speed bytes. A full backup can preselect start mode,
language, units and walk assist for the same drive unit and session type.
Restoring uses current editor options and the normal staged writer. It skips
stale clock values, unmatched settings and any walk speed change. A separate
action fills the existing port, installed light startup mode and service
forms for review. Only future reminders representable by those forms qualify.

`snapshots.js` serializes the pre-change readout before a batch when opted
in. Browser persistence and the download are best effort. A backup can
include serial numbers and raw data. Removing the offline app cache leaves
saved snapshots available.

## Selected write datapoints

| Feature | Component & datapoint | Address | Payload written by the Workshop |
| --- | --- | --- | --- |
| Bike light installed | `DriveUnit.BIKE_LIGHT_AVAILABLE` | `0x1820` | `08 01` = enabled, `08 00` = disabled. An empty successful response also means disabled. |
| Light startup config | `DriveUnit.BIKE_LIGHT_CONFIGURATION` | `0x1821` | The editor offers modes 1–3. `08 02` selects mode 2. |
| Light power register | `DriveUnit.BIKE_LIGHT_POWER` | `0x1822` | Field 1 varint = `round(input × 10)`. The Workshop bounds input to 1.0–18.0 in 0.1 steps. **The ×10 scaling and the register's electrical meaning are not independently verified.** The operation is marked `known-issue`: writes were acknowledged and read back on tested bikes without an observed change in lamp output. |
| Light switch | `DriveUnit.BIKE_LIGHT` | `0x181c` | `08 01` = on. Turn-off uses an availability bounce (`BIKE_LIGHT_AVAILABLE` false → true) as a workaround for firmware that ignores a direct off command. |
| Service interval | `RemoteControl.SERVICE_DUE` | `0x2185` | `{1: Timestamp{1: sint64 seconds}, 2: uint32 meters}`, empty = cleared |
| System ID sync | `RemoteControl.BIKE_ID` | `0x2184` | `0a 12 0a 10 <16-byte UUID>` (matched against `DriveUnit.BIKE_ID` `0x182c`) |
| Low Power Port | `DriveUnit.LOW_POWER_PORT_ACTIVE` | `0x1831` | `08 01` = enable, `08 00` = disable (**experimental, untested**) |
| High Power Port | `DriveUnit.HIGH_POWER_PORT_ACTIVE` | `0x1832` | `08 01` = enable, `08 00` = disable (**experimental, untested**) |

The [write path map](docs/write-path-map.md) covers the execution order,
including guided settings and Write Lab. The [upstream review](docs/upstream-review.md)
distinguishes confirmed representations from assumptions. A matching value
cannot establish physical lamp or port output. See the
[light power investigation](docs/investigation-light-power.md).

## Recognized component identifiers

Registry identifiers; not a hardware compatibility claim.

- **Control units (`RemoteControl`):** `BRC3100`, `BRC3600`, `BRC3610`,
  `BRC3800`, `BRC3200`; wireless `BRC3300` Mini Remote detected via the BLE peer
  database.
- **Drive units (`DriveUnit`):** `BDU374x`, `BDU384x`, `BDU376x`, `BDU386x`,
  `BDU314x`, `BDU378x`, `BDU388x`, `BDU336x`, `BDU338x`, `BDU346x`, `BDU347x`,
  `BDU348x`, `BDU332x`, `BDU334x`, `BDU344x`, `BDU306x`.
- **Batteries (`Battery`, `Battery2`):** PowerTube 360/500/540/600/625/720/750/800,
  CompactTube 400, PowerPack 400/500/545/600/725/800, PowerMore 250 (`BBP362`).
- **Displays and modules:** `BHU3600`, `BHU3700`, `BHU3500`, `BHU32000`,
  `BCM3100`, `BCM3101`, `BAS3311`, `BAS35`, eShift.

## Component detection

1. **Optional component probing:**
   - Core nodes (`DriveUnit`, `Battery`, `RemoteControl`) are always read.
   - Optional nodes (`HeadUnit`, `Battery2`, `ConnectModule`, `AntiLockBrakeSystem`) are probed with a single `PRODUCT_NAME` read first; if that first read fails, its remaining addresses are skipped immediately.
2. **Control Unit vs. Wireless Mini Remote (`BRC3300`):**
   - The wired MCSP node `RemoteControl` (`0x2000`) represents the primary control unit (`System Controller BRC3100`, `LED Remote BRC3600`, `Frame Controller BRC3610`, `Purion 200 BRC3800`, or `Kiox 400C BRC3200`).
   - A **Mini Remote (`BRC3300`)** can be paired via Bluetooth in parallel to a System Controller or Purion 200. BES3 Workshop inspects `RemoteControl.BLE_CENTRAL_DATABASE` (`0x2210`) and `RemoteControl.DEVICE_DATABASE` (`0x2332`) when accessible, but shows the dedicated **Remote** card only when the strict `BRC3300` / `hasMiniRemote` marker is present. Without it there is no Remote card, probe block or PDF note.
3. **DualBattery / PowerMore & eShift Support:**
   - Automatically surfaces `Battery2` metrics (SoC, SoH, charge cycles) in the battery panels, and PDF report whenever a second battery is detected, and indicates `eShift` electronic shifting via `RemoteControl.E_SHIFT_AVAILABLE` (`0x216a`).
4. **S-Pedelec (45 km/h) Guard:**
   - Detects speed pedelecs (`MAXIMUM_LEGAL_BIKE_SPEED > 30 km/h`) and displays a safety warning if the user attempts to disable the light output.

---

## Fault memory and error codes

The engine queries fault memory with `EXECUTE_INFORMATION_MANAGER_COMMAND_BOSCH`.
Each returned entry can include an issue ID, timestamp and occurrence count.
See [fault memory and error catalogs](docs/diagnostics.md) for code formatting,
lookup order and local catalog import.

## Connection supervision and reconnect

The USB session checks for idle time every 800 ms. While idle it sends the
keepalive RPC (`0x2106`) and waits up to 350 ms for the response. A busy
transport skips that tick, so elapsed time alone cannot determine whether a
connection has failed. Three consecutive missed responses trigger connection
loss. The UI locks editing and keeps the last readout visible. Reconnect
before treating those values as current.

## Credits & License

**Project repository:** <https://github.com/pogo787/bes3-workshop>

**Protocol background (clean-room):** [`docs/protocol-notes.md`](docs/protocol-notes.md) — MCSP segmentation, message-bus framing, status codes, the `MobileApp` peer and the startup stage.

See **[Foundations & Acknowledgments](README.md#foundations--acknowledgments)** in `README.md` for the upstream sources and maintainer-provided contribution descriptions, and [`docs/sources.md`](docs/sources.md) for full provenance and license detail.

- **Project code:** MIT License (`LICENSE`).
- **Upstream licenses differ** — including CC BY 4.0 for researched data. This section intentionally does not duplicate the source list; see the links above.
- **`bg443/BikeBridge`** is a read-only research reference under **GPL-3.0-or-later**. No BikeBridge code or tables are part of this repository; only factual BLE/MCSP protocol observations were re-implemented independently.
