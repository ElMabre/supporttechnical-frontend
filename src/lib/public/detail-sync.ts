export type DetailSyncResult<T> =
  | { status: "loading"; item: null }
  | { status: "not-found"; item: null }
  | { status: "ready"; item: T };

export function resolveDetailSyncState<T>(input: {
  initialItem: T | null;
  syncedItem: T | null;
  hasSynced: boolean;
}): DetailSyncResult<T> {
  if (input.hasSynced) {
    if (input.syncedItem === null) {
      return { status: "not-found", item: null };
    }
    return { status: "ready", item: input.syncedItem };
  }

  if (input.initialItem !== null) {
    return { status: "ready", item: input.initialItem };
  }

  return { status: "loading", item: null };
}
