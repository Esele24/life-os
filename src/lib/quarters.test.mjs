import assert from "node:assert/strict";
import test from "node:test";
import {
  getQuarterBounds,
  isDateWithinQuarter,
  shiftQuarter,
} from "./quarters.mjs";

test("returns inclusive calendar quarter bounds", () => {
  assert.deepEqual(getQuarterBounds(2027, 1), {
    startDate: "2027-01-01",
    endDate: "2027-03-31",
  });
  assert.deepEqual(getQuarterBounds(2028, 1), {
    startDate: "2028-01-01",
    endDate: "2028-03-31",
  });
});

test("checks quarter dates and rejects invalid dates or quarters", () => {
  assert.equal(isDateWithinQuarter("2027-03-31", 2027, 1), true);
  assert.equal(isDateWithinQuarter("2027-04-01", 2027, 1), false);
  assert.equal(isDateWithinQuarter("2027-02-30", 2027, 1), false);
  assert.throws(() => getQuarterBounds(2027, 5), TypeError);
});

test("shifts quarter selection across year boundaries", () => {
  assert.deepEqual(shiftQuarter(2027, 1, -1), { year: 2026, quarter: 4 });
  assert.deepEqual(shiftQuarter(2027, 4, 1), { year: 2028, quarter: 1 });
});
