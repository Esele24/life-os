import Link from "next/link";
import { redirect } from "next/navigation";
import LifeAdminItem from "@/components/life-admin/LifeAdminItem";
import NewLifeAdminItemForm from "@/components/life-admin/NewLifeAdminItemForm";
import LocalTodayRedirect from "@/components/daily/LocalTodayRedirect";
import {
  getLifeAdminMonthGrid,
  lifeAdminTypes,
  shiftLifeAdminMonth,
} from "@/lib/life-admin.mjs";
import { isIsoDate, shiftIsoDate } from "@/lib/dates.mjs";
import { isMissingAuthSession } from "@/lib/supabase/auth-errors.mjs";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import styles from "./life-admin.module.css";

export const metadata = { title: "Life Admin Room" };

function formatDate(value, options = {}) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
    ...options,
  }).format(new Date(`${value}T12:00:00.000Z`));
}

function getTypeLabel(value) {
  return lifeAdminTypes.find((type) => type.value === value)?.label ?? value;
}

function ItemList({ items, emptyText }) {
  return items.length > 0 ? (
    <ul className={styles.itemList}>
      {items.map((item) => (
        <LifeAdminItem key={item.id} item={item} />
      ))}
    </ul>
  ) : (
    <p className={styles.emptyState}>{emptyText}</p>
  );
}

export default async function LifeAdminPage({ searchParams }) {
  const params = await searchParams;
  const date = params.date;

  if (date === undefined) {
    return <LocalTodayRedirect path="/life-admin" label="life admin" />;
  }
  if (typeof date !== "string" || !isIsoDate(date)) {
    return (
      <section className={styles.invalidDate}>
        <p className={styles.eyebrow}>Life Admin Room</p>
        <h1>Choose a valid date.</h1>
        <p>The date in this link is not a real calendar day.</p>
        <Link href="/life-admin">Open today’s list</Link>
      </section>
    );
  }

  const view = params.view === "calendar" ? "calendar" : "list";
  const itemType =
    typeof params.type === "string" &&
    lifeAdminTypes.some((type) => type.value === params.type)
      ? params.type
      : "all";
  const typeQuery = itemType === "all" ? "" : `&type=${itemType}`;
  const supabase = await createSupabaseServerClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();

  if (userError && !isMissingAuthSession(userError)) {
    throw new Error("Your session could not be verified. Please sign in again.");
  }
  if (!userData.user) redirect("/login");

  const itemsResult = await supabase
    .from("life_admin_items")
    .select(
      "id, title, notes, item_type, due_date, due_time, priority, recurrence, completed_at, last_completed_at, recurrence_anchor_day, updated_at",
    )
    .eq("user_id", userData.user.id)
    .order("due_date", { ascending: true })
    .order("due_time", { ascending: true, nullsFirst: false })
    .limit(1000);

  if (itemsResult.error) {
    throw new Error("Your life admin items could not be loaded. Please try again.");
  }

  const items =
    itemType === "all"
      ? itemsResult.data ?? []
      : (itemsResult.data ?? []).filter((item) => item.item_type === itemType);
  const activeItems = items.filter((item) => !item.completed_at);
  const overdueItems = activeItems.filter((item) => item.due_date < date);
  const nextThirtyDays = shiftIsoDate(date, 30);
  const upcomingItems = activeItems.filter(
    (item) => item.due_date >= date && item.due_date <= nextThirtyDays,
  );
  const selectedCompletedItems = items.filter(
    (item) => item.completed_at && item.due_date === date,
  );
  const monthGrid = getLifeAdminMonthGrid(date);
  const monthDays = monthGrid.filter((day) => day.isCurrentMonth);
  const monthStart = monthDays[0].date;
  const monthEnd = monthDays.at(-1).date;
  const calendarItems = items.filter(
    (item) => item.due_date >= monthStart && item.due_date <= monthEnd,
  );
  const previousMonth = shiftLifeAdminMonth(date, -1);
  const nextMonth = shiftLifeAdminMonth(date, 1);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Make room for what needs doing</p>
          <h1>Life Admin Room</h1>
          <p>
            Keep everyday responsibilities, appointments, and important dates
            together.
          </p>
        </div>
        <form className={styles.dateForm} action="/life-admin" method="get">
          <input type="hidden" name="view" value={view} />
          {itemType !== "all" ? (
            <input type="hidden" name="type" value={itemType} />
          ) : null}
          <label htmlFor="life-admin-date">Choose a date</label>
          <div className={styles.dateInputGroup}>
            <input
              id="life-admin-date"
              name="date"
              type="date"
              defaultValue={date}
            />
            <button type="submit">Open</button>
          </div>
        </form>
      </header>

      <NewLifeAdminItemForm selectedDate={date} />

      <section className={styles.overview} aria-label="Life admin summary">
        <div>
          <strong>{activeItems.length}</strong>
          <span>open items</span>
        </div>
        <div>
          <strong>{overdueItems.length}</strong>
          <span>overdue</span>
        </div>
        <div>
          <strong>{upcomingItems.length}</strong>
          <span>due in 30 days</span>
        </div>
        <div>
          <strong>{selectedCompletedItems.length}</strong>
          <span>completed on {formatDate(date, { day: "numeric", month: "short" })}</span>
        </div>
      </section>

      <div className={styles.toolbar}>
        <nav className={styles.viewTabs} aria-label="Choose a view">
          <Link
            className={view === "list" ? styles.selectedTab : ""}
            href={`/life-admin?date=${date}&view=list${typeQuery}`}
            aria-current={view === "list" ? "page" : undefined}
          >
            List
          </Link>
          <Link
            className={view === "calendar" ? styles.selectedTab : ""}
            href={`/life-admin?date=${date}&view=calendar${typeQuery}`}
            aria-current={view === "calendar" ? "page" : undefined}
          >
            Calendar
          </Link>
        </nav>
        <form className={styles.filterForm} action="/life-admin" method="get">
          <input type="hidden" name="date" value={date} />
          <input type="hidden" name="view" value={view} />
          <label htmlFor="life-admin-filter">Category</label>
          <select
            id="life-admin-filter"
            name="type"
            defaultValue={itemType}
          >
            <option value="all">All types</option>
            {lifeAdminTypes.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <button type="submit">Filter</button>
        </form>
      </div>

      {view === "calendar" ? (
        <section className={styles.calendarPanel} aria-labelledby="calendar-title">
          <div className={styles.calendarHeading}>
            <Link
              href={`/life-admin?date=${previousMonth}&view=calendar${typeQuery}`}
              aria-label="Previous month"
            >
              Previous
            </Link>
            <h2 id="calendar-title">
              {formatDate(date, { month: "long", year: "numeric" })}
            </h2>
            <Link
              href={`/life-admin?date=${nextMonth}&view=calendar${typeQuery}`}
              aria-label="Next month"
            >
              Next
            </Link>
          </div>
          <div className={styles.calendar}>
            {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map(
              (weekday) => (
                <span className={styles.weekday} key={weekday}>
                  {weekday.slice(0, 3)}
                </span>
              ),
            )}
            {monthGrid.map((day) => {
              const dayItems = calendarItems.filter(
                (item) => item.due_date === day.date,
              );
              const href = `/life-admin?date=${day.date}&view=calendar${typeQuery}`;

              return (
                <Link
                  className={`${styles.calendarDay} ${
                    !day.isCurrentMonth ? styles.outsideMonth : ""
                  } ${day.date === date ? styles.selectedDay : ""}`}
                  href={href}
                  aria-label={`${formatDate(day.date)}, ${dayItems.length} items`}
                  key={day.date}
                >
                  <span className={styles.dayNumber}>{Number(day.date.slice(-2))}</span>
                  {dayItems.slice(0, 2).map((item) => (
                    <span className={styles.calendarItem} key={item.id}>
                      {item.title}
                    </span>
                  ))}
                  {dayItems.length > 2 ? (
                    <span className={styles.moreItems}>
                      +{dayItems.length - 2} more
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </div>
          <div className={styles.selectedDayItems}>
            <h3>For {formatDate(date)}</h3>
            <ItemList
              items={calendarItems.filter((item) => item.due_date === date)}
              emptyText="Nothing is scheduled for this date."
            />
          </div>
        </section>
      ) : (
        <div className={styles.listGrid}>
          <section className={styles.listPanel} aria-labelledby="overdue-title">
            <div className={styles.panelHeading}>
              <div>
                <p className={styles.sectionLabel}>Needs a new date or action</p>
                <h2 id="overdue-title">Overdue</h2>
              </div>
              <span>{overdueItems.length}</span>
            </div>
            <ItemList
              items={overdueItems}
              emptyText="Nothing overdue. Keep going at your own pace."
            />
          </section>
          <section className={styles.listPanel} aria-labelledby="upcoming-title">
            <div className={styles.panelHeading}>
              <div>
                <p className={styles.sectionLabel}>Coming up</p>
                <h2 id="upcoming-title">Next 30 days</h2>
              </div>
              <span>{upcomingItems.length}</span>
            </div>
            <ItemList
              items={upcomingItems}
              emptyText="Nothing due in the next 30 days."
            />
          </section>
        </div>
      )}

      {selectedCompletedItems.length > 0 ? (
        <section className={styles.listPanel} aria-labelledby="completed-title">
          <div className={styles.panelHeading}>
            <div>
              <p className={styles.sectionLabel}>{formatDate(date)}</p>
              <h2 id="completed-title">Completed</h2>
            </div>
          </div>
          <ItemList items={selectedCompletedItems} emptyText="" />
        </section>
      ) : null}

      {items.length === 0 ? (
        <p className={styles.emptyState}>
          {itemType === "all"
            ? "Your life admin list is empty. Add an item above when something needs your attention."
            : `No ${getTypeLabel(itemType).toLowerCase()} items found.`}
        </p>
      ) : null}
    </div>
  );
}
