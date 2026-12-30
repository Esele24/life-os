import { buildWheelGeometry } from "@/lib/wheel.mjs";
import styles from "./wheel-chart.module.css";

export default function WheelChart({ areas, ratingsByArea }) {
  if (areas.length === 0) {
    return (
      <section className={styles.chartPanel} aria-labelledby="wheel-chart-title">
        <h2 id="wheel-chart-title">Your wheel</h2>
        <p className={styles.emptyChart}>
          Add an area that matters to you to begin shaping your wheel.
        </p>
      </section>
    );
  }

  const chartAreas = areas.map((area) => ({
    id: area.id,
    title: area.title,
    rating: ratingsByArea.get(area.id)?.rating ?? null,
  }));
  const geometry = buildWheelGeometry(chartAreas);
  const ratedCount = geometry.points.length;
  const description = chartAreas
    .map(({ title, rating }) =>
      rating === null ? `${title}: not rated` : `${title}: ${rating} out of 10`,
    )
    .join(". ");

  return (
    <section className={styles.chartPanel} aria-labelledby="wheel-chart-title">
      <div className={styles.chartHeading}>
        <h2 id="wheel-chart-title">Your wheel</h2>
        <p>Center is 1; outer ring is 10.</p>
      </div>
      <svg
        className={styles.chart}
        viewBox="0 0 360 360"
        role="img"
        aria-labelledby="wheel-svg-title wheel-svg-description"
      >
        <title id="wheel-svg-title">Wheel of Life ratings</title>
        <desc id="wheel-svg-description">{description}</desc>
        <g className={styles.rings}>
          {[1, 2, 3, 4, 5].map((step) => (
            <circle
              key={step}
              cx="180"
              cy="180"
              r={126 * (step / 5)}
            />
          ))}
        </g>
        <g className={styles.spokes}>
          {geometry.spokes.map((spoke, index) => (
            <line
              key={areas[index].id}
              x1="180"
              y1="180"
              x2={spoke.x}
              y2={spoke.y}
            />
          ))}
        </g>
        {geometry.polygonPoints ? (
          <polygon className={styles.ratingShape} points={geometry.polygonPoints} />
        ) : null}
        <g className={styles.points}>
          {geometry.points.map((point, index) => (
            <circle
              key={point.id ?? `${index}-${point.rating}`}
              cx={point.x}
              cy={point.y}
              r="5"
            />
          ))}
        </g>
      </svg>
      <p className={styles.chartStatus} role="status">
        {geometry.isComplete
          ? "Every area has a rating for this date."
          : `${ratedCount} of ${areas.length} areas rated. Empty spokes are unrated, not zero.`}
      </p>
      <ul className={styles.chartLegend} aria-label="Ratings shown in the wheel">
        {chartAreas.map(({ id, title, rating }) => (
          <li key={id}>
            <span>{title}</span>
            <strong>{rating === null ? "Not rated" : `${rating} / 10`}</strong>
          </li>
        ))}
      </ul>
    </section>
  );
}
