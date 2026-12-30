"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isIsoDate, isValidTimeRange } from "@/lib/dates.mjs";
import {
  getAuthenticatedActionContext as getActionContext,
} from "@/lib/supabase/action-context";

const dateSchema = z.string().refine(isIsoDate, "Choose a valid date.");
const versionSchema = z.string().max(40);
const prioritySchema = z.enum(["low", "normal", "high"]);
const taskIdSchema = z.string().uuid("This task is no longer available.");
const blockIdSchema = z.string().uuid("This time block is no longer available.");
const habitIdSchema = z.string().uuid("This habit is no longer available.");

const dailyPlanSchema = z.object({
  planDate: dateSchema,
  intention: z.string().trim().max(1000, "Use 1,000 characters or fewer."),
  priorityOne: z.string().trim().max(160, "Use 160 characters or fewer."),
  priorityTwo: z.string().trim().max(160, "Use 160 characters or fewer."),
  priorityThree: z.string().trim().max(160, "Use 160 characters or fewer."),
  expectedUpdatedAt: versionSchema,
});

const dailyTaskSchema = z.object({
  scheduledDate: dateSchema,
  goalId: z.union([
    z.literal(""),
    z.string().uuid("Choose a valid goal."),
  ]),
  title: z
    .string()
    .trim()
    .min(1, "Enter a task.")
    .max(200, "Use 200 characters or fewer."),
  details: z.string().trim().max(1000, "Use 1,000 characters or fewer."),
  dueTime: z.union([
    z.literal(""),
    z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a valid time."),
  ]),
  priority: prioritySchema,
});

const dailyReflectionSchema = z.object({
  reflectionDate: dateSchema,
  feeling: z.string().trim().max(2000, "Use 2,000 characters or fewer."),
  gratitude: z.string().trim().max(2000, "Use 2,000 characters or fewer."),
  wins: z.string().trim().max(2000, "Use 2,000 characters or fewer."),
  lessons: z.string().trim().max(2000, "Use 2,000 characters or fewer."),
  challenges: z.string().trim().max(2000, "Use 2,000 characters or fewer."),
  shortcomings: z.string().trim().max(2000, "Use 2,000 characters or fewer."),
  promisesKept: z.enum(["", "yes", "partly", "no"]),
  tomorrowFocus: z
    .string()
    .trim()
    .max(2000, "Use 2,000 characters or fewer."),
  expectedUpdatedAt: versionSchema,
});

const timeBlockSchema = z
  .object({
    scheduledDate: dateSchema,
    title: z
      .string()
      .trim()
      .min(1, "Enter a name for this block.")
      .max(160, "Use 160 characters or fewer."),
    details: z.string().trim().max(1000, "Use 1,000 characters or fewer."),
    startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a valid start time."),
    endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a valid end time."),
  })
  .refine((value) => isValidTimeRange(value.startTime, value.endTime), {
    message: "The end time must be later than the start time.",
    path: ["endTime"],
  });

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

function planValues(result, userId) {
  return {
    user_id: userId,
    plan_date: result.planDate,
    intention: result.intention,
    priority_one: result.priorityOne,
    priority_two: result.priorityTwo,
    priority_three: result.priorityThree,
  };
}

function conflictState(record = "item") {
  return {
    conflict: true,
    message: `This ${record} changed on another device. Reload the latest ${record} before saving again.`,
  };
}

async function validateGoalLink(supabase, userId, goalId) {
  if (!goalId) {
    return { goalId: null };
  }

  const { data, error } = await supabase
    .from("goals")
    .select("id")
    .eq("id", goalId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    return { error: "The linked goal could not be checked. Please try again." };
  }
  if (!data) {
    return { error: "That goal is no longer available to this account." };
  }

  return { goalId: data.id };
}

export async function saveDailyPlan(_previousState, formData) {
  const result = dailyPlanSchema.safeParse(
    getValues(formData, [
      "planDate",
      "intention",
      "priorityOne",
      "priorityTwo",
      "priorityThree",
      "expectedUpdatedAt",
    ]),
  );

  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getActionContext();
  const values = planValues(result.data, userId);

  if (result.data.expectedUpdatedAt) {
    const { data, error } = await supabase
      .from("daily_plans")
      .update({
        intention: values.intention,
        priority_one: values.priority_one,
        priority_two: values.priority_two,
        priority_three: values.priority_three,
      })
      .eq("user_id", userId)
      .eq("plan_date", result.data.planDate)
      .eq("updated_at", result.data.expectedUpdatedAt)
      .select("updated_at")
      .maybeSingle();

    if (error) {
      return { message: "Your day plan could not be saved. Please try again." };
    }
    if (!data) {
      return conflictState("day plan");
    }

    revalidatePath("/daily");
    revalidatePath("/dashboard");
    return { success: "Day plan saved.", updatedAt: data.updated_at };
  }

  const { data, error } = await supabase
    .from("daily_plans")
    .insert(values)
    .select("updated_at")
    .single();

  if (error?.code === "23505") {
    return conflictState("day plan");
  }
  if (error || !data) {
    return { message: "Your day plan could not be saved. Please try again." };
  }

  revalidatePath("/daily");
  revalidatePath("/dashboard");
  return { success: "Day plan saved.", updatedAt: data.updated_at };
}

export async function addDailyTask(_previousState, formData) {
  const result = dailyTaskSchema.safeParse(
    getValues(formData, [
      "scheduledDate",
      "goalId",
      "title",
      "details",
      "dueTime",
      "priority",
    ]),
  );

  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getActionContext();
  const goalLink = await validateGoalLink(
    supabase,
    userId,
    result.data.goalId,
  );
  if (goalLink.error) {
    return { message: goalLink.error };
  }

  const { error } = await supabase.from("tasks").insert({
    user_id: userId,
    scheduled_date: result.data.scheduledDate,
    goal_id: goalLink.goalId,
    title: result.data.title,
    details: result.data.details,
    due_time: result.data.dueTime || null,
    priority: result.data.priority,
  });

  if (error) {
    return { message: "The task could not be added. Please try again." };
  }

  revalidatePath("/daily");
  revalidatePath("/dashboard");
  return { success: "Task added." };
}

const taskMutationSchema = z.object({
  taskId: taskIdSchema,
  completed: z.enum(["true", "false"]),
  expectedUpdatedAt: versionSchema,
});

export async function toggleDailyTask(_previousState, formData) {
  const result = taskMutationSchema.safeParse(
    getValues(formData, ["taskId", "completed", "expectedUpdatedAt"]),
  );

  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getActionContext();
  const { data, error } = await supabase
    .from("tasks")
    .update({
      completed_at:
        result.data.completed === "true" ? new Date().toISOString() : null,
    })
    .eq("id", result.data.taskId)
    .eq("user_id", userId)
    .eq("updated_at", result.data.expectedUpdatedAt)
    .select("id")
    .maybeSingle();

  if (error) {
    return { message: "The task status could not be updated. Please try again." };
  }
  if (!data) {
    return conflictState("task");
  }

  revalidatePath("/daily");
  revalidatePath("/dashboard");
  return { success: "Task updated." };
}

const editTaskSchema = dailyTaskSchema.extend({
  taskId: taskIdSchema,
  expectedUpdatedAt: versionSchema,
});

export async function editDailyTask(_previousState, formData) {
  const result = editTaskSchema.safeParse(
    getValues(formData, [
      "taskId",
      "scheduledDate",
      "goalId",
      "title",
      "details",
      "dueTime",
      "priority",
      "expectedUpdatedAt",
    ]),
  );

  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getActionContext();
  const goalLink = await validateGoalLink(
    supabase,
    userId,
    result.data.goalId,
  );
  if (goalLink.error) {
    return { message: goalLink.error };
  }

  const { data, error } = await supabase
    .from("tasks")
    .update({
      scheduled_date: result.data.scheduledDate,
      goal_id: goalLink.goalId,
      title: result.data.title,
      details: result.data.details,
      due_time: result.data.dueTime || null,
      priority: result.data.priority,
    })
    .eq("id", result.data.taskId)
    .eq("user_id", userId)
    .eq("updated_at", result.data.expectedUpdatedAt)
    .select("id")
    .maybeSingle();

  if (error) {
    return { message: "The task could not be updated. Please try again." };
  }
  if (!data) {
    return conflictState("task");
  }

  revalidatePath("/daily");
  revalidatePath("/dashboard");
  return { success: "Task updated." };
}

const deleteTaskSchema = z.object({
  taskId: taskIdSchema,
  expectedUpdatedAt: versionSchema,
});

export async function deleteDailyTask(_previousState, formData) {
  const result = deleteTaskSchema.safeParse(
    getValues(formData, ["taskId", "expectedUpdatedAt"]),
  );

  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getActionContext();
  const { data, error } = await supabase
    .from("tasks")
    .delete()
    .eq("id", result.data.taskId)
    .eq("user_id", userId)
    .eq("updated_at", result.data.expectedUpdatedAt)
    .select("id")
    .maybeSingle();

  if (error) {
    return { message: "The task could not be removed. Please try again." };
  }
  if (!data) {
    return conflictState("task");
  }

  revalidatePath("/daily");
  revalidatePath("/dashboard");
  return { success: "Task removed." };
}

export async function saveDailyReflection(_previousState, formData) {
  const result = dailyReflectionSchema.safeParse(
    getValues(formData, [
      "reflectionDate",
      "feeling",
      "gratitude",
      "wins",
      "lessons",
      "challenges",
      "shortcomings",
      "promisesKept",
      "tomorrowFocus",
      "expectedUpdatedAt",
    ]),
  );

  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getActionContext();
  const values = {
    user_id: userId,
    reflection_date: result.data.reflectionDate,
    feeling: result.data.feeling,
    gratitude: result.data.gratitude,
    wins: result.data.wins,
    lessons: result.data.lessons,
    challenges: result.data.challenges,
    shortcomings: result.data.shortcomings,
    promises_kept: result.data.promisesKept || null,
    tomorrow_focus: result.data.tomorrowFocus,
  };

  if (result.data.expectedUpdatedAt) {
    const { data, error } = await supabase
      .from("daily_reflections")
      .update({
        feeling: values.feeling,
        gratitude: values.gratitude,
        wins: values.wins,
        lessons: values.lessons,
        challenges: values.challenges,
        shortcomings: values.shortcomings,
        promises_kept: values.promises_kept,
        tomorrow_focus: values.tomorrow_focus,
      })
      .eq("user_id", userId)
      .eq("reflection_date", result.data.reflectionDate)
      .eq("updated_at", result.data.expectedUpdatedAt)
      .select("updated_at")
      .maybeSingle();

    if (error) {
      return { message: "Your reflection could not be saved. Please try again." };
    }
    if (!data) {
      return conflictState("reflection");
    }

    revalidatePath("/daily");
    revalidatePath("/dashboard");
    return { success: "Reflection saved.", updatedAt: data.updated_at };
  }

  const { data, error } = await supabase
    .from("daily_reflections")
    .insert(values)
    .select("updated_at")
    .single();

  if (error?.code === "23505") {
    return conflictState("reflection");
  }
  if (error || !data) {
    return { message: "Your reflection could not be saved. Please try again." };
  }

  revalidatePath("/daily");
  revalidatePath("/dashboard");
  return { success: "Reflection saved.", updatedAt: data.updated_at };
}

function timeBlockConflictState() {
  return {
    message:
      "This time overlaps another block. Choose a different time or edit the existing block.",
  };
}

export async function addTimeBlock(_previousState, formData) {
  const result = timeBlockSchema.safeParse(
    getValues(formData, [
      "scheduledDate",
      "title",
      "details",
      "startTime",
      "endTime",
    ]),
  );

  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getActionContext();
  const { error } = await supabase.from("time_blocks").insert({
    user_id: userId,
    scheduled_date: result.data.scheduledDate,
    title: result.data.title,
    details: result.data.details,
    start_time: result.data.startTime,
    end_time: result.data.endTime,
  });

  if (error?.code === "23P01") {
    return timeBlockConflictState();
  }
  if (error) {
    return { message: "The time block could not be added. Please try again." };
  }

  revalidatePath("/daily");
  revalidatePath("/dashboard");
  return { success: "Time block added." };
}

const timeBlockMutationSchema = timeBlockSchema.extend({
  blockId: blockIdSchema,
  expectedUpdatedAt: versionSchema,
});

export async function editTimeBlock(_previousState, formData) {
  const result = timeBlockMutationSchema.safeParse(
    getValues(formData, [
      "blockId",
      "scheduledDate",
      "title",
      "details",
      "startTime",
      "endTime",
      "expectedUpdatedAt",
    ]),
  );

  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getActionContext();
  const { data, error } = await supabase
    .from("time_blocks")
    .update({
      scheduled_date: result.data.scheduledDate,
      title: result.data.title,
      details: result.data.details,
      start_time: result.data.startTime,
      end_time: result.data.endTime,
    })
    .eq("id", result.data.blockId)
    .eq("user_id", userId)
    .eq("updated_at", result.data.expectedUpdatedAt)
    .select("id")
    .maybeSingle();

  if (error?.code === "23P01") {
    return timeBlockConflictState();
  }
  if (error) {
    return { message: "The time block could not be updated. Please try again." };
  }
  if (!data) {
    return conflictState("time block");
  }

  revalidatePath("/daily");
  revalidatePath("/dashboard");
  return { success: "Time block updated." };
}

const deleteTimeBlockSchema = z.object({
  blockId: blockIdSchema,
  expectedUpdatedAt: versionSchema,
});

export async function deleteTimeBlock(_previousState, formData) {
  const result = deleteTimeBlockSchema.safeParse(
    getValues(formData, ["blockId", "expectedUpdatedAt"]),
  );

  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getActionContext();
  const { data, error } = await supabase
    .from("time_blocks")
    .delete()
    .eq("id", result.data.blockId)
    .eq("user_id", userId)
    .eq("updated_at", result.data.expectedUpdatedAt)
    .select("id")
    .maybeSingle();

  if (error) {
    return { message: "The time block could not be removed. Please try again." };
  }
  if (!data) {
    return conflictState("time block");
  }

  revalidatePath("/daily");
  revalidatePath("/dashboard");
  return { success: "Time block removed." };
}

const createHabitSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Enter a habit.")
    .max(160, "Use 160 characters or fewer."),
});

export async function createHabit(_previousState, formData) {
  const result = createHabitSchema.safeParse(getValues(formData, ["title"]));

  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getActionContext();
  const { error } = await supabase.from("habits").insert({
    user_id: userId,
    title: result.data.title,
  });

  if (error) {
    return { message: "The habit could not be added. Please try again." };
  }

  revalidatePath("/habits");
  revalidatePath("/dashboard");
  return { success: "Habit added." };
}

const habitCheckInSchema = z.object({
  habitId: habitIdSchema,
  checkInDate: dateSchema,
  completed: z.enum(["true", "false"]),
});

export async function setHabitCheckIn(_previousState, formData) {
  const result = habitCheckInSchema.safeParse(
    getValues(formData, ["habitId", "checkInDate", "completed"]),
  );

  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getActionContext();
  const { habitId, checkInDate, completed } = result.data;

  if (completed === "true") {
    const { data: habit, error: habitError } = await supabase
      .from("habits")
      .select("id")
      .eq("id", habitId)
      .eq("user_id", userId)
      .eq("is_active", true)
      .maybeSingle();

    if (habitError) {
      return { message: "The habit could not be checked. Please try again." };
    }
    if (!habit) {
      return { message: "This habit is no longer active." };
    }

    const { error } = await supabase.from("habit_check_ins").insert({
      user_id: userId,
      habit_id: habitId,
      check_in_date: checkInDate,
    });

    if (error && error.code !== "23505") {
      return { message: "The habit could not be checked. Please try again." };
    }
  } else {
    const { error } = await supabase
      .from("habit_check_ins")
      .delete()
      .eq("user_id", userId)
      .eq("habit_id", habitId)
      .eq("check_in_date", checkInDate);

    if (error) {
      return { message: "The habit could not be reopened. Please try again." };
    }
  }

  revalidatePath("/habits");
  revalidatePath("/dashboard");
  return {
    success: completed === "true" ? "Habit checked off." : "Check-in removed.",
  };
}

const setHabitActiveSchema = z.object({
  habitId: habitIdSchema,
  isActive: z.enum(["true", "false"]),
});

export async function setHabitActive(_previousState, formData) {
  const result = setHabitActiveSchema.safeParse(
    getValues(formData, ["habitId", "isActive"]),
  );

  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getActionContext();
  const { data, error } = await supabase
    .from("habits")
    .update({ is_active: result.data.isActive === "true" })
    .eq("id", result.data.habitId)
    .eq("user_id", userId)
    .select("id")
    .maybeSingle();

  if (error) {
    return {
      message: `The habit could not be ${result.data.isActive === "true" ? "restored" : "archived"}. Please try again.`,
    };
  }
  if (!data) {
    return { message: "This habit is no longer available." };
  }

  revalidatePath("/habits");
  revalidatePath("/dashboard");
  return {
    success:
      result.data.isActive === "true" ? "Habit restored." : "Habit archived.",
  };
}

const deleteHabitSchema = z.object({
  habitId: habitIdSchema,
});

export async function deleteHabit(_previousState, formData) {
  const result = deleteHabitSchema.safeParse(getValues(formData, ["habitId"]));

  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getActionContext();
  const { data, error } = await supabase
    .from("habits")
    .delete()
    .eq("id", result.data.habitId)
    .eq("user_id", userId)
    .select("id")
    .maybeSingle();

  if (error) {
    return { message: "The habit could not be deleted. Please try again." };
  }
  if (!data) {
    return { message: "This habit is no longer available." };
  }

  revalidatePath("/habits");
  revalidatePath("/dashboard");
  return { success: "Habit and its check-in history deleted." };
}
