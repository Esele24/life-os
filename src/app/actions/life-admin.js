"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  getNextLifeAdminDate,
  lifeAdminPriorities,
  lifeAdminRecurrences,
  lifeAdminTypes,
} from "@/lib/life-admin.mjs";
import { isIsoDate } from "@/lib/dates.mjs";
import { getAuthenticatedActionContext } from "@/lib/supabase/action-context";

const itemIdSchema = z.string().uuid("This item is no longer available.");
const versionSchema = z.string().max(40);
const typeSchema = z.enum(lifeAdminTypes.map(({ value }) => value));
const prioritySchema = z.enum(lifeAdminPriorities.map(({ value }) => value));
const recurrenceSchema = z.enum(lifeAdminRecurrences.map(({ value }) => value));
const dateSchema = z.string().refine(isIsoDate, "Choose a valid date.");
const timeSchema = z.union([
  z.literal(""),
  z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a valid time."),
]);

function getValues(formData, names) {
  return Object.fromEntries(
    names.map((name) => [name, String(formData.get(name) ?? "")]),
  );
}

function validationState(error) {
  return {
    fieldErrors: error.flatten().fieldErrors,
    message: "Check the highlighted fields and try again.",
  };
}

function revalidateLifeAdmin() {
  revalidatePath("/life-admin");
  revalidatePath("/analytics");
}

const createItemSchema = z.object({
  title: z.string().trim().min(1, "Enter a title.").max(160),
  notes: z.string().trim().max(1000, "Use 1,000 characters or fewer."),
  itemType: typeSchema,
  dueDate: dateSchema,
  dueTime: timeSchema,
  priority: prioritySchema,
  recurrence: recurrenceSchema,
});

export async function createLifeAdminItem(_previousState, formData) {
  const result = createItemSchema.safeParse(
    getValues(formData, [
      "title",
      "notes",
      "itemType",
      "dueDate",
      "dueTime",
      "priority",
      "recurrence",
    ]),
  );
  if (!result.success) return validationState(result.error);

  const { supabase, userId } = await getAuthenticatedActionContext();
  const item = result.data;
  const { error } = await supabase.from("life_admin_items").insert({
    user_id: userId,
    title: item.title,
    notes: item.notes,
    item_type: item.itemType,
    due_date: item.dueDate,
    due_time: item.dueTime || null,
    priority: item.priority,
    recurrence: item.recurrence,
    recurrence_anchor_day:
      item.recurrence === "monthly" || item.recurrence === "yearly"
        ? Number(item.dueDate.slice(-2))
        : null,
  });

  if (error) {
    return { message: "The item could not be added. Please try again." };
  }

  revalidateLifeAdmin();
  return { success: "Added to your life admin list." };
}

const toggleItemSchema = z.object({
  itemId: itemIdSchema,
  expectedUpdatedAt: versionSchema,
  completed: z.enum(["true", "false"]),
});

export async function toggleLifeAdminCompletion(_previousState, formData) {
  const result = toggleItemSchema.safeParse(
    getValues(formData, ["itemId", "expectedUpdatedAt", "completed"]),
  );
  if (!result.success) return validationState(result.error);

  const { supabase, userId } = await getAuthenticatedActionContext();
  const { data: item, error: loadError } = await supabase
    .from("life_admin_items")
    .select("due_date, recurrence, recurrence_anchor_day, completed_at")
    .eq("id", result.data.itemId)
    .eq("user_id", userId)
    .eq("updated_at", result.data.expectedUpdatedAt)
    .maybeSingle();

  if (loadError) {
    return { message: "The item could not be updated. Please try again." };
  }
  if (!item) {
    revalidateLifeAdmin();
    return { message: "This item changed. Reload before updating it." };
  }

  const completing = result.data.completed === "true";
  let update;
  let success;

  if (!completing && item.recurrence !== "none") {
    return { message: "Recurring items advance when you mark them done." };
  }
  if (completing && item.recurrence !== "none") {
    let nextDueDate;
    try {
      nextDueDate = getNextLifeAdminDate(
        item.due_date,
        item.recurrence,
        item.recurrence_anchor_day,
      );
    } catch (error) {
      if (error instanceof RangeError) {
        return {
          message: "This item cannot repeat beyond the supported calendar range.",
        };
      }
      throw error;
    }

    update = {
      due_date: nextDueDate,
      last_completed_at: new Date().toISOString(),
    };
    success = "Completed. The next occurrence is scheduled.";
  } else {
    update = {
      completed_at: completing ? new Date().toISOString() : null,
    };
    success = completing ? "Marked complete." : "Reopened.";
  }

  const { data, error } = await supabase
    .from("life_admin_items")
    .update(update)
    .eq("id", result.data.itemId)
    .eq("user_id", userId)
    .eq("updated_at", result.data.expectedUpdatedAt)
    .select("id")
    .maybeSingle();

  if (error) {
    return { message: "The item could not be updated. Please try again." };
  }
  if (!data) {
    revalidateLifeAdmin();
    return { message: "This item changed. Reload before updating it." };
  }

  revalidateLifeAdmin();
  return { success };
}

const deleteItemSchema = z.object({ itemId: itemIdSchema });

export async function deleteLifeAdminItem(_previousState, formData) {
  const result = deleteItemSchema.safeParse(getValues(formData, ["itemId"]));
  if (!result.success) return validationState(result.error);

  const { supabase, userId } = await getAuthenticatedActionContext();
  const { data, error } = await supabase
    .from("life_admin_items")
    .delete()
    .eq("id", result.data.itemId)
    .eq("user_id", userId)
    .select("id")
    .maybeSingle();

  if (error) {
    return { message: "The item could not be deleted. Please try again." };
  }
  if (!data) {
    return { message: "This item is no longer available." };
  }

  revalidateLifeAdmin();
  return { success: "Removed from your life admin list." };
}
