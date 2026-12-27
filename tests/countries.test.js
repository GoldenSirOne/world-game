import test from "node:test";
import assert from "node:assert/strict";
import { COUNTRIES, COUNTRY_COUNT } from "../src/countries.js";

test("the quiz contains exactly 202 distinct countries and territories", () => {
  assert.equal(COUNTRY_COUNT, 202);
  assert.equal(COUNTRIES.length, 202);
  assert.equal(new Set(COUNTRIES.map(country => country.code)).size, 202);
  assert.equal(new Set(COUNTRIES.map(country => country.id)).size, 202);
});

test("every quiz entry has a name and a numeric map identifier", () => {
  for (const country of COUNTRIES) {
    assert.ok(country.name, `Missing name for ${country.code}`);
    assert.match(country.id, /^\\d{3}$/);
  }
});
