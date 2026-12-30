export const dashboardWidgetDefinitions = [
  { id: "focus", label: "Today’s focus" },
  { id: "progress", label: "Today’s progress" },
  { id: "year", label: "2027 calendar progress" },
  { id: "week", label: "Habit check-ins over seven days" },
  { id: "schedule", label: "Time reserved" },
  { id: "identity", label: "Your 2027 direction" },
  { id: "reflection", label: "Evening reflection" },
];

export const dashboardWidgetIds = dashboardWidgetDefinitions.map(
  ({ id }) => id,
);

export const defaultDashboardLayout = {
  order: [...dashboardWidgetIds],
  visible: [...dashboardWidgetIds],
};

const knownWidgetIds = new Set(dashboardWidgetIds);

export function normalizeDashboardLayout(value) {
  if (value === null || value === undefined) {
    return {
      order: [...defaultDashboardLayout.order],
      visible: [...defaultDashboardLayout.visible],
    };
  }

  if (
    !value ||
    typeof value !== "object" ||
    !Array.isArray(value.order) ||
    !Array.isArray(value.visible)
  ) {
    throw new TypeError("Dashboard preferences are not in a valid format.");
  }

  const orderIsValid =
    value.order.length === dashboardWidgetIds.length &&
    new Set(value.order).size === dashboardWidgetIds.length &&
    value.order.every((id) => knownWidgetIds.has(id)) &&
    dashboardWidgetIds.every((id) => value.order.includes(id));
  const visibleIsValid =
    value.visible.length > 0 &&
    new Set(value.visible).size === value.visible.length &&
    value.visible.every((id) => knownWidgetIds.has(id));

  if (!orderIsValid || !visibleIsValid) {
    throw new TypeError("Dashboard preferences contain unknown widget choices.");
  }

  return {
    order: [...value.order],
    visible: [...value.visible],
  };
}
