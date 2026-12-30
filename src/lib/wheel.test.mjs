import assert from "node:assert/strict";
import test from "node:test";
import { buildWheelGeometry } from "./wheel.mjs";

test("does not turn unrated areas into zero-valued points", () => {
  const geometry = buildWheelGeometry([
    { rating: 8 },
    { rating: null },
    { rating: 4 },
  ]);

  assert.equal(geometry.points.length, 2);
  assert.equal(geometry.polygonPoints, null);
  assert.equal(geometry.isComplete, false);
});

test("builds a complete polygon only when at least three areas are rated", () => {
  const complete = buildWheelGeometry([
    { rating: 10 },
    { rating: 5 },
    { rating: 1 },
  ]);
  const tooSmall = buildWheelGeometry([{ rating: 6 }, { rating: 7 }]);

  assert.equal(complete.isComplete, true);
  assert.equal(complete.points[0].x, 180);
  assert.equal(complete.points[0].y, 54);
  assert.equal(tooSmall.polygonPoints, null);
});

test("rejects ratings and dimensions outside the supported range", () => {
  assert.throws(() => buildWheelGeometry([{ rating: 0 }]), RangeError);
  assert.throws(
    () => buildWheelGeometry([], { maxRadius: 0 }),
    TypeError,
  );
});
