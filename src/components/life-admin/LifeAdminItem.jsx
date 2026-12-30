"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import ConfirmActionForm from "@/components/ConfirmActionForm";
import {
  deleteLifeAdminItem,
  toggleLifeAdminCompletion,
} from "@/app/actions/life-admin";
import { lifeAdminRecurrences, lifeAdminTypes } from "@/lib/life-admin.mjs";
import styles from "./life-admin-item.module.css";

function ActionButton({ children, className, pendingText = "Saving…" }) {
  const { pending } = useFormStatus();

  return (
    <button className={className} type="submit" disabled={pending}>
      {pending ? pendingText : children}
    </button>
  );
}

function formatDate(value) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T12:00:00.000Z`));
}

function getLabel(options, value) {
  return options.find((option) => option.value === value)?.label ?? value;
}

export default function LifeAdminItem({ item }) {
  const [completionState, completionAction] = useActionState(
    toggleLifeAdminCompletion,
    {},
  );
  const [deleteState, deleteAction] = useActionState(deleteLifeAdminItem, {});
  const isComplete = Boolean(item.completed_at);

  return (
    <li className={`${styles.item} ${isComplete ? styles.complete : ""}`}>
      <div className={styles.content}>
        <div className={styles.heading}>
          <div>
            <p className={styles.type}>{getLabel(lifeAdminTypes, item.item_type)}</p>
            <h3>{item.title}</h3>
          </div>
          <span
            className={`${styles.priority} ${styles[item.priority] ?? ""}`}
          >
            {item.priority}
          </span>
        </div>
        {item.notes ? <p className={styles.notes}>{item.notes}</p> : null}
        <p className={styles.details}>
          <time dateTime={item.due_date}>{formatDate(item.due_date)}</time>
          {item.due_time ? <span>{item.due_time.slice(0, 5)}</span> : null}
          {item.recurrence !== "none" ? (
            <span>{getLabel(lifeAdminRecurrences, item.recurrence)}</span>
          ) : null}
        </p>
        {item.last_completed_at ? (
          <p className={styles.lastDone}>
            Last completed{" "}
            {new Intl.DateTimeFormat("en-GB", {
              day: "numeric",
              month: "short",
              timeZone: "UTC",
            }).format(new Date(item.last_completed_at))}
          </p>
        ) : null}
        {completionState?.message ? (
          <p className={styles.error} role="alert">
            {completionState.message}
          </p>
        ) : completionState?.success ? (
          <p className={styles.success} role="status">
            {completionState.success}
          </p>
        ) : null}
        {deleteState?.message ? (
          <p className={styles.error} role="alert">
            {deleteState.message}
          </p>
        ) : deleteState?.success ? (
          <p className={styles.success} role="status">
            {deleteState.success}
          </p>
        ) : null}
      </div>
      <div className={styles.actions}>
        <form action={completionAction}>
          <input type="hidden" name="itemId" value={item.id} />
          <input type="hidden" name="expectedUpdatedAt" value={item.updated_at} />
          <input
            type="hidden"
            name="completed"
            value={isComplete ? "false" : "true"}
          />
          <ActionButton
            className={styles.completeButton}
            pendingText={isComplete ? "Reopening…" : "Saving…"}
          >
            {isComplete ? "Reopen" : "Mark done"}
          </ActionButton>
        </form>
        <ConfirmActionForm
          action={deleteAction}
          title="Remove this item?"
          message={`“${item.title}” will be removed from your life admin list.`}
          confirmLabel="Remove item"
        >
          <input type="hidden" name="itemId" value={item.id} />
          <ActionButton className={styles.deleteButton} pendingText="Removing…">
            Remove
          </ActionButton>
        </ConfirmActionForm>
      </div>
    </li>
  );
}
