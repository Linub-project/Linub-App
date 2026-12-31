export type Mode = 'free' | 'review';
export type StudyScope = { userId: string; mode: Mode };
export type Draft = StudyScope & {
  schemaVersion: 1;
  revision: number;
  createdAt: number;
  savedAt: number;
  expiresAt: number;
  currentQuestionId: number;
  orderedQuestionIds: number[];
  orderedOptionIds: Record<number, number[]>;
  selectedOptions: Record<number, number>;
  elapsedSeconds: number;
};

type SnapshotResult =
  | { status: 'ready'; draft: Draft }
  | { status: 'empty' | 'corrupt' | 'expired' | 'unsupported' | 'wrong-owner' };

export type KeyValue = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
};

const slots = [0, 1] as const;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isId(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

function idList(value: unknown): value is number[] {
  return Array.isArray(value) && value.length > 0 && value.every(isId) && new Set(value).size === value.length;
}

export function decodeDraft(raw: string | null, scope: StudyScope, now = Date.now()): SnapshotResult {
  if (raw === null) return { status: 'empty' };
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return { status: 'corrupt' };
  }
  if (!isObject(value)) return { status: 'corrupt' };
  if (value.schemaVersion !== 1) return { status: 'unsupported' };
  if (value.userId !== scope.userId || value.mode !== scope.mode) return { status: 'wrong-owner' };
  const { revision, createdAt, savedAt, expiresAt, currentQuestionId, orderedQuestionIds, orderedOptionIds, selectedOptions, elapsedSeconds } = value;
  if (
    Object.keys(value).length !== 12 ||
    !isId(revision) || !isId(createdAt) || !isId(savedAt) || !isId(expiresAt) ||
    createdAt > savedAt || savedAt >= expiresAt ||
    !idList(orderedQuestionIds) || !isObject(orderedOptionIds) || !isObject(selectedOptions) ||
    !isId(currentQuestionId) || !orderedQuestionIds.includes(currentQuestionId) ||
    typeof elapsedSeconds !== 'number' || !Number.isSafeInteger(elapsedSeconds) || elapsedSeconds < 0
  ) {
    return { status: 'corrupt' };
  }
  if (
    Object.keys(orderedOptionIds).length !== orderedQuestionIds.length ||
    orderedQuestionIds.some(id => !idList(orderedOptionIds[id])) ||
    Object.entries(selectedOptions).some(([key, option]) =>
      !orderedQuestionIds.some(id => String(id) === key && (orderedOptionIds[id] as number[]).includes(option as number))
    )
  ) {
    return { status: 'corrupt' };
  }
  if (now >= expiresAt) return { status: 'expired' };
  return {
    status: 'ready',
    draft: {
      schemaVersion: 1, ...scope, revision, createdAt, savedAt, expiresAt, currentQuestionId,
      orderedQuestionIds, orderedOptionIds: orderedOptionIds as Record<number, number[]>,
      selectedOptions: selectedOptions as Record<number, number>, elapsedSeconds,
    },
  };
}

export function draftSlot(scope: StudyScope, slot: number) {
  return '@linub/p0t/draft/' + encodeURIComponent(scope.userId) + '/' + scope.mode + '/' + slot;
}

export function createDraftStore(storage: KeyValue, now = Date.now) {
  let tail: Promise<unknown> = Promise.resolve();
  const generations = new Map<string, number>();
  const revisions = new Map<string, number>();
  const generation = (scope: StudyScope) => generations.get(draftSlot(scope, 0)) ?? 0;

  function enqueue<T>(job: () => Promise<T>): Promise<T> {
    const next = tail.then(job);
    tail = next.catch(() => undefined);
    return next;
  }

  return {
    restore(scope: StudyScope): Promise<SnapshotResult> {
      const captured = generation(scope);
      return enqueue(async () => {
        if (captured !== generation(scope)) return { status: 'empty' };
        const results = await Promise.all(slots.map(async slot => {
          const key = draftSlot(scope, slot);
          const result = decodeDraft(await storage.getItem(key), scope, now());
          if (result.status !== 'ready' && result.status !== 'empty') await storage.removeItem(key);
          return result;
        }));
        if (captured !== generation(scope)) return { status: 'empty' };
        const good = results.filter(result => result.status === 'ready')
          .sort((a, b) => b.draft.revision - a.draft.revision);
        if (good[0]) revisions.set(draftSlot(scope, 0), good[0].draft.revision);
        return good[0] ?? results.find(result => result.status !== 'empty') ?? { status: 'empty' };
      });
    },
    save(draft: Draft): Promise<boolean> {
      const captured = generation(draft);
      const serialized = JSON.stringify(draft);
      return enqueue(async () => {
        const key = draftSlot(draft, 0);
        if (captured !== generation(draft) || decodeDraft(serialized, { userId: draft.userId, mode: draft.mode }, now()).status !== 'ready') return false;
        if (draft.revision <= (revisions.get(key) ?? 0)) return false;
        await storage.setItem(draftSlot(draft, draft.revision % slots.length), serialized);
        revisions.set(key, draft.revision);
        return captured === generation(draft);
      });
    },
    clear(scope: StudyScope): Promise<void> {
      generations.set(draftSlot(scope, 0), generation(scope) + 1);
      return enqueue(async () => {
        const outcomes = await Promise.allSettled(slots.map(slot => storage.removeItem(draftSlot(scope, slot))));
        if (outcomes.some(outcome => outcome.status === 'rejected')) throw new Error('study-clear-failed');
        revisions.delete(draftSlot(scope, 0));
      });
    },
  };
}
