export type RecordLike = {
  id: string;
  createdAt: number;
  servedAt?: number;
};

export const localDateKey = (stamp: number) => {
  const date = new Date(stamp);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

export const recordsForDate = <T extends RecordLike>(records: T[], dateKey: string) =>
  records.filter((entry) => localDateKey(entry.servedAt ?? entry.createdAt) === dateKey);

export const removeRecordsById = <T extends RecordLike>(records: T[], ids: Set<string>) =>
  records.filter((entry) => !ids.has(entry.id));

export const removeRecordById = <T extends RecordLike>(records: T[], id: string) =>
  records.filter((entry) => entry.id !== id);

export const displayedWaitSeconds = (actualSeconds: number, reset: boolean) => reset ? 0 : actualSeconds;

export const restoreRecords = <T extends RecordLike>(records: T[], restored: T[]) => {
  const existingIds = new Set(records.map((entry) => entry.id));
  const restoredIds = new Set<string>();
  const uniqueRestored = restored.filter((entry) => {
    if (existingIds.has(entry.id) || restoredIds.has(entry.id)) return false;
    restoredIds.add(entry.id);
    return true;
  });
  return [...uniqueRestored, ...records];
};
