import { AppError, toAppError } from './errors';
import { captureException } from './sentry';

type ReportContext = {
  where: string;
  silent?: boolean;
  extra?: Record<string, unknown>;
};

/**
 * Sessizce yutulan hatalar buraya gelir.
 * console + (DSN varsa) Sentry.captureException.
 * AppErrorBoundary da buraya düşer.
 */
export function reportSilent(err: unknown, context: ReportContext): AppError {
  const appErr = toAppError(err);
  const payload = {
    code: appErr.code,
    status: appErr.status,
    where: context.where,
    silent: context.silent !== false,
    extra: context.extra,
    message: appErr.message,
  };

  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    console.warn('[reportSilent]', payload, appErr.cause ?? '');
  } else {
    console.warn('[reportSilent]', context.where, appErr.code);
  }

  captureException(appErr.cause ?? appErr, {
    tags: { where: context.where, code: String(appErr.code) },
    extra: context.extra,
  });
  return appErr;
}

export function reportAndThrow(err: unknown, context: ReportContext): never {
  throw reportSilent(err, { ...context, silent: false });
}
