"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import ConfirmActionForm from "@/components/ConfirmActionForm";
import { deleteTimeBlock, editTimeBlock } from "@/app/actions/daily";
import styles from "./time-block.module.css";

function SubmitButton({ children, className }) {
  const { pending } = useFormStatus();

  return (
    <button className={className} type="submit" disabled={pending}>
      {pending ? "Saving…" : children}
    </button>
  );
}

export default function TimeBlock({ date, block }) {
  const [editState, editAction] = useActionState(editTimeBlock, {});
  const [deleteState, deleteAction] = useActionState(deleteTimeBlock, {});
  const fieldErrors = editState?.fieldErrors ?? {};
  const startTime = block.start_time.slice(0, 5);
  const endTime = block.end_time.slice(0, 5);

  return (
    <li className={styles.item}>
      <div className={styles.time}>
        <time dateTime={`${date}T${startTime}`}>{startTime}</time>
        <span aria-hidden="true" />
        <time dateTime={`${date}T${endTime}`}>{endTime}</time>
      </div>

      <div className={styles.block}>
        <div className={styles.blockHeading}>
          <h3>{block.title}</h3>
          <details className={styles.editDetails}>
            <summary>Edit</summary>
            <form className={styles.editForm} action={editAction}>
              <input type="hidden" name="blockId" value={block.id} />
              <input type="hidden" name="scheduledDate" value={date} />
              <input
                type="hidden"
                name="expectedUpdatedAt"
                value={block.updated_at}
              />
              <label htmlFor={`block-title-${block.id}`}>Name</label>
              <input
                id={`block-title-${block.id}`}
                name="title"
                type="text"
                maxLength={160}
                required
                defaultValue={block.title}
                aria-invalid={Boolean(fieldErrors.title)}
              />
              {fieldErrors.title ? (
                <p className={styles.message} role="alert">
                  {fieldErrors.title[0]}
                </p>
              ) : null}
              <div className={styles.editTimes}>
                <div>
                  <label htmlFor={`block-start-${block.id}`}>Starts</label>
                  <input
                    id={`block-start-${block.id}`}
                    name="startTime"
                    type="time"
                    required
                    defaultValue={startTime}
                    aria-invalid={Boolean(fieldErrors.startTime)}
                  />
                  {fieldErrors.startTime ? (
                    <p className={styles.message} role="alert">
                      {fieldErrors.startTime[0]}
                    </p>
                  ) : null}
                </div>
                <div>
                  <label htmlFor={`block-end-${block.id}`}>Ends</label>
                  <input
                    id={`block-end-${block.id}`}
                    name="endTime"
                    type="time"
                    required
                    defaultValue={endTime}
                    aria-invalid={Boolean(fieldErrors.endTime)}
                  />
                  {fieldErrors.endTime ? (
                    <p className={styles.message} role="alert">
                      {fieldErrors.endTime[0]}
                    </p>
                  ) : null}
                </div>
              </div>
              <label htmlFor={`block-details-${block.id}`}>Notes</label>
              <input
                id={`block-details-${block.id}`}
                name="details"
                type="text"
                maxLength={1000}
                defaultValue={block.details}
              />
              {editState?.message ? (
                <p className={styles.message} role="alert">
                  {editState.message}
                  {editState.conflict ? (
                    <button
                      className={styles.reloadButton}
                      type="button"
                      onClick={() => window.location.reload()}
                    >
                      Reload the latest day
                    </button>
                  ) : null}
                </p>
              ) : null}
              <SubmitButton className={styles.saveButton}>Save block</SubmitButton>
            </form>
          </details>
        </div>
        {block.details ? <p className={styles.details}>{block.details}</p> : null}
        <ConfirmActionForm
          className={styles.removeForm}
          action={deleteAction}
          title="Remove this time block?"
          message={`“${block.title}” will be removed from this day.`}
          confirmLabel="Remove block"
        >
          <input type="hidden" name="blockId" value={block.id} />
          <input
            type="hidden"
            name="expectedUpdatedAt"
            value={block.updated_at}
          />
          <SubmitButton className={styles.removeButton}>Remove block</SubmitButton>
        </ConfirmActionForm>
        {deleteState?.message ? (
          <p className={styles.message} role="alert">
            {deleteState.message}
          </p>
        ) : null}
      </div>
    </li>
  );
}
