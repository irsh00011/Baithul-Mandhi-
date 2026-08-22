import { describe, expect, it } from "vitest";
import { displayedWaitSeconds, localDateKey, recordsForDate, removeRecordById, removeRecordsById, restoreRecords } from "./records";

const currentDate = new Date(2026, 7, 16, 12, 0, 0).getTime();
const previousDate = new Date(2026, 7, 15, 12, 0, 0).getTime();

const records = [
  { id: "today-1", createdAt: currentDate, servedAt: currentDate },
  { id: "yesterday-1", createdAt: previousDate, servedAt: previousDate },
];

describe("served history management", () => {
  it("filters Clear today candidates by the local calendar date", () => {
    expect(recordsForDate(records, localDateKey(currentDate)).map((entry) => entry.id)).toEqual(["today-1"]);
  });

  it("deletes one history record without affecting other records", () => {
    expect(removeRecordById(records, "yesterday-1").map((entry) => entry.id)).toEqual(["today-1"]);
  });

  it("removes current-date records and restores them without duplicates", () => {
    const remaining = removeRecordsById(records, new Set(["today-1"]));
    expect(remaining.map((entry) => entry.id)).toEqual(["yesterday-1"]);
    expect(restoreRecords(remaining, [records[0], records[0]]).map((entry) => entry.id)).toEqual(["today-1", "yesterday-1"]);
  });

  it("shows 00:00 only when the longest-wait display is reset", () => {
    const actualWaitSeconds = 153;
    expect(displayedWaitSeconds(actualWaitSeconds, false)).toBe(153);
    expect(displayedWaitSeconds(actualWaitSeconds, true)).toBe(0);
    expect(actualWaitSeconds).toBe(153);
  });
});
