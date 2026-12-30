"use client";

import { useState } from "react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { ArrowDown, ArrowUp } from "lucide-react";
import { saveDashboardLayout } from "@/app/actions/dashboard";
import {
  dashboardWidgetDefinitions,
  defaultDashboardLayout,
} from "@/lib/dashboard-widgets.mjs";
import styles from "./dashboard-customizer.module.css";

function SaveButton() {
  const { pending } = useFormStatus();

  return (
    <button className={styles.saveButton} type="submit" disabled={pending}>
      {pending ? "Saving…" : "Save layout"}
    </button>
  );
}

export default function DashboardCustomizer({ initialLayout }) {
  const [layout, setLayout] = useState(initialLayout);
  const [state, formAction] = useActionState(saveDashboardLayout, {});

  function setWidgetVisible(id, checked) {
    setLayout((current) => ({
      ...current,
      visible: checked
        ? [...current.visible, id]
        : current.visible.filter((widgetId) => widgetId !== id),
    }));
  }

  function moveWidget(id, offset) {
    setLayout((current) => {
      const currentIndex = current.order.indexOf(id);
      const destinationIndex = currentIndex + offset;
      if (
        currentIndex < 0 ||
        destinationIndex < 0 ||
        destinationIndex >= current.order.length
      ) {
        return current;
      }

      const order = [...current.order];
      [order[currentIndex], order[destinationIndex]] = [
        order[destinationIndex],
        order[currentIndex],
      ];
      return { ...current, order };
    });
  }

  return (
    <details className={styles.customizer}>
      <summary>Customize overview</summary>
      <form action={formAction} className={styles.panel}>
        <input
          type="hidden"
          name="layout"
          value={JSON.stringify(layout)}
        />
        <p className={styles.instructions}>
          Choose which sections appear and change their order. Restore the
          original layout, then save to apply it.
        </p>
        <ul className={styles.widgetList}>
          {layout.order.map((id, index) => {
            const widget = dashboardWidgetDefinitions.find(
              (definition) => definition.id === id,
            );
            const visible = layout.visible.includes(id);

            return (
              <li className={styles.widgetItem} key={id}>
                <label className={styles.widgetLabel}>
                  <input
                    type="checkbox"
                    checked={visible}
                    disabled={visible && layout.visible.length === 1}
                    onChange={(event) =>
                      setWidgetVisible(id, event.currentTarget.checked)
                    }
                  />
                  <span>{widget.label}</span>
                </label>
                <div className={styles.orderControls}>
                  <button
                    type="button"
                    aria-label={`Move ${widget.label} up`}
                    disabled={index === 0}
                    onClick={() => moveWidget(id, -1)}
                  >
                    <ArrowUp size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${widget.label} down`}
                    disabled={index === layout.order.length - 1}
                    onClick={() => moveWidget(id, 1)}
                  >
                    <ArrowDown size={16} aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
        {state?.message ? (
          <p className={styles.error} role="alert">
            {state.message}
          </p>
        ) : state?.success ? (
          <p className={styles.success} role="status">
            {state.success}
          </p>
        ) : null}
        <div className={styles.actions}>
          <SaveButton />
          <button
            className={styles.resetButton}
            type="button"
            onClick={() =>
              setLayout({
                order: [...defaultDashboardLayout.order],
                visible: [...defaultDashboardLayout.visible],
              })
            }
          >
            Restore original
          </button>
        </div>
      </form>
    </details>
  );
}
