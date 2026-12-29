import Link from "next/link";
import styles from "./progress-ring.module.css";

const radius = 43;
const circumference = 2 * Math.PI * radius;

export default function ProgressRing({
  label,
  completed,
  total,
  href,
  emptyText,
}) {
  const hasData = total > 0;
  const percentage = hasData
    ? Math.round((completed / total) * 100)
    : null;
  const strokeOffset =
    percentage === null ? circumference : circumference * (1 - percentage / 100);
  const description = hasData
    ? `${completed} of ${total} complete`
    : emptyText;

  return (
    <Link
      className={styles.metric}
      href={href}
      aria-label={`${label}: ${description}. Open this workspace.`}
    >
      <span className={styles.gauge} aria-hidden="true">
        <svg viewBox="0 0 100 100">
          <circle className={styles.track} cx="50" cy="50" r={radius} />
          <circle
            className={styles.progress}
            cx="50"
            cy="50"
            r={radius}
            strokeDasharray={circumference}
            strokeDashoffset={strokeOffset}
          />
        </svg>
        <span className={styles.value}>
          {percentage === null ? "—" : `${percentage}%`}
        </span>
      </span>
      <span className={styles.label}>{label}</span>
      <span className={styles.description}>{description}</span>
    </Link>
  );
}
