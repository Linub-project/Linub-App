const tabDestinations = ['/', '/exam', '/community', '/account'] as const;
type TabDestination = (typeof tabDestinations)[number];
export type AuthDestination = TabDestination | '/account/profile';

export function readAuthDestination(value: string | string[] | undefined): AuthDestination {
  if (value === '/account/profile') return value;
  return tabDestinations.find(path => path === value) ?? '/';
}

export function canFinishLogin(attemptGeneration: number | undefined, currentGeneration: number, allowed: boolean) {
  return allowed && attemptGeneration === currentGeneration;
}
