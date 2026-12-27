import { mongo } from 'mongoose';
import { DatabaseUnavailableError } from '../utils/http-error.ts';

const DUPLICATE_KEY = 11000;

/** A unique field already has the given value in another document. */
export class DuplicateError extends Error {
  readonly field: string;

  constructor(field: string) {
    super(`Duplicate value for ${field}`);
    this.name = 'DuplicateError';
    this.field = field;
  }
}

/** Runs a query and translates MongoDB's errors into ones the rest of the API understands. */
export async function runQuery<T>(query: () => PromiseLike<T>): Promise<T> {
  try {
    return await query();
  } catch (error) {
    if (error instanceof mongo.MongoServerError && error.code === DUPLICATE_KEY) {
      throw new DuplicateError(Object.keys(error.keyPattern ?? {})[0] ?? 'unknown');
    }
    if (
      error instanceof mongo.MongoNetworkError ||
      error instanceof mongo.MongoServerSelectionError ||
      error instanceof mongo.MongoNotConnectedError ||
      error instanceof mongo.MongoTopologyClosedError
    ) {
      console.error('MongoDB cannot be reached:', error.message);
      throw new DatabaseUnavailableError();
    }
    throw error;
  }
}
