"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { REVIEW_DEFINITIONS, REVIEW_TYPES, normalizeReviewPeriod } from "@/lib/reviews.mjs";
import { getAuthenticatedActionContext } from "@/lib/supabase/action-context";

const reviewTypeSchema = z.enum(REVIEW_TYPES);
const answerSchema = z
  .string()
  .trim()
  .max(2000, "Use 2,000 characters or fewer.");
const reviewFields = Object.fromEntries(
  REVIEW_TYPES.flatMap((type) =>
    REVIEW_DEFINITIONS[type].groups.flatMap((group) =>
      group.questions.map(({ key }) => [`answer_${key}`, answerSchema]),
    ),
  ),
);
const saveReviewSchema = z.object({
  reviewType: reviewTypeSchema,
  periodStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  ...reviewFields,
});

export async function saveReview(_previousState, formData) {
  const raw = Object.fromEntries(
    ["reviewType", "periodStart", ...Object.keys(reviewFields)].map((name) => [
      name,
      String(formData.get(name) ?? ""),
    ]),
  );
  const result = saveReviewSchema.safeParse(raw);
  if (!result.success) {
    return {
      fieldErrors: result.error.flatten().fieldErrors,
      message: "Check the highlighted answers and try again.",
    };
  }

  const periodStart = normalizeReviewPeriod(
    result.data.reviewType,
    result.data.periodStart,
  );
  if (!periodStart || periodStart !== result.data.periodStart) {
    return { message: "Choose a valid review period." };
  }

  const { supabase, userId } = await getAuthenticatedActionContext();
  const answers = Object.fromEntries(
    REVIEW_DEFINITIONS[result.data.reviewType].groups.flatMap((group) =>
      group.questions.map(({ key }) => [key, result.data[`answer_${key}`]]),
    ),
  );
  const { error } = await supabase.from("reviews").upsert(
    {
      user_id: userId,
      review_type: result.data.reviewType,
      period_start: periodStart,
      answers,
    },
    { onConflict: "user_id,review_type,period_start" },
  );

  if (error) {
    return { message: "Your review could not be saved. Please try again." };
  }

  revalidatePath("/reviews");
  return { success: "Review saved." };
}
