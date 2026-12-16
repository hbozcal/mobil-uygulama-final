/**
 * Promise’i süre aşımında reject eder — GPS/ağ asılı kalmasın.
 * Süre dolduktan sonra gelen reject yutulur (RN kırmızı ekran / çökme olmasın).
 */
export function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  message = 'timeout',
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let settled = false;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      settled = true;
      reject(new Error(message));
    }, ms);
  });
  const guarded = promise.then(
    (value) => {
      if (settled) return undefined as T;
      return value;
    },
    (err: unknown) => {
      if (settled) return undefined as T;
      throw err;
    },
  );
  return Promise.race([guarded, timeout]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}
