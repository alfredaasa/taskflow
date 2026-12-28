import { describe, expect, it } from "vitest";
import { formatDueDate, isOverdue, pluralize, timeAgo } from "./format";

describe("timeAgo", () => {
  const now = new Date("2026-06-15T12:00:00Z").getTime();

  it("handles recent times", () => {
    expect(timeAgo("2026-06-15T11:59:30Z", now)).toBe("just now");
    expect(timeAgo("2026-06-15T11:55:00Z", now)).toBe("5 minutes ago");
  });

  it("handles older times", () => {
    expect(timeAgo("2026-06-14T12:00:00Z", now)).toBe("yesterday");
    expect(timeAgo("2026-05-01T12:00:00Z", now)).toBe("last month");
  });
});

describe("pluralize", () => {
  it("adds an s when needed", () => {
    expect(pluralize(1, "card")).toBe("1 card");
    expect(pluralize(0, "card")).toBe("0 cards");
    expect(pluralize(4, "card")).toBe("4 cards");
  });
});

describe("due dates", () => {
  it("formats a date", () => {
    expect(formatDueDate("2027-01-15")).toBe("Jan 15");
  });

  it("detects overdue dates", () => {
    const today = new Date(2026, 5, 15, 9, 0);
    expect(isOverdue("2026-06-14", today)).toBe(true);
    expect(isOverdue("2026-06-15", today)).toBe(false);
    expect(isOverdue("2026-06-16", today)).toBe(false);
  });
});
