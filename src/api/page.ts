import { ApiError } from './errors.ts';

export type SpringPage<T> = {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  numberOfElements: number;
};

function count(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

export function readSpringPage<T>(value: unknown, readItem: (item: unknown) => T): SpringPage<T> {
  if (!value || typeof value !== 'object') throw new ApiError('format');
  const { content, totalElements, totalPages, number, size, numberOfElements } = value as Record<string, unknown>;
  if (!Array.isArray(content) || !count(totalElements) || !count(totalPages) ||
    !count(number) || !count(size) || !count(numberOfElements) || numberOfElements !== content.length) {
    throw new ApiError('format');
  }

  return { content: content.map(readItem), totalElements, totalPages, number, size, numberOfElements };
}
