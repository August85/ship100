// node test.mjs: generates all four languages from sample.json and checks the inference.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { analyze, LANGS, singular, camel, snake, pascal } from "./gen.js";

const json = JSON.parse(readFileSync(new URL("./sample.json", import.meta.url), "utf8"));
const a = analyze(json, "User");
assert.deepEqual(a.types.map((t) => t.name), ["User", "Address", "Geo", "Repo", "License"]);
const repo = a.types.find((t) => t.name === "Repo");
assert.equal(repo.fields.get("stars").type.kind, "float");
assert.equal(repo.fields.get("class").optional, true);
assert.equal(repo.fields.get("license").type.nullable, true);
assert.equal(a.root.fields.get("followers").type.big, true);
assert.equal(singular("Categories"), "Category");
assert.equal(singular("Boxes"), "Box");
assert.equal(singular("Data"), "DataItem");
assert.equal(camel("post-code"), "postCode");
assert.equal(snake("isAdmin"), "is_admin");
assert.equal(pascal("user_ID"), "UserId");
// identical shapes share one type
const b = analyze({ from: { x: 1, y: 2 }, to: { x: 3, y: 4 } });
assert.deepEqual(b.types.map((t) => t.name), ["Root", "From"]);
// top-level array
const c = analyze([{ a: 1 }, { a: 2, b: "x" }], "Item");
assert.equal(c.types[0].fields.get("b").optional, true);

if (process.argv[2]) process.stdout.write(LANGS[process.argv[2]].run(analyze(json, "User")));
else console.log("ok");
