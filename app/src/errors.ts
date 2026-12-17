export type TriageErrorCode =
  | 'INVALID_ISSUE'
  | 'INVALID_TITLE'
  | 'INVALID_DESCRIPTION'
  | 'INVALID_LABELS'
  | 'INVALID_DATE'
  | 'FUTURE_DATE'
  | 'INVALID_OPTIONS';

/** Thrown when an issue or an option fails validation. */
export class TriageError extends Error {
  readonly code: TriageErrorCode;

  constructor(code: TriageErrorCode, message: string) {
    super(message);
    this.name = 'TriageError';
    this.code = code;
  }
}
