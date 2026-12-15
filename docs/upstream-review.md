# BES3 read and write review

Reviewed on 13 December 2026 using public source revisions, local code and
synthetic inputs. This review checks data representation, not the behaviour
of a particular bike or firmware. No device was connected. See
[Sources and provenance](sources.md) for licence terms and contributions.

## What matches

| Area | Evidence and result |
| --- | --- |
| Registry | All 895 component and register names, addresses, readable flags and writable flags match the [BES3 Reader registry](https://github.com/rweijnen/bosch-bes3-reader/blob/cd9a5510ae1091c467d8d5a586a23723c17a9249/src/address-registry.json). These flags describe the registry. A controller can still decline a request. |
| USB requests | The [Reader frame builder](https://github.com/rweijnen/bosch-bes3-reader/blob/cd9a5510ae1091c467d8d5a586a23723c17a9249/src/protocol.js#L97-L110) and [BikeBridge message types](https://codeberg.org/bg443/BikeBridge/src/commit/984a363e65320668be36e313ed6af92d702f9d13/app/src/main/java/dev/bg/bikebridge/util/bikes/bosch/McspMessageType.kt) agree on the operation numbers. Workshop keeps request type and sequence in separate nibbles and matches replies by address, type and sequence. |
| Bluetooth MCSP | [radiohound's transport notes](https://github.com/radiohound/bosch-smart-system-ble/blob/97def2bbbfae0d373e67d9cd3911c1dae35f4323/docs/TRANSPORT.md#L167-L205) describe a two-byte segmentation header and continuation frames. The Workshop transport reassembles messages by channel. The separate Live Data interface stays read-only. |
| Write outcome | [radiohound's observations](https://github.com/radiohound/bosch-smart-system-ble/blob/97def2bbbfae0d373e67d9cd3911c1dae35f4323/docs/FINDINGS.md#L219-L229) support the existing [write path](write-path-map.md). Send once, then check a fresh read of a readable target. An acknowledgement alone cannot verify a change. Write-only results remain unverified. |

## Corrections

The guided clock and Write Lab previously supplied plain Unix seconds to a
field whose decoder expects a ZigZag-encoded signed integer. For example, an
encoded field value of 2 represents one second after the epoch. Both editors
now use the same signed encoder. The [Reader decoder](https://github.com/rweijnen/bosch-bes3-reader/blob/cd9a5510ae1091c467d8d5a586a23723c17a9249/src/messageTypes.js#L722-L729)
and [BikeBridge clock observation](https://codeberg.org/bg443/BikeBridge/src/commit/984a363e65320668be36e313ed6af92d702f9d13/app/src/main/java/dev/bg/bikebridge/util/bikes/bosch/DatapointTable.kt#L125)
agree on doubling positive whole seconds on the wire. The service reminder
already encodes its nested timestamp this way. Its distance is in metres.
Clock changes still require explicit staging. A running clock may change
between writing and reading, so a byte mismatch remains unverified.

Write Lab uses the signed encoder for signed scaled measurements as well.
The [typed decoder](https://github.com/rweijnen/bosch-bes3-reader/blob/cd9a5510ae1091c467d8d5a586a23723c17a9249/src/messageTypes.js#L670-L674)
applies the inverse operation. An invalid numeric edit clears the prepared
payload. The six signed scaled measurements currently have read-only registry
flags. Encoding a preview grants no new permission.

The light and power-port readers now treat a truncated Boolean varint as
unknown. An empty, successful proto3 response still means false. This
distinction prevents an incomplete flag from confirming a switch-off.

## Second pass across the write tools

The comparison covers Workshop's browser controls, including settings restored
from backups. Addresses below are decimal. The [SelfBike datapoint list](https://github.com/s3lfcod3r/SelfBike/blob/b518cb4d17a4b799e3d6693eeae15452d8f91fac/lib/datapoints.js)
was checked as a separate implementation. Its proprietary source remains
outside Workshop. Agreement on bytes alone cannot establish that an operation
is supported, permitted or persistent on an individual bike.

| Tool | Evidence and limits |
| --- | --- |
| Service reminder (8581) | [SelfBike service encoding](https://github.com/s3lfcod3r/SelfBike/blob/b518cb4d17a4b799e3d6693eeae15452d8f91fac/lib/messagebus.js#L65-L73) agrees on nested signed seconds and absolute odometer in metres. Zero fields are omitted. Clearing both yields an empty message. This does not specify a local calendar timezone. |
| Light availability (6176) and switch (6172) | [SelfBike light actions](https://github.com/s3lfcod3r/SelfBike/blob/b518cb4d17a4b799e3d6693eeae15452d8f91fac/lib/bike-writer.js#L98-L125) and [Reader Boolean encoding](https://github.com/rweijnen/bosch-bes3-reader/blob/cd9a5510ae1091c467d8d5a586a23723c17a9249/src/protocol.js#L165-L170) use an omitted false field. Workshop uses explicit zero and its immediate off action cycles availability. Neither source confirms this workaround across firmware. |
| Startup lighting (6177) and power (6178) | [SelfBike setup](https://github.com/s3lfcod3r/SelfBike/blob/b518cb4d17a4b799e3d6693eeae15452d8f91fac/lib/bike-writer.js#L56-L92) also sends an integer mode and a value scaled by ten. Workshop offers modes 1–3. SelfBike also lists 4. The Reader registry leaves both types unknown. The [light OEM interpretation](https://github.com/s3lfcod3r/SelfBike/blob/b518cb4d17a4b799e3d6693eeae15452d8f91fac/lib/messagebus.js#L429-L435) treats field 3 of 6175 as permission, not the mode number. |
| Low and high ports (6193, 6194) | [SelfBike port actions](https://github.com/s3lfcod3r/SelfBike/blob/b518cb4d17a4b799e3d6693eeae15452d8f91fac/lib/bike-writer.js#L227-L247) consult [separate OEM permissions](https://github.com/s3lfcod3r/SelfBike/blob/b518cb4d17a4b799e3d6693eeae15452d8f91fac/lib/messagebus.js#L257-L260) on 6192. SelfBike omits false. Workshop sends explicit zero. Physical output remains untested. |
| Start mode (6180) | [Reader positions](https://github.com/rweijnen/bosch-bes3-reader/blob/cd9a5510ae1091c467d8d5a586a23723c17a9249/src/messageTypes.js#L71-L81) include an unconfigured state. [SelfBike selection](https://github.com/s3lfcod3r/SelfBike/blob/b518cb4d17a4b799e3d6693eeae15452d8f91fac/lib/bike-writer.js#L162-L180) limits choices to the available mode list. A known enum does not establish a fitted mode. |
| Language (8577), units (8578), clock (8226) | [SelfBike settings](https://github.com/s3lfcod3r/SelfBike/blob/b518cb4d17a4b799e3d6693eeae15452d8f91fac/lib/bike-writer.js#L182-L221) agree on UTF-8, numeric units and signed seconds. Its [display list](https://github.com/s3lfcod3r/SelfBike/blob/b518cb4d17a4b799e3d6693eeae15452d8f91fac/lib/bike-reader.js#L73-L76) uses short codes. Regional tags require device support. SelfBike omits zero units and samples the clock at send. Workshop stages the clock value for review, so a delayed batch may set an earlier time. |
| Walk assist (6182) | [SelfBike](https://github.com/s3lfcod3r/SelfBike/blob/b518cb4d17a4b799e3d6693eeae15452d8f91fac/lib/bike-writer.js#L201-L211) checks OEM permission (6181) and the existing speed before toggling. Both preserve the speed. SelfBike omits the disabled flag while Workshop uses explicit zero. |
| System ID (6188 → 8580) | [Reader UUID structure](https://github.com/rweijnen/bosch-bes3-reader/blob/cd9a5510ae1091c467d8d5a586a23723c17a9249/src/messageTypes.js#L715-L722) supports decoding the drive ID. Both registry entries are read-only and the control unit type is unknown. A syntactically valid UUID does not confirm a supported sync operation. |
| Write Lab | [Reader editor](https://github.com/rweijnen/bosch-bes3-reader/blob/cd9a5510ae1091c467d8d5a586a23723c17a9249/web/app.js#L1301-L1348) supports typed inputs. Workshop additionally supports raw bytes. Among 895 registry entries, 34 have writable flags, including 32 readable and two write-only. Reader supplies no type for 21 of the 34. Generic writes compare exact bytes, so a device that omits an explicit default can leave a change unverified. A typed confirmation does not alter register capabilities. |

## Changes after comparison

- Guided language changes use the same format as the controller reading. Unknown formats disable the editor. Backup restoration uses the same filter.
- Guided start mode excludes the unconfigured sentinel and limits positions to the active list. The walk-assist editor accepts only a complete speed from 1 to 600 hundredths of a kilometre per hour and retains those bytes.
- Light field 3 alone stays raw. Workshop does not infer a mode or write permission from this flag. The upstream OEM permission conventions have not been independently established across firmware.
- Service dates use local noon to preserve the chosen day across local display and encoding. Additional kilometres require a known odometer. The protocol stores an instant, so opening the same file in another time zone can change the displayed date.

## Where the evidence stops

- The local [0.58.0 changes](CHANGELOG.md) use hours for two operating-time
  readings where upstream indicates seconds. They also classify both power
  ports as Boolean where upstream leaves the type unknown, and mark light
  power as confirmed where upstream does not. Keep these differences explicit
  when updating the registry. A matching value does not verify lamp output,
  wiring, reserve behaviour or persistence after shutdown.
- The [CAN-FD analyzer](https://github.com/revlat/bes3-analyzer/blob/46fd5c374934ab3f6bf4825c464f57afdda80746/README.md)
  documents telemetry. Its README provides no independent evidence for
  light or service write addresses.
- OEM interpretations in the table come from one upstream project. The Reader
  registry leaves the light, walk and port OEM types unknown. No live fault
  clearing, automatic clock updates or reset operations are enabled by this review.

## Regression checks

Run `node tools/check-upstream.mjs` offline. The test compares the source
and generated registry to a SHA-256 digest of the reviewed access matrix.
Each row is a compact JSON array of component, name, address, readable and
writable. Sort the serialized rows lexically and join with a single LF between
rows. Review differences against a pinned revision before changing the digest.
The test previews frame headers for all 34 writable addresses, checks the
dedicated targets and exercises enum, language, UUID, timestamp, service and
signed measurement encodings without a transport.
