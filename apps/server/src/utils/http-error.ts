export class HttpError extends Error {
  readonly status: number;
  /** Messages for individual request fields, keyed by field name. */
  readonly errors: Record<string, string> | undefined;

  constructor(status: number, message: string, errors?: Record<string, string>) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.errors = errors;
  }
}

/** The database cannot be reached at the moment. */
export class DatabaseUnavailableError extends HttpError {
  constructor() {
    super(503, 'Vibely is temporarily unavailable. Please try again shortly.');
    this.name = 'DatabaseUnavailableError';
  }
}
