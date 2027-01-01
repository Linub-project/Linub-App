export function aboutReturnPath(value: string | string[] | undefined): '/' | '/account' {
  return value === 'account' ? '/account' : '/';
}
