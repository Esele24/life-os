"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isIsoDate } from "@/lib/dates.mjs";
import { isChallengeDate } from "@/lib/challenges.mjs";
import { getAuthenticatedActionContext } from "@/lib/supabase/action-context";

const challengeIdSchema = z.string().uuid("This challenge is no longer available.");
const goalIdSchema = z.string().uuid("This goal is no longer available.");
const versionSchema = z.string().max(40);
const challengeStatusSchema = z.enum(["active", "completed", "archived"]);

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

function challengeFields() {
  return {
    title: z
      .string()
      .trim()
      .min(1, "Enter a challenge name.")
      .max(160, "Use 160 characters or fewer."),
    why: z.string().trim().max(1000, "Use 1,000 characters or fewer."),
    startDate: z.string().refine(isIsoDate, "Choose a valid start date."),
    endDate: z.string().refine(isIsoDate, "Choose a valid end date."),
  };
}

const createChallengeSchema = z
  .object(challengeFields())
  .refine((value) => value.endDate >= value.startDate, {
    message: "The end date must be on or after the start date.",
    path: ["endDate"],
  });

const updateChallengeSchema = z
  .object({
    challengeId: challengeIdSchema,
    ...challengeFields(),
    expectedUpdatedAt: versionSchema,
  })
  .refine((value) => value.endDate >= value.startDate, {
    message: "The end date must be on or after the start date.",
    path: ["endDate"],
  });

function revalidateChallengePaths() {
  revalidatePath("/challenges");
}

export async function createChallenge(_previousState, formData) {
  const result = createChallengeSchema.safeParse(
    getValues(formData, ["title", "why", "startDate", "endDate"]),
  );

  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getAuthenticatedActionContext();
  const { error } = await supabase.from("challenges").insert({
    user_id: userId,
    title: result.data.title,
    why: result.data.why,
    start_date: result.data.startDate,
    end_date: result.data.endDate,
  });

  if (error) {
    return { message: "The challenge could not be created. Please try again." };
  }

  revalidateChallengePaths();
  return { success: "Challenge created." };
}

export async function updateChallenge(_previousState, formData) {
  const result = updateChallengeSchema.safeParse(
    getValues(formData, [
      "challengeId",
      "title",
      "why",
      "startDate",
      "endDate",
      "expectedUpdatedAt",
    ]),
  );

  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getAuthenticatedActionContext();
  const { data: checkIns, error: checkInsError } = await supabase
    .from("challenge_check_ins")
    .select("check_in_date")
    .eq("user_id", userId)
    .eq("challenge_id", result.data.challengeId);

  if (checkInsError) {
    return {
      message: "Existing challenge check-ins could not be verified. Please try again.",
    };
  }
  if (
    (checkIns ?? []).some(
      ({ check_in_date }) =>
        check_in_date < result.data.startDate ||
        check_in_date > result.data.endDate,
    )
  ) {
    return {
      fieldErrors: {
        startDate: ["Dates must include all check-ins already recorded."],
        endDate: ["Dates must include all check-ins already recorded."],
      },
      message: "Check the highlighted fields and try again.",
    };
  }

  const { data, error } = await supabase
    .from("challenges")
    .update({
      title: result.data.title,
      why: result.data.why,
      start_date: result.data.startDate,
      end_date: result.data.endDate,
    })
    .eq("id", result.data.challengeId)
    .eq("user_id", userId)
    .eq("status", "active")
    .eq("updated_at", result.data.expectedUpdatedAt)
    .select("id")
    .maybeSingle();

  if (error) {
    return { message: "The challenge could not be saved. Please try again." };
  }
  if (!data) {
    revalidateChallengePaths();
    return {
      conflict: true,
      message: "This challenge changed or is no longer active. Reload before saving.",
    };
  }

  revalidateChallengePaths();
  return { success: "Challenge saved." };
}

const statusSchema = z.object({
  challengeId: challengeIdSchema,
  status: challengeStatusSchema,
  expectedUpdatedAt: versionSchema,
});

export async function setChallengeStatus(_previousState, formData) {
  const result = statusSchema.safeParse(
    getValues(formData, ["challengeId", "status", "expectedUpdatedAt"]),
  );

  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getAuthenticatedActionContext();
  const { data, error } = await supabase
    .from("challenges")
    .update({ status: result.data.status })
    .eq("id", result.data.challengeId)
    .eq("user_id", userId)
    .eq("updated_at", result.data.expectedUpdatedAt)
    .select("id")
    .maybeSingle();

  if (error) {
    return { message: "The challenge status could not be changed. Please try again." };
  }
  if (!data) {
    revalidateChallengePaths();
    return {
      conflict: true,
      message: "This challenge changed. Reload the latest version and try again.",
    };
  }

  revalidateChallengePaths();
  return {
    success:
      result.data.status === "completed"
        ? "Challenge completed."
        : result.data.status === "archived"
          ? "Challenge archived."
          : "Challenge restored.",
  };
}

const checkInSchema = z.object({
  challengeId: challengeIdSchema,
  checkInDate: z.string().refine(isIsoDate, "Choose a valid check-in date."),
  completed: z.enum(["true", "false"]),
});

export async function toggleChallengeCheckIn(_previousState, formData) {
  const result = checkInSchema.safeParse(
    getValues(formData, ["challengeId", "checkInDate", "completed"]),
  );

  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getAuthenticatedActionContext();
  const { data: challenge, error: challengeError } = await supabase
    .from("challenges")
    .select("id, start_date, end_date, status")
    .eq("id", result.data.challengeId)
    .eq("user_id", userId)
    .maybeSingle();

  if (challengeError) {
    return { message: "The challenge could not be loaded. Please try again." };
  }
  if (!challenge) {
    return { message: "This challenge is no longer available." };
  }
  if (challenge.status !== "active") {
    return { message: "Only active challenges can be checked in." };
  }
  if (
    !isChallengeDate(
      result.data.checkInDate,
      challenge.start_date,
      challenge.end_date,
    )
  ) {
    return { message: "Choose a date within this challenge’s time frame." };
  }

  if (result.data.completed === "true") {
    const { error } = await supabase.from("challenge_check_ins").insert({
      user_id: userId,
      challenge_id: challenge.id,
      check_in_date: result.data.checkInDate,
    });

    if (error?.code === "23505") {
      revalidateChallengePaths();
      return { success: "A check-in is already recorded for this date." };
    }
    if (error) {
      return { message: "The check-in could not be saved. Please try again." };
    }
  } else {
    const { data, error } = await supabase
      .from("challenge_check_ins")
      .delete()
      .eq("user_id", userId)
      .eq("challenge_id", challenge.id)
      .eq("check_in_date", result.data.checkInDate)
      .select("id")
      .maybeSingle();

    if (error) {
      return { message: "The check-in could not be removed. Please try again." };
    }
    if (!data) {
      return { message: "There is no check-in to remove for this date." };
    }
  }

  revalidateChallengePaths();
  return {
    success:
      result.data.completed === "true"
        ? "Check-in recorded."
        : "Check-in removed.",
  };
}

const goalLinkSchema = z.object({
  challengeId: challengeIdSchema,
  goalId: z.union([z.literal(""), goalIdSchema]),
});

export async function setChallengeGoalLink(_previousState, formData) {
  const result = goalLinkSchema.safeParse(
    getValues(formData, ["challengeId", "goalId"]),
  );

  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getAuthenticatedActionContext();
  const { data: challenge, error: challengeError } = await supabase
    .from("challenges")
    .select("id")
    .eq("id", result.data.challengeId)
    .eq("user_id", userId)
    .eq("status", "active")
    .maybeSingle();

  if (challengeError) {
    return { message: "The challenge could not be loaded. Please try again." };
  }
  if (!challenge) {
    return { message: "Only active challenges can change their goal link." };
  }

  if (!result.data.goalId) {
    const { error } = await supabase
      .from("challenge_goal_links")
      .delete()
      .eq("user_id", userId)
      .eq("challenge_id", challenge.id);

    if (error) {
      return { message: "The goal link could not be removed. Please try again." };
    }

    revalidateChallengePaths();
    return { success: "Goal link removed." };
  }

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
    return { message: "Only active goals can be linked to a challenge." };
  }

  const { error } = await supabase.from("challenge_goal_links").upsert(
    {
      user_id: userId,
      challenge_id: challenge.id,
      goal_id: goal.id,
    },
    { onConflict: "challenge_id" },
  );

  if (error) {
    return { message: "The goal could not be linked to this challenge." };
  }

  revalidateChallengePaths();
  return { success: "Goal linked to the challenge." };
}

const deleteChallengeSchema = z.object({
  challengeId: challengeIdSchema,
});

export async function deleteChallenge(_previousState, formData) {
  const result = deleteChallengeSchema.safeParse(
    getValues(formData, ["challengeId"]),
  );

  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getAuthenticatedActionContext();
  const { data, error } = await supabase
    .from("challenges")
    .delete()
    .eq("id", result.data.challengeId)
    .eq("user_id", userId)
    .select("id")
    .maybeSingle();

  if (error) {
    return { message: "The challenge could not be deleted. Please try again." };
  }
  if (!data) {
    return { message: "This challenge is no longer available." };
  }

  revalidateChallengePaths();
  return { success: "Challenge and its check-in history deleted." };
}
