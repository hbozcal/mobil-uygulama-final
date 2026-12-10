import { AppError, toAppError } from './errors';

type ReportContext = {
  where: string;
  silent?: boolean;
  extra?: Record<string, unknown>;
};

/**
 * Sessizce yutulan hatalar buraya gelir.
 * Faz 2: console + (ileride) Sentry breadcrumb/capture.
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

  // TODO Faz 2/9: Sentry.captureException(appErr, { tags: { where: context.where }, extra })
  return appErr;
}

export function reportAndThrow(err: unknown, context: ReportContext): never {
  throw reportSilent(err, { ...context, silent: false });
}
