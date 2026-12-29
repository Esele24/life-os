export function getGoalProgress(milestones) {
  const total = milestones.length;
  const completed = milestones.filter((milestone) => milestone.completed_at).length;

  return {
    completed,
    total,
    percentage: total > 0 ? Math.round((completed / total) * 100) : null,
  };
}
