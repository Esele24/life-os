"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isIsoDate } from "@/lib/dates.mjs";
import {
  isDateWithinQuarter,
  MAX_QUARTER_YEAR,
  MIN_QUARTER_YEAR,
} from "@/lib/quarters.mjs";
import { getAuthenticatedActionContext } from "@/lib/supabase/action-context";

const yearSchema = z.coerce
  .number()
  .int()
  .min(MIN_QUARTER_YEAR, "Choose a supported year.")
  .max(MAX_QUARTER_YEAR, "Choose a supported year.");
const quarterSchema = z.coerce.number().int().min(1).max(4);
const goalIdSchema = z.string().uuid("This goal is no longer available.");
const focusVersionSchema = z.string().max(40);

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

function selectionFields() {
  return {
    year: yearSchema,
    quarter: quarterSchema,
  };
}

async function findQuarterPlan(supabase, userId, year, quarter) {
  const { data, error } = await supabase
    .from("quarter_plans")
    .select("id")
    .eq("user_id", userId)
    .eq("year", year)
    .eq("quarter_number", quarter)
    .maybeSingle();

  if (error) {
    return { error: "The quarter plan could not be loaded. Please try again." };
  }

  return { plan: data };
}

async function getOrCreateQuarterPlan(supabase, userId, year, quarter) {
  const existing = await findQuarterPlan(supabase, userId, year, quarter);
  if (existing.error || existing.plan) {
    return existing;
  }

  const { data, error } = await supabase
    .from("quarter_plans")
    .insert({
      user_id: userId,
      year,
      quarter_number: quarter,
    })
    .select("id")
    .maybeSingle();

  if (error?.code === "23505") {
    return findQuarterPlan(supabase, userId, year, quarter);
  }
  if (error || !data) {
    return { error: "The quarter plan could not be created. Please try again." };
  }

  return { plan: data };
}

const saveQuarterFocusSchema = z.object({
  ...selectionFields(),
  focus: z.string().trim().max(1000, "Use 1,000 characters or fewer."),
  expectedUpdatedAt: focusVersionSchema,
});

export async function saveQuarterFocus(_previousState, formData) {
  const result = saveQuarterFocusSchema.safeParse(
    getValues(formData, ["year", "quarter", "focus", "expectedUpdatedAt"]),
  );

  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getAuthenticatedActionContext();
  const { year, quarter, focus, expectedUpdatedAt } = result.data;

  if (expectedUpdatedAt) {
    const { data, error } = await supabase
      .from("quarter_plans")
      .update({ focus })
      .eq("user_id", userId)
      .eq("year", year)
      .eq("quarter_number", quarter)
      .eq("updated_at", expectedUpdatedAt)
      .select("id")
      .maybeSingle();

    if (error) {
      return { message: "The quarter focus could not be saved. Please try again." };
    }
    if (!data) {
      revalidatePath("/quarters");
      return {
        conflict: true,
        message: "This quarter plan changed. Reload before saving again.",
      };
    }
  } else {
    const { error } = await supabase.from("quarter_plans").insert({
      user_id: userId,
      year,
      quarter_number: quarter,
      focus,
    });

    if (error?.code === "23505") {
      revalidatePath("/quarters");
      return {
        conflict: true,
        message: "This quarter plan was created elsewhere. Reload before saving.",
      };
    }
    if (error) {
      return { message: "The quarter focus could not be saved. Please try again." };
    }
  }

  revalidatePath("/quarters");
  return { success: "Quarter focus saved." };
}

const assignGoalSchema = z.object({
  ...selectionFields(),
  goalId: goalIdSchema,
});

export async function assignGoalToQuarter(_previousState, formData) {
  const result = assignGoalSchema.safeParse(
    getValues(formData, ["year", "quarter", "goalId"]),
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
    return { message: "Only active goals can be added to a quarter." };
  }

  const planResult = await getOrCreateQuarterPlan(
    supabase,
    userId,
    result.data.year,
    result.data.quarter,
  );

  if (planResult.error) {
    return { message: planResult.error };
  }

  const { error } = await supabase.from("quarter_goals").insert({
    user_id: userId,
    quarter_plan_id: planResult.plan.id,
    goal_id: goal.id,
  });

  if (error?.code === "23505") {
    revalidatePath("/quarters");
    return { message: "This goal is already in the selected quarter." };
  }
  if (error) {
    return { message: "The goal could not be added to this quarter." };
  }

  revalidatePath("/quarters");
  return { success: "Goal added to the quarter." };
}

const removeGoalSchema = z.object({
  ...selectionFields(),
  goalId: goalIdSchema,
});

export async function removeGoalFromQuarter(_previousState, formData) {
  const result = removeGoalSchema.safeParse(
    getValues(formData, ["year", "quarter", "goalId"]),
  );

  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getAuthenticatedActionContext();
  const planResult = await findQuarterPlan(
    supabase,
    userId,
    result.data.year,
    result.data.quarter,
  );

  if (planResult.error) {
    return { message: planResult.error };
  }
  if (!planResult.plan) {
    return { message: "This goal is not assigned to a quarter." };
  }

  const { data, error } = await supabase
    .from("quarter_goals")
    .delete()
    .eq("user_id", userId)
    .eq("quarter_plan_id", planResult.plan.id)
    .eq("goal_id", result.data.goalId)
    .select("id")
    .maybeSingle();

  if (error) {
    return { message: "The goal could not be removed from this quarter." };
  }
  if (!data) {
    return { message: "This goal is no longer assigned to the quarter." };
  }

  revalidatePath("/quarters");
  return { success: "Goal removed from the quarter. The goal itself is unchanged." };
}

const addQuarterMilestoneSchema = z.object({
  ...selectionFields(),
  goalId: goalIdSchema,
  title: z
    .string()
    .trim()
    .min(1, "Enter a milestone.")
    .max(160, "Use 160 characters or fewer."),
  targetDate: z
    .string()
    .refine(isIsoDate, "Choose a valid milestone date."),
});

export async function addQuarterMilestone(_previousState, formData) {
  const result = addQuarterMilestoneSchema.safeParse(
    getValues(formData, ["year", "quarter", "goalId", "title", "targetDate"]),
  );

  if (!result.success) {
    return validationState(result.error);
  }

  const { year, quarter, goalId, title, targetDate } = result.data;
  if (!isDateWithinQuarter(targetDate, year, quarter)) {
    return {
      fieldErrors: {
        targetDate: ["Choose a date within this quarter."],
      },
      message: "Check the highlighted fields and try again.",
    };
  }

  const { supabase, userId } = await getAuthenticatedActionContext();
  const { data: goal, error: goalError } = await supabase
    .from("goals")
    .select("id")
    .eq("id", goalId)
    .eq("user_id", userId)
    .eq("status", "active")
    .maybeSingle();

  if (goalError) {
    return { message: "The goal could not be loaded. Please try again." };
  }
  if (!goal) {
    return { message: "This goal is no longer active." };
  }

  const planResult = await findQuarterPlan(supabase, userId, year, quarter);
  if (planResult.error) {
    return { message: planResult.error };
  }
  if (!planResult.plan) {
    return { message: "Add this goal to the quarter before adding milestones." };
  }

  const { data: assignment, error: assignmentError } = await supabase
    .from("quarter_goals")
    .select("id")
    .eq("user_id", userId)
    .eq("quarter_plan_id", planResult.plan.id)
    .eq("goal_id", goal.id)
    .maybeSingle();

  if (assignmentError) {
    return { message: "The quarter goal could not be loaded. Please try again." };
  }
  if (!assignment) {
    return { message: "Add this goal to the quarter before adding milestones." };
  }

  const { error } = await supabase.from("goal_milestones").insert({
    user_id: userId,
    goal_id: goal.id,
    title,
    target_date: targetDate,
  });

  if (error) {
    return { message: "The milestone could not be added. Please try again." };
  }

  revalidatePath("/quarters");
  revalidatePath("/goals");
  return { success: "Quarter milestone added." };
}
