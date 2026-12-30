export function buildWheelGeometry(
  areas,
  { centerX = 180, centerY = 180, maxRadius = 126 } = {},
) {
  if (!Array.isArray(areas)) {
    throw new TypeError("Wheel areas must be an array.");
  }
  if (
    !Number.isFinite(centerX) ||
    !Number.isFinite(centerY) ||
    !Number.isFinite(maxRadius) ||
    maxRadius <= 0
  ) {
    throw new TypeError("Wheel dimensions must be finite and positive.");
  }
  if (
    areas.some(
      ({ rating }) =>
        rating !== null && (!Number.isInteger(rating) || rating < 1 || rating > 10),
    )
  ) {
    throw new RangeError("Wheel ratings must be whole numbers from 1 to 10.");
  }

  const spokes = areas.map((area, index) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * index) / Math.max(areas.length, 1);
    const x = centerX + Math.cos(angle) * maxRadius;
    const y = centerY + Math.sin(angle) * maxRadius;
    const point =
      area.rating === null
        ? null
        : {
            x: centerX + Math.cos(angle) * maxRadius * (area.rating / 10),
            y: centerY + Math.sin(angle) * maxRadius * (area.rating / 10),
            rating: area.rating,
            id: area.id,
          };

    return { x, y, point };
  });
  const points = spokes.flatMap((spoke) => (spoke.point ? [spoke.point] : []));
  const isComplete = areas.length >= 3 && points.length === areas.length;

  return {
    spokes,
    points,
    polygonPoints: isComplete
      ? points.map(({ x, y }) => `${x},${y}`).join(" ")
      : null,
    isComplete,
  };
}
