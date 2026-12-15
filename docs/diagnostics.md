# Fault memory and error catalogs

Open **Readout** and check **Findings**. Review the fault details to see
the component, code, occurrence count and time when available. A failed
read leaves the fault status unknown. Only a successful read can establish
that no entries were returned.

## How Workshop resolves a code

The controller supplies a numeric issue ID. Workshop formats it as uppercase
hexadecimal with at least six digits. For example, decimal `1122304` appears
as `112000`. The [lookup code](../web/workshop/issues.js) tries these sources
in order.

1. An entry in the optional catalog selected in this browser.
2. A bundled summary for a known code.
3. The code and a link to the Bosch Help Center when no description is available.

A stored entry records an observation. Its presence alone cannot establish
whether the condition still exists. Live fault clearing is disabled.
The demo lets you explore clearing simulated entries.

## Load a local catalog

Use **Load error catalog** in the fault-memory card and select a compatible
JSON file that you are permitted to use. Workshop reads the selected file
locally. It does not scan folders or download a catalog automatically.

The file can contain a map keyed by code or wrap that map in an `issues`
object. This synthetic example illustrates the format.

```json
{
  "issues": {
    "ABCDEF": {
      "title": "Example diagnostic entry",
      "description": "Simulated event for a local catalog test.",
      "measures": "Review the simulated readout."
    }
  }
}
```

Only one catalog is active at a time. Workshop tries to retain it in
`localStorage`. If storage is unavailable or full, it may last only for the
session. Choose **Remove** to return to the built-in summaries.
Keep private catalogs out of Git and public issue attachments.
