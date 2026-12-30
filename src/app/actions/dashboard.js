"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  dashboardWidgetIds,
  normalizeDashboardLayout,
} from "@/lib/dashboard-widgets.mjs";
import { getAuthenticatedActionContext } from "@/lib/supabase/action-context";

const widgetIdSchema = z.enum(dashboardWidgetIds);
const dashboardLayoutSchema = z
  .object({
    order: z.array(widgetIdSchema),
    visible: z.array(widgetIdSchema).min(1, "Keep at least one widget visible."),
  })
  .superRefine((layout, context) => {
    if (
      layout.order.length !== dashboardWidgetIds.length ||
      new Set(layout.order).size !== dashboardWidgetIds.length ||
      dashboardWidgetIds.some((id) => !layout.order.includes(id))
    ) {
      context.addIssue({
        code: "custom",
        path: ["order"],
        message: "Choose an order for every dashboard widget.",
      });
    }

    if (new Set(layout.visible).size !== layout.visible.length) {
      context.addIssue({
        code: "custom",
        path: ["visible"],
        message: "A dashboard widget can only be selected once.",
      });
    }
  });

export async function saveDashboardLayout(_previousState, formData) {
  let submittedLayout;
  try {
    submittedLayout = JSON.parse(String(formData.get("layout") ?? ""));
  } catch {
    return { message: "Your dashboard layout could not be read. Try again." };
  }

  const result = dashboardLayoutSchema.safeParse(submittedLayout);
  if (!result.success) {
    return {
      message: result.error.issues[0]?.message ?? "Choose a valid dashboard layout.",
    };
  }

  const layout = normalizeDashboardLayout(result.data);
  const { supabase, userId } = await getAuthenticatedActionContext();
  const { data, error } = await supabase
    .from("profiles")
    .update({ dashboard_layout: layout })
    .eq("id", userId)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    return {
      message: "Your dashboard preferences could not be saved. Please try again.",
    };
  }

  revalidatePath("/dashboard");
  return { success: "Dashboard layout saved." };
}
