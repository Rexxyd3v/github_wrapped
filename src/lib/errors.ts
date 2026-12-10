export class AppError extends Error {
  constructor(
    message: string,
    public status = 400,
    public code = 'REQUEST_FAILED',
    public retryAt?: string,
  ) {
    super(message);
  }
}
