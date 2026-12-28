// Stored UK description and services text is held: UK pages must neither read nor show it until a separate ruling.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("UK firm data access does not select description or services", () => {
  const code = read("lib/uk-solicitors.ts").replace(/^\s*\/\/.*$/gm, "");
  assert.match(code, /"id, business_name, source/);
  assert.doesNotMatch(code, /\b(description|services)\b/);
});

test("UK firm page does not render stored description or services", () => {
  assert.doesNotMatch(read("app/uk/directory/[slug]/page.tsx"), /firm\.(description|services)|>Services<|>About \{/);
});
