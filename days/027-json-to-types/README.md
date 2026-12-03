# JSON to Types

Day 27 of [Ship 100](https://august85.github.io/ship100/). Web app.
Live: https://august85.github.io/ship100/days/027-json-to-types/

Paste JSON and get TypeScript types, Swift Codable structs, Kotlin data classes and Python dataclasses. Runs in the browser.

**Plan**
1. Main flow: paste JSON → pick a language tab → copy or download the types.
2. Data: whatever you paste. No network calls; the last input is kept in `localStorage` only.
3. One inference pass (`gen.js`) builds a single shape: arrays are merged item by item, missing keys become optional, `null` becomes nullable, ints widen to doubles, same-shaped objects share one type.
4. Four printers from that shape: TypeScript interfaces, Swift `Codable` structs (+ `CodingKeys`), Kotlin `@Serializable` data classes (+ `@SerialName`), Python dataclasses (+ `from_dict`).
5. Out of scope: JSON Schema input, date detection, enums from repeated strings, Go/Rust/C#, encoders (`to_dict`).

## Run it

Serve the repo root and open the folder:

```bash
python3 -m http.server 8100   # then http://localhost:8100/days/027-json-to-types/
```

Tests (inference and naming): `node test.mjs`. `node test.mjs swift` (or `typescript`, `kotlin`, `python`) prints the output for `sample.json`.

## Decisions made during the build
- The Swift and Python output for `sample.json` were compiled/run against the sample and decode it correctly. TypeScript and Kotlin output weren't compiled (no `tsc`/`kotlinc` on the build machine).
- Values that can't be typed (mixed arrays, `null` only, empty arrays) become `unknown` / `JSONValue` / `JsonElement` / `Any`. Swift has no built-in "any JSON" type, so a small `JSONValue` enum is appended only when needed.
- Empty objects become dictionaries (`Record<string, unknown>`, `[String: JSONValue]`, …) rather than empty types.
- Type names that clash with built-ins (`Data`, `Type`, `Map`…) get a `Model` suffix.
- `1.0` in JSON parses to `1` in JavaScript, so a field that only ever holds `1.0`-style values comes out as an Int. Include one real decimal in the sample to get a Double.
- Tab key is not captured in the editor so keyboard users can leave the field.

## What's next
- Enums from strings that repeat across items; ISO date detection (`Date` / `Instant` / `datetime`).
- Go structs and Rust serde structs.
- Options: `var` vs `let`, `type` vs `interface`, Pydantic instead of dataclasses.
