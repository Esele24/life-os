"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getLocalIsoDate, isIsoDate } from "@/lib/dates.mjs";
import { getAuthenticatedActionContext } from "@/lib/supabase/action-context";

const promiseIdSchema = z.string().uuid("This commitment is no longer available.");
const statusSchema = z.enum(["Kept", "In progress", "Broken", "Cancelled"]);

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

const createPromiseSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Name the commitment you want to make.")
    .max(160, "Use 160 characters or fewer."),
  deadline: z.string().refine(isIsoDate, "Choose a valid deadline."),
  reason: z.string().trim().max(1000, "Use 1,000 characters or fewer."),
});

export async function createPromise(_previousState, formData) {
  const result = createPromiseSchema.safeParse(
    getValues(formData, ["title", "deadline", "reason"]),
  );

  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getAuthenticatedActionContext();
  const { error } = await supabase.from("promises").insert({
    user_id: userId,
    title: result.data.title,
    deadline: result.data.deadline,
    reason: result.data.reason,
  });

  if (error) {
    return { message: "The commitment could not be saved. Please try again." };
  }

  revalidatePath("/promises");
  return { success: "Commitment added." };
}

const updatePromiseSchema = z
  .object({
    promiseId: promiseIdSchema,
    status: statusSchema,
    reflection: z.string().trim().max(1200, "Use 1,200 characters or fewer."),
  })
  .superRefine((value, context) => {
    if (
      (value.status === "Broken" || value.status === "Cancelled") &&
      value.reflection.length === 0
    ) {
      context.addIssue({
        code: "custom",
        path: ["reflection"],
        message: "Add a short note about what changed or got in the way.",
      });
    }
  });

export async function updatePromise(_previousState, formData) {
  const result = updatePromiseSchema.safeParse(
    getValues(formData, ["promiseId", "status", "reflection"]),
  );

  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getAuthenticatedActionContext();
  const { data: current, error: currentError } = await supabase
    .from("promises")
    .select("id, status, completed_date")
    .eq("id", result.data.promiseId)
    .eq("user_id", userId)
    .maybeSingle();

  if (currentError) {
    return { message: "The commitment could not be loaded. Please try again." };
  }
  if (!current) {
    revalidatePath("/promises");
    return { message: "This commitment is no longer available. Reload the page." };
  }

  const completedDate =
    result.data.status === "Kept"
      ? current.status === "Kept" && current.completed_date
        ? current.completed_date
        : getLocalIsoDate()
      : null;
  const { data, error } = await supabase
    .from("promises")
    .update({
      status: result.data.status,
      completed_date: completedDate,
      reflection: result.data.reflection,
    })
    .eq("id", result.data.promiseId)
    .eq("user_id", userId)
    .select("id")
    .maybeSingle();

  if (error) {
    return { message: "The commitment could not be updated. Please try again." };
  }
  if (!data) {
    revalidatePath("/promises");
    return { message: "This commitment changed. Reload the latest version and try again." };
  }

  revalidatePath("/promises");
  return { success: "Commitment updated." };
}
