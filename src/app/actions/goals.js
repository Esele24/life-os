"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isIsoDate } from "@/lib/dates.mjs";
import { getAuthenticatedActionContext } from "@/lib/supabase/action-context";

const optionalDateSchema = z
  .string()
  .refine((value) => value === "" || isIsoDate(value), "Choose a valid date.");
const goalIdSchema = z.string().uuid("This goal is no longer available.");
const milestoneIdSchema = z
  .string()
  .uuid("This milestone is no longer available.");
const versionSchema = z.string().max(40);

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

function revalidateGoalPaths() {
  revalidatePath("/goals");
  revalidatePath("/quarters");
  revalidatePath("/challenges");
}

function goalFields() {
  return {
    title: z
      .string()
      .trim()
      .min(1, "Enter a goal.")
      .max(160, "Use 160 characters or fewer."),
    why: z.string().trim().max(1000, "Use 1,000 characters or fewer."),
    targetDate: optionalDateSchema,
  };
}

const createGoalSchema = z.object(goalFields());
const updateGoalSchema = z.object({
  goalId: goalIdSchema,
  ...goalFields(),
  expectedUpdatedAt: versionSchema,
});

export async function createGoal(_previousState, formData) {
  const result = createGoalSchema.safeParse(
    getValues(formData, ["title", "why", "targetDate"]),
  );

  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getAuthenticatedActionContext();
  const { error } = await supabase.from("goals").insert({
    user_id: userId,
    title: result.data.title,
    why: result.data.why,
    target_date: result.data.targetDate || null,
  });

  if (error) {
    return { message: "The goal could not be created. Please try again." };
  }

  revalidateGoalPaths();
  return { success: "Goal created." };
}

export async function updateGoal(_previousState, formData) {
  const result = updateGoalSchema.safeParse(
    getValues(formData, [
      "goalId",
      "title",
      "why",
      "targetDate",
      "expectedUpdatedAt",
    ]),
  );

  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getAuthenticatedActionContext();
  const { data, error } = await supabase
    .from("goals")
    .update({
      title: result.data.title,
      why: result.data.why,
      target_date: result.data.targetDate || null,
    })
    .eq("id", result.data.goalId)
    .eq("user_id", userId)
    .eq("status", "active")
    .eq("updated_at", result.data.expectedUpdatedAt)
    .select("id")
    .maybeSingle();

  if (error) {
    return { message: "The goal could not be saved. Please try again." };
  }
  if (!data) {
    revalidateGoalPaths();
    return {
      conflict: true,
      message: "This goal changed or is no longer active. Reload before saving.",
    };
  }

  revalidateGoalPaths();
  return { success: "Goal saved." };
}

const goalStatusSchema = z.object({
  goalId: goalIdSchema,
  status: z.enum(["active", "completed", "archived"]),
  expectedUpdatedAt: versionSchema,
});

export async function setGoalStatus(_previousState, formData) {
  const result = goalStatusSchema.safeParse(
    getValues(formData, ["goalId", "status", "expectedUpdatedAt"]),
  );

  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getAuthenticatedActionContext();
  const { data, error } = await supabase
    .from("goals")
    .update({ status: result.data.status })
    .eq("id", result.data.goalId)
    .eq("user_id", userId)
    .eq("updated_at", result.data.expectedUpdatedAt)
    .select("id")
    .maybeSingle();

  if (error) {
    return { message: "The goal status could not be changed. Please try again." };
  }
  if (!data) {
    revalidateGoalPaths();
    return {
      conflict: true,
      message: "This goal changed. Reload the latest version and try again.",
    };
  }

  revalidateGoalPaths();
  return {
    success:
      result.data.status === "completed"
        ? "Goal completed."
        : result.data.status === "archived"
          ? "Goal archived."
          : "Goal restored.",
  };
}

const addMilestoneSchema = z.object({
  goalId: goalIdSchema,
  title: z
    .string()
    .trim()
    .min(1, "Enter a milestone.")
    .max(160, "Use 160 characters or fewer."),
  targetDate: optionalDateSchema,
});

export async function addGoalMilestone(_previousState, formData) {
  const result = addMilestoneSchema.safeParse(
    getValues(formData, ["goalId", "title", "targetDate"]),
  );

  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getAuthenticatedActionContext();
  const { data: goal, error: goalError } = await supabase
    .from("goals")
    .select("id")
    .eq("id", result.data.goalId)
    .eq("user_id", userId)
    .eq("status", "active")
    .maybeSingle();

  if (goalError) {
    return { message: "The goal could not be loaded. Please try again." };
  }
  if (!goal) {
    return { message: "This goal is no longer active." };
  }

  const { error } = await supabase.from("goal_milestones").insert({
    user_id: userId,
    goal_id: goal.id,
    title: result.data.title,
    target_date: result.data.targetDate || null,
  });

  if (error) {
    return { message: "The milestone could not be added. Please try again." };
  }

  revalidateGoalPaths();
  return { success: "Milestone added." };
}

const milestoneMutationSchema = z.object({
  goalId: goalIdSchema,
  milestoneId: milestoneIdSchema,
  expectedUpdatedAt: versionSchema,
});

const milestoneCompletionSchema = z.object({
  ...milestoneMutationSchema.shape,
  completed: z.enum(["true", "false"]),
});

async function getActiveMilestone(supabase, userId, goalId, milestoneId) {
  const { data: milestone, error: milestoneError } = await supabase
    .from("goal_milestones")
    .select("id, goal_id")
    .eq("id", milestoneId)
    .eq("goal_id", goalId)
    .eq("user_id", userId)
    .maybeSingle();

  if (milestoneError) {
    return { error: "The milestone could not be loaded. Please try again." };
  }
  if (!milestone) {
    return { error: "This milestone is no longer available." };
  }

  const { data: goal, error: goalError } = await supabase
    .from("goals")
    .select("id")
    .eq("id", goalId)
    .eq("user_id", userId)
    .eq("status", "active")
    .maybeSingle();

  if (goalError) {
    return { error: "The goal could not be loaded. Please try again." };
  }
  if (!goal) {
    return { error: "Milestones can only be changed on active goals." };
  }

  return { milestone };
}

export async function setGoalMilestoneCompleted(_previousState, formData) {
  const result = milestoneCompletionSchema.safeParse(
    getValues(formData, [
      "goalId",
      "milestoneId",
      "expectedUpdatedAt",
      "completed",
    ]),
  );

  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getAuthenticatedActionContext();
  const activeResult = await getActiveMilestone(
    supabase,
    userId,
    result.data.goalId,
    result.data.milestoneId,
  );

  if (activeResult.error) {
    return { message: activeResult.error };
  }

  const { data, error } = await supabase
    .from("goal_milestones")
    .update({
      completed_at:
        result.data.completed === "true" ? new Date().toISOString() : null,
    })
    .eq("id", activeResult.milestone.id)
    .eq("user_id", userId)
    .eq("updated_at", result.data.expectedUpdatedAt)
    .select("id")
    .maybeSingle();

  if (error) {
    return { message: "The milestone could not be updated. Please try again." };
  }
  if (!data) {
    revalidateGoalPaths();
    return {
      conflict: true,
      message: "This milestone changed. Reload the latest version and try again.",
    };
  }

  revalidateGoalPaths();
  return {
    success:
      result.data.completed === "true"
        ? "Milestone completed."
        : "Milestone reopened.",
  };
}

export async function deleteGoalMilestone(_previousState, formData) {
  const result = milestoneMutationSchema.safeParse(
    getValues(formData, ["goalId", "milestoneId", "expectedUpdatedAt"]),
  );

  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getAuthenticatedActionContext();
  const activeResult = await getActiveMilestone(
    supabase,
    userId,
    result.data.goalId,
    result.data.milestoneId,
  );

  if (activeResult.error) {
    return { message: activeResult.error };
  }

  const { data, error } = await supabase
    .from("goal_milestones")
    .delete()
    .eq("id", activeResult.milestone.id)
    .eq("user_id", userId)
    .eq("updated_at", result.data.expectedUpdatedAt)
    .select("id")
    .maybeSingle();

  if (error) {
    return { message: "The milestone could not be deleted. Please try again." };
  }
  if (!data) {
    revalidateGoalPaths();
    return {
      conflict: true,
      message: "This milestone changed. Reload before deleting it.",
    };
  }

  revalidateGoalPaths();
  return { success: "Milestone deleted." };
}

const deleteGoalSchema = z.object({ goalId: goalIdSchema });

export async function deleteGoal(_previousState, formData) {
  const result = deleteGoalSchema.safeParse(getValues(formData, ["goalId"]));

  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getAuthenticatedActionContext();
  const { data, error } = await supabase
    .from("goals")
    .delete()
    .eq("id", result.data.goalId)
    .eq("user_id", userId)
    .select("id")
    .maybeSingle();

  if (error) {
    return { message: "The goal could not be deleted. Please try again." };
  }
  if (!data) {
    return { message: "This goal is no longer available." };
  }

  revalidateGoalPaths();
  return { success: "Goal and its milestones deleted." };
}
