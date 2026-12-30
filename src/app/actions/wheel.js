"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isIsoDate } from "@/lib/dates.mjs";
import { getAuthenticatedActionContext } from "@/lib/supabase/action-context";

const areaIdSchema = z.string().uuid("This area is no longer available.");
const versionSchema = z.string().max(40);
const areaTitleSchema = z
  .string()
  .trim()
  .min(1, "Enter an area name.")
  .max(80, "Use 80 characters or fewer.");
const dateSchema = z
  .string()
  .refine(isIsoDate, "Choose a valid assessment date.");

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

function isDuplicateArea(error) {
  return error?.code === "23505";
}

function revalidateWheel() {
  revalidatePath("/wheel");
}

const createAreaSchema = z.object({ title: areaTitleSchema });

export async function createLifeArea(_previousState, formData) {
  const result = createAreaSchema.safeParse(getValues(formData, ["title"]));
  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getAuthenticatedActionContext();
  const { error } = await supabase.from("life_areas").insert({
    user_id: userId,
    title: result.data.title,
  });

  if (error) {
    return {
      message: isDuplicateArea(error)
        ? "You already have an area with that name."
        : "The area could not be created. Please try again.",
    };
  }

  revalidateWheel();
  return { success: "Area added." };
}

const updateAreaSchema = z.object({
  areaId: areaIdSchema,
  title: areaTitleSchema,
  expectedUpdatedAt: versionSchema,
});

export async function updateLifeArea(_previousState, formData) {
  const result = updateAreaSchema.safeParse(
    getValues(formData, ["areaId", "title", "expectedUpdatedAt"]),
  );
  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getAuthenticatedActionContext();
  const { data, error } = await supabase
    .from("life_areas")
    .update({ title: result.data.title })
    .eq("id", result.data.areaId)
    .eq("user_id", userId)
    .eq("updated_at", result.data.expectedUpdatedAt)
    .select("id")
    .maybeSingle();

  if (error) {
    return {
      message: isDuplicateArea(error)
        ? "You already have an area with that name."
        : "The area could not be saved. Please try again.",
    };
  }
  if (!data) {
    revalidateWheel();
    return {
      conflict: true,
      message: "This area changed or was removed. Reload before saving.",
    };
  }

  revalidateWheel();
  return { success: "Area name saved." };
}

const deleteAreaSchema = z.object({ areaId: areaIdSchema });

export async function deleteLifeArea(_previousState, formData) {
  const result = deleteAreaSchema.safeParse(getValues(formData, ["areaId"]));
  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getAuthenticatedActionContext();
  const { data, error } = await supabase
    .from("life_areas")
    .delete()
    .eq("id", result.data.areaId)
    .eq("user_id", userId)
    .select("id")
    .maybeSingle();

  if (error) {
    return { message: "The area could not be deleted. Please try again." };
  }
  if (!data) {
    return { message: "This area is no longer available." };
  }

  revalidateWheel();
  return { success: "Area and its rating history deleted." };
}

const saveRatingSchema = z.object({
  areaId: areaIdSchema,
  assessmentDate: dateSchema,
  rating: z.coerce
    .number()
    .int("Choose a whole number from 1 to 10.")
    .min(1, "Choose a rating from 1 to 10.")
    .max(10, "Choose a rating from 1 to 10."),
  note: z.string().trim().max(1000, "Use 1,000 characters or fewer."),
  expectedUpdatedAt: versionSchema,
});

export async function saveLifeAreaRating(_previousState, formData) {
  const result = saveRatingSchema.safeParse(
    getValues(formData, [
      "areaId",
      "assessmentDate",
      "rating",
      "note",
      "expectedUpdatedAt",
    ]),
  );
  if (!result.success) {
    return validationState(result.error);
  }

  const { supabase, userId } = await getAuthenticatedActionContext();
  const values = {
    user_id: userId,
    life_area_id: result.data.areaId,
    assessment_date: result.data.assessmentDate,
    rating: result.data.rating,
    note: result.data.note,
  };

  if (result.data.expectedUpdatedAt) {
    const { data, error } = await supabase
      .from("life_area_ratings")
      .update({ rating: values.rating, note: values.note })
      .eq("user_id", userId)
      .eq("life_area_id", values.life_area_id)
      .eq("assessment_date", values.assessment_date)
      .eq("updated_at", result.data.expectedUpdatedAt)
      .select("id")
      .maybeSingle();

    if (error) {
      return { message: "The rating could not be saved. Please try again." };
    }
    if (!data) {
      revalidateWheel();
      return {
        conflict: true,
        message: "This rating changed. Reload the latest version before saving.",
      };
    }
  } else {
    const { error } = await supabase.from("life_area_ratings").insert(values);
    if (error) {
      return {
        message:
          error.code === "23505"
            ? "A rating for this area and date was just added. Reload before editing."
            : "The rating could not be saved. Please try again.",
      };
    }
  }

  revalidateWheel();
  return { success: "Rating saved." };
}
