"use client";

import { useId, useRef } from "react";
import styles from "./confirm-action-form.module.css";

export default function ConfirmActionForm({
  action,
  children,
  className,
  title,
  message,
  confirmLabel = "Confirm",
}) {
  const formRef = useRef(null);
  const dialogRef = useRef(null);
  const submitterRef = useRef(null);
  const confirmedSubmitRef = useRef(false);
  const titleId = useId();
  const messageId = useId();

  function interceptSubmit(event) {
    if (confirmedSubmitRef.current) {
      confirmedSubmitRef.current = false;
      return;
    }

    event.preventDefault();
    submitterRef.current = event.nativeEvent.submitter;
    dialogRef.current?.showModal();
  }

  function closeDialog() {
    submitterRef.current = null;
    if (dialogRef.current?.open) {
      dialogRef.current.close();
    }
  }

  function confirmSubmit() {
    const form = formRef.current;
    if (!form) return;

    const submitter = submitterRef.current;
    submitterRef.current = null;
    confirmedSubmitRef.current = true;
    dialogRef.current?.close();

    if (submitter?.form === form) {
      form.requestSubmit(submitter);
    } else {
      form.requestSubmit();
    }
  }

  return (
    <>
      <form
        ref={formRef}
        action={action}
        className={className}
        onSubmit={interceptSubmit}
      >
        {children}
      </form>
      <dialog
        ref={dialogRef}
        className={styles.dialog}
        aria-labelledby={titleId}
        aria-describedby={messageId}
        onCancel={() => {
          submitterRef.current = null;
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            closeDialog();
          }
        }}
      >
        <h2 className={styles.title} id={titleId}>
          {title}
        </h2>
        <p className={styles.message} id={messageId}>
          {message}
        </p>
        <div className={styles.actions}>
          <button
            className={styles.cancelButton}
            type="button"
            autoFocus
            onClick={closeDialog}
          >
            Cancel
          </button>
          <button
            className={styles.confirmButton}
            type="button"
            onClick={confirmSubmit}
          >
            {confirmLabel}
          </button>
        </div>
      </dialog>
    </>
  );
}
