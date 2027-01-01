import { isLocalId } from './sessionRecord.ts';

export type InstallationMarker = { version: 1; id: string; blocked: boolean };

export function readInstallationMarker(raw: string | null): InstallationMarker | undefined {
  if (raw === null) return undefined;
  try {
    const value: unknown = JSON.parse(raw);
    if (value && typeof value === 'object' && 'version' in value && value.version === 1 &&
      'id' in value && isLocalId(value.id) && 'blocked' in value && typeof value.blocked === 'boolean') {
      return { version: 1, id: value.id, blocked: value.blocked };
    }
  } catch {
    // A damaged marker is handled as an unrecognized installation.
  }
  return undefined;
}
