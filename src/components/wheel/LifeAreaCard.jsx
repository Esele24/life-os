"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import ConfirmActionForm from "@/components/ConfirmActionForm";
import {
  deleteLifeArea,
  saveLifeAreaRating,
  updateLifeArea,
} from "@/app/actions/wheel";
import styles from "./wheel-forms.module.css";

function SaveButton() {
  const { pending } = useFormStatus();

  return (
    <button className={styles.primaryButton} type="submit" disabled={pending}>
      {pending ? "Saving…" : "Save rating"}
    </button>
  );
}

function RenameButton() {
  const { pending } = useFormStatus();

  return (
    <button className={styles.secondaryButton} type="submit" disabled={pending}>
      {pending ? "Saving…" : "Save name"}
    </button>
  );
}

function DeleteButton() {
  const { pending } = useFormStatus();

  return (
    <button
      className={styles.deleteButton}
      type="submit"
      disabled={pending}
    >
      {pending ? "Deleting…" : "Delete area"}
    </button>
  );
}

export default function LifeAreaCard({ area, rating, assessmentDate }) {
  const [ratingState, ratingAction] = useActionState(saveLifeAreaRating, {});
  const [renameState, renameAction] = useActionState(updateLifeArea, {});
  const [deleteState, deleteAction] = useActionState(deleteLifeArea, {});
  const id = `life-area-${area.id}`;
  const ratingErrors = ratingState?.fieldErrors ?? {};
  const renameError = renameState?.fieldErrors?.title?.[0];

  return (
    <li className={styles.areaItem}>
      <article className={styles.areaCard}>
        <header className={styles.areaHeader}>
          <h3>{area.title}</h3>
          <details className={styles.areaActions}>
            <summary aria-label={`Manage ${area.title}`}>Manage</summary>
            <div className={styles.managePanel}>
              <form action={renameAction} className={styles.renameForm}>
                <input type="hidden" name="areaId" value={area.id} />
                <input
                  type="hidden"
                  name="expectedUpdatedAt"
                  value={area.updated_at}
                />
                <div className={styles.field}>
                  <label htmlFor={`${id}-rename`}>Area name</label>
                  <input
                    id={`${id}-rename`}
                    name="title"
                    type="text"
                    defaultValue={area.title}
                    maxLength={80}
                    required
                    aria-invalid={Boolean(renameError)}
                    aria-describedby={
                      renameError ? `${id}-rename-error` : undefined
                    }
                  />
                </div>
                {renameError ? (
                  <p className={styles.fieldError} id={`${id}-rename-error`}>
                    {renameError}
                  </p>
                ) : null}
                {renameState?.message ? (
                  <p className={styles.error} role="alert">
                    {renameState.message}
                  </p>
                ) : renameState?.success ? (
                  <p className={styles.success} role="status">
                    {renameState.success}
                  </p>
                ) : null}
                <RenameButton />
              </form>
              <ConfirmActionForm
                action={deleteAction}
                className={styles.deleteForm}
                title="Delete this life area?"
                message={`“${area.title}” and all its saved rating history will be permanently deleted.`}
                confirmLabel="Delete area"
              >
                <input type="hidden" name="areaId" value={area.id} />
                {deleteState?.message ? (
                  <p className={styles.error} role="alert">
                    {deleteState.message}
                  </p>
                ) : null}
                <DeleteButton />
              </ConfirmActionForm>
            </div>
          </details>
        </header>

        <form action={ratingAction} className={styles.ratingForm}>
          <input type="hidden" name="areaId" value={area.id} />
          <input
            type="hidden"
            name="assessmentDate"
            value={assessmentDate}
          />
          <input
            type="hidden"
            name="expectedUpdatedAt"
            value={rating?.updated_at ?? ""}
          />
          <div className={styles.field}>
            <label htmlFor={`${id}-rating`}>Rating for this date (1–10)</label>
            <select
              id={`${id}-rating`}
              name="rating"
              defaultValue={rating?.rating?.toString() ?? ""}
              required
              aria-invalid={Boolean(ratingErrors.rating?.[0])}
              aria-describedby={
                ratingErrors.rating?.[0] ? `${id}-rating-error` : undefined
              }
            >
              <option value="" disabled>
                Choose a rating
              </option>
              {Array.from({ length: 10 }, (_, index) => index + 1).map(
                (value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ),
              )}
            </select>
            {ratingErrors.rating?.[0] ? (
              <p className={styles.fieldError} id={`${id}-rating-error`}>
                {ratingErrors.rating[0]}
              </p>
            ) : null}
          </div>
          <div className={styles.field}>
            <label htmlFor={`${id}-note`}>Reflection (optional)</label>
            <textarea
              id={`${id}-note`}
              name="note"
              rows={2}
              maxLength={1000}
              defaultValue={rating?.note ?? ""}
              placeholder="What shaped this rating?"
              aria-invalid={Boolean(ratingErrors.note?.[0])}
              aria-describedby={
                ratingErrors.note?.[0] ? `${id}-note-error` : undefined
              }
            />
            {ratingErrors.note?.[0] ? (
              <p className={styles.fieldError} id={`${id}-note-error`}>
                {ratingErrors.note[0]}
              </p>
            ) : null}
          </div>
          {ratingState?.message ? (
            <p className={styles.error} role="alert">
              {ratingState.message}
            </p>
          ) : ratingState?.success ? (
            <p className={styles.success} role="status">
              {ratingState.success}
            </p>
          ) : null}
          <SaveButton />
        </form>
      </article>
    </li>
  );
}
