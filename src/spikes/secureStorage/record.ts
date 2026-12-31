export type RefreshRecord = {
  version: 1;
  owner: 'fixture-a' | 'fixture-b';
  refreshCredential: string;
  refreshPending: boolean;
};

export function readRecord(raw: string | null):
  | { status: 'ready'; record: RefreshRecord }
  | { status: 'missing' | 'invalid' } {
  if (raw === null) return { status: 'missing' };
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object' || !('version' in value) || value.version !== 1 ||
      !('owner' in value) || (value.owner !== 'fixture-a' && value.owner !== 'fixture-b') ||
      !('refreshCredential' in value) || typeof value.refreshCredential !== 'string' ||
      !value.refreshCredential.startsWith('p0t-synthetic-') ||
      !('refreshPending' in value) || typeof value.refreshPending !== 'boolean' ||
      Object.keys(value).length !== 4) return { status: 'invalid' };
    return { status: 'ready', record: { version: 1, owner: value.owner, refreshCredential: value.refreshCredential, refreshPending: value.refreshPending } };
  } catch {
    return { status: 'invalid' };
  }
}
