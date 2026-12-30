import { isIsoDate } from "./dates.mjs";

export const REVIEW_TYPES = ["weekly", "monthly", "quarterly", "annual"];

export const REVIEW_DEFINITIONS = {
  weekly: {
    label: "Weekly",
    groups: [
      {
        title: "Take stock",
        questions: [
          { key: "went_well", label: "What went well this week?" },
          { key: "accomplished", label: "What did I accomplish?" },
          { key: "not_completed", label: "What did I not complete, and why?" },
        ],
      },
      {
        title: "Notice the patterns",
        questions: [
          { key: "habits", label: "How did my habits support me?" },
          { key: "learning", label: "What did I learn?" },
        ],
      },
      {
        title: "Choose what changes",
        questions: [
          { key: "challenges", label: "What challenged me?" },
          { key: "changes", label: "What will I change next week?" },
          { key: "priorities", label: "What are my priorities for next week?" },
        ],
      },
    ],
  },
  monthly: {
    label: "Monthly",
    groups: [
      {
        title: "Progress and direction",
        questions: [
          { key: "progress", label: "What progress did I make this month?" },
          { key: "goals", label: "How did I move toward my goals?" },
          { key: "neglect", label: "What did I neglect?" },
        ],
      },
      {
        title: "Life beyond the task list",
        questions: [
          { key: "finance", label: "How did I care for my finances?" },
          { key: "learning", label: "What did I learn?" },
          { key: "physical", label: "How did I care for my physical health?" },
          { key: "spiritual", label: "How did I care for my spiritual life?" },
          { key: "relationships", label: "How did I show up in my relationships?" },
        ],
      },
      {
        title: "Look ahead",
        questions: [
          { key: "opportunities", label: "What opportunities do I see?" },
          { key: "improvements", label: "What would I like to improve next month?" },
        ],
      },
    ],
  },
  quarterly: {
    label: "Quarterly",
    groups: [
      {
        title: "The work and the progress",
        questions: [
          { key: "goals", label: "Which goals moved forward, and which did not?" },
          { key: "habits", label: "Which habits helped or held me back?" },
          { key: "learning", label: "What did I learn?" },
          { key: "financial", label: "What changed in my financial life?" },
          { key: "fitness", label: "How did my fitness and physical health change?" },
          { key: "career", label: "What changed in my career or work?" },
        ],
      },
      {
        title: "The wider picture",
        questions: [
          { key: "relationships", label: "How did I invest in my relationships?" },
          { key: "personal_growth", label: "Where did I grow personally?" },
          { key: "lessons", label: "What are the lessons I want to carry forward?" },
          {
            key: "next_priorities",
            label: "What are my priorities for next quarter?",
          },
        ],
      },
    ],
  },
  annual: {
    label: "Annual",
    groups: [
      {
        title: "The year that was",
        questions: [
          { key: "highlights", label: "What moments and accomplishments stand out?" },
          { key: "goals", label: "Which goals did I meet, change, or leave behind?" },
          { key: "challenges", label: "What was difficult, and how did I respond?" },
          { key: "growth", label: "How did I grow as a person?" },
        ],
      },
      {
        title: "How I lived",
        questions: [
          { key: "habits_health", label: "Which habits shaped my health and energy?" },
          { key: "learning", label: "What did I learn, and what changed my mind?" },
          { key: "financial", label: "What did I learn about my finances?" },
          { key: "career", label: "How did my work or career develop?" },
          { key: "relationships", label: "Which relationships did I strengthen or neglect?" },
        ],
      },
      {
        title: "A considered next year",
        questions: [
          { key: "lessons", label: "What lessons do I want to remember?" },
          { key: "next_priorities", label: "What deserves my attention next year?" },
        ],
      },
    ],
  },
};

export function normalizeReviewPeriod(type, value) {
  if (!REVIEW_TYPES.includes(type) || typeof value !== "string" || !isIsoDate(value)) {
    return null;
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();

  if (type === "weekly") {
    date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  } else if (type === "monthly") {
    date.setUTCDate(1);
  } else if (type === "quarterly") {
    date.setUTCMonth(Math.floor(month / 3) * 3, 1);
  } else {
    date.setUTCMonth(0, 1);
  }

  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

export function shiftReviewPeriod(type, periodStart, amount) {
  const normalized = normalizeReviewPeriod(type, periodStart);
  if (!normalized || !Number.isInteger(amount)) return null;

  const date = new Date(`${normalized}T00:00:00.000Z`);
  if (type === "weekly") {
    date.setUTCDate(date.getUTCDate() + amount * 7);
  } else if (type === "monthly") {
    date.setUTCMonth(date.getUTCMonth() + amount);
  } else if (type === "quarterly") {
    date.setUTCMonth(date.getUTCMonth() + amount * 3);
  } else {
    date.setUTCFullYear(date.getUTCFullYear() + amount);
  }

  return normalizeReviewPeriod(type, date.toISOString().slice(0, 10));
}

export function getReviewRange(type, periodStart) {
  const start = normalizeReviewPeriod(type, periodStart);
  if (!start) return null;

  const next = shiftReviewPeriod(type, start, 1);
  const end = new Date(`${next}T00:00:00.000Z`);
  end.setUTCDate(end.getUTCDate() - 1);
  return { start, end: end.toISOString().slice(0, 10) };
}

export function formatReviewPeriod(type, periodStart) {
  const range = getReviewRange(type, periodStart);
  if (!range) return "";
  const format = (value, options) =>
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "UTC",
      ...options,
    }).format(new Date(`${value}T12:00:00.000Z`));

  if (type === "weekly") {
    return `${format(range.start, { day: "numeric", month: "short" })} – ${format(
      range.end,
      { day: "numeric", month: "short", year: "numeric" },
    )}`;
  }
  if (type === "monthly") return format(range.start, { month: "long", year: "numeric" });
  if (type === "quarterly") {
    const month = Number(range.start.slice(5, 7));
    return `Q${Math.floor((month - 1) / 3) + 1} ${range.start.slice(0, 4)}`;
  }
  return range.start.slice(0, 4);
}
