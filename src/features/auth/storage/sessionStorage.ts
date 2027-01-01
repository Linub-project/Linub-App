import { readInstallationMarker, type InstallationMarker } from './installation.ts';
import { decodeStoredSession, isLocalId, type SessionScope, type StoredSessionRecord } from './sessionRecord.ts';

type KeyValueStore = {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
};

type StorageOptions = {
  secure: KeyValueStore;
  local: Pick<KeyValueStore, 'get' | 'set'>;
  namespace: 'service' | 'fixture';
  scope: SessionScope;
  newId(): string;
  now?: () => number;
};

export function createSessionStorage({ secure, local, namespace, scope: environment, newId, now = Date.now }: StorageOptions) {
  const scope = Object.freeze({ ...environment });
  const prefix = 'linub.auth.' + namespace;
  const recordKey = prefix + '.record';
  const markerKey = prefix + '.installation';
  let tail: Promise<void> = Promise.resolve();
  let blockedInProcess = false;

  function enqueue<T>(work: () => Promise<T>): Promise<T> {
    const result = tail.then(work);
    tail = result.then(() => {}, () => {});
    return result;
  }

  async function readMarker() {
    return readInstallationMarker(await local.get(markerKey));
  }

  function newMarker(blocked: boolean): InstallationMarker {
    const id = newId();
    if (!isLocalId(id)) throw new Error('Invalid local installation identifier.');
    return { version: 1, id, blocked };
  }

  async function saveMarker(marker: InstallationMarker) {
    const raw = JSON.stringify(marker);
    await local.set(markerKey, raw);
    if (await local.get(markerKey) !== raw) throw new Error('Installation marker write could not be confirmed.');
  }

  async function deleteRecord() {
    await secure.remove(recordKey);
    if (await secure.get(recordKey) !== null) throw new Error('Secure session removal could not be confirmed.');
  }

  return {
    scope,
    open: () => enqueue(async () => {
      if (blockedInProcess) return { status: 'invalidated' } as const;
      try {
        let marker = await readMarker();
        if (!marker || marker.blocked) {
          // Keychain can outlive the install marker. Never read it as a session in this branch.
          await deleteRecord();
          marker = marker ? { ...marker, blocked: false } : newMarker(false);
          await saveMarker(marker);
          return { status: 'missing', installationId: marker.id } as const;
        }
        const result = decodeStoredSession(await secure.get(recordKey), marker.id, scope, now());
        return { ...result, installationId: marker.id };
      } catch {
        return { status: 'unavailable' } as const;
      }
    }),
    write: (record: StoredSessionRecord, isCurrent: () => boolean) => enqueue(async () => {
      if (!isCurrent()) return 'superseded';
      try {
        const marker = await readMarker();
        if (!isCurrent()) return 'superseded';
        if (blockedInProcess || !marker || marker.blocked || marker.id !== record.installationId ||
          record.environment !== scope.environment || record.origin !== scope.origin) return 'unavailable';
        const raw = JSON.stringify(record);
        await secure.set(recordKey, raw);
        if (!isCurrent()) return 'superseded';
        const stored = await secure.get(recordKey);
        if (!isCurrent()) return 'superseded';
        return stored === raw ? 'saved' : 'unavailable';
      } catch {
        return isCurrent() ? 'unavailable' : 'superseded';
      }
    }),
    invalidate: () => enqueue(async () => {
      blockedInProcess = true;
      let marker: InstallationMarker | undefined;
      let durableBlock = false;
      try {
        marker = await readMarker() ?? newMarker(true);
        durableBlock = marker.blocked;
        await saveMarker({ ...marker, blocked: true });
        durableBlock = true;
      } catch {
        // Even if the marker write fails, try to physically remove the credential.
      }

      try {
        await deleteRecord();
      } catch {
        return durableBlock ? 'blocked' : 'unconfirmed';
      }

      if (marker) {
        try { await saveMarker({ ...marker, blocked: false }); } catch {
          // A remaining blocked marker is safe; open() must clear it before the next login.
        }
      }

      blockedInProcess = false;
      return 'cleared';
    }),
  };
}

export type SessionStorage = ReturnType<typeof createSessionStorage>;
