export function createSingleFlight<TArgs extends unknown[], TResult>(
  operation: (...args: TArgs) => Promise<TResult>,
): (...args: TArgs) => Promise<TResult> {
  let inFlight: Promise<TResult> | null = null;

  return (...args: TArgs) => {
    if (inFlight) {
      return inFlight;
    }

    inFlight = Promise.resolve()
      .then(() => operation(...args))
      .finally(() => {
        inFlight = null;
      });

    return inFlight;
  };
}
