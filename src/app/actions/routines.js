"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isIsoDate } from "@/lib/dates.mjs";
import { getAuthenticatedActionContext } from "@/lib/supabase/action-context";

const dateSchema = z.string().refine(isIsoDate, "Choose a valid date.");
const routineIdSchema = z.string().uuid("This routine is no longer available.");
const stepIdSchema = z.string().uuid("This routine step is no longer available.");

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

const createRoutineSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Enter a routine name.")
    .max(120, "Use 120 characters or fewer."),
});

export async function createRoutine(_previousState, formData) {
  const result = createRoutineSchema.safeParse(getValues(formData, ["title"]));

  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getAuthenticatedActionContext();
  const { error } = await supabase.from("routines").insert({
    user_id: userId,
    title: result.data.title,
  });

  if (error) {
    return { message: "The routine could not be created. Please try again." };
  }

  revalidatePath("/routines");
  revalidatePath("/dashboard");
  return { success: "Routine created." };
}

const addRoutineStepSchema = z.object({
  routineId: routineIdSchema,
  title: z
    .string()
    .trim()
    .min(1, "Enter a step.")
    .max(160, "Use 160 characters or fewer."),
});

export async function addRoutineStep(_previousState, formData) {
  const result = addRoutineStepSchema.safeParse(
    getValues(formData, ["routineId", "title"]),
  );

  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getAuthenticatedActionContext();
  const { data: routine, error: routineError } = await supabase
    .from("routines")
    .select("id")
    .eq("id", result.data.routineId)
    .eq("user_id", userId)
    .eq("is_active", true)
    .maybeSingle();

  if (routineError) {
    return { message: "The routine could not be loaded. Please try again." };
  }
  if (!routine) {
    return { message: "This routine is no longer active." };
  }

  const { data: lastStep, error: stepError } = await supabase
    .from("routine_steps")
    .select("step_order")
    .eq("routine_id", routine.id)
    .eq("user_id", userId)
    .order("step_order", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (stepError) {
    return { message: "The routine steps could not be loaded. Please try again." };
  }

  const nextOrder = lastStep ? lastStep.step_order + 1 : 0;
  if (nextOrder > 49) {
    return { message: "A routine can have up to 50 steps." };
  }

  const { error } = await supabase.from("routine_steps").insert({
    user_id: userId,
    routine_id: routine.id,
    title: result.data.title,
    step_order: nextOrder,
  });

  if (error) {
    if (error.code === "23505") {
      return {
        message: "Another step was added at the same time. Please try again.",
      };
    }
    return { message: "The step could not be added. Please try again." };
  }

  revalidatePath("/routines");
  revalidatePath("/dashboard");
  return { success: "Step added." };
}

const stepCheckInSchema = z.object({
  stepId: stepIdSchema,
  checkInDate: dateSchema,
  completed: z.enum(["true", "false"]),
});

export async function setRoutineStepCheckIn(_previousState, formData) {
  const result = stepCheckInSchema.safeParse(
    getValues(formData, ["stepId", "checkInDate", "completed"]),
  );

  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getAuthenticatedActionContext();
  const { stepId, checkInDate, completed } = result.data;

  if (completed === "true") {
    const { data: step, error: stepError } = await supabase
      .from("routine_steps")
      .select("id, routine_id")
      .eq("id", stepId)
      .eq("user_id", userId)
      .maybeSingle();

    if (stepError) {
      return { message: "The routine step could not be loaded. Please try again." };
    }
    if (!step) {
      return { message: "This routine step is no longer available." };
    }

    const { data: routine, error: routineError } = await supabase
      .from("routines")
      .select("id")
      .eq("id", step.routine_id)
      .eq("user_id", userId)
      .eq("is_active", true)
      .maybeSingle();

    if (routineError) {
      return { message: "The routine could not be loaded. Please try again." };
    }
    if (!routine) {
      return { message: "This routine is archived." };
    }

    const { error } = await supabase.from("routine_step_check_ins").insert({
      user_id: userId,
      routine_step_id: stepId,
      check_in_date: checkInDate,
    });

    if (error && error.code !== "23505") {
      return { message: "The step could not be checked. Please try again." };
    }
  } else {
    const { error } = await supabase
      .from("routine_step_check_ins")
      .delete()
      .eq("user_id", userId)
      .eq("routine_step_id", stepId)
      .eq("check_in_date", checkInDate);

    if (error) {
      return { message: "The step could not be reopened. Please try again." };
    }
  }

  revalidatePath("/routines");
  revalidatePath("/dashboard");
  return {
    success: completed === "true" ? "Step checked off." : "Check-in removed.",
  };
}

const setRoutineActiveSchema = z.object({
  routineId: routineIdSchema,
  isActive: z.enum(["true", "false"]),
});

export async function setRoutineActive(_previousState, formData) {
  const result = setRoutineActiveSchema.safeParse(
    getValues(formData, ["routineId", "isActive"]),
  );

  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getAuthenticatedActionContext();
  const { data, error } = await supabase
    .from("routines")
    .update({ is_active: result.data.isActive === "true" })
    .eq("id", result.data.routineId)
    .eq("user_id", userId)
    .select("id")
    .maybeSingle();

  if (error) {
    return { message: "The routine status could not be changed. Please try again." };
  }
  if (!data) {
    return { message: "This routine is no longer available." };
  }

  revalidatePath("/routines");
  revalidatePath("/dashboard");
  return {
    success:
      result.data.isActive === "true" ? "Routine restored." : "Routine archived.",
  };
}

const deleteRoutineSchema = z.object({
  routineId: routineIdSchema,
});

export async function deleteRoutine(_previousState, formData) {
  const result = deleteRoutineSchema.safeParse(
    getValues(formData, ["routineId"]),
  );

  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getAuthenticatedActionContext();
  const { data, error } = await supabase
    .from("routines")
    .delete()
    .eq("id", result.data.routineId)
    .eq("user_id", userId)
    .select("id")
    .maybeSingle();

  if (error) {
    return { message: "The routine could not be deleted. Please try again." };
  }
  if (!data) {
    return { message: "This routine is no longer available." };
  }

  revalidatePath("/routines");
  revalidatePath("/dashboard");
  return { success: "Routine and its step history deleted." };
}
