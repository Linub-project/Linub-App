export type FixtureAccount = 'fixture-a' | 'fixture-b';
export const mockOrigin = 'http://127.0.0.1:8765';
export const publicImageUrl = mockOrigin + '/images/spike.png';

export function fixtureHeaders(account: FixtureAccount): Record<string, string> {
  return { Authorization: 'Bearer p0t-mock-' + account };
}
