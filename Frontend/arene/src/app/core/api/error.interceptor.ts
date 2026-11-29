import { HttpErrorResponse, type HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, defer, finalize, from, of, switchMap, throwError } from 'rxjs';

import { AuthService } from '@/core/auth/auth.service';

import type { ApiError, ApiErrorPayload } from './api.models';
import { AUTH_REFRESH, type AuthRefreshCapability } from './auth-refresh';

const AUTH_RETRY_HEADER = 'X-Auth-Retry';
let refreshInProgress = false;

function readRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function readString(payload: Record<string, unknown> | null, key: keyof ApiErrorPayload): string | undefined {
  const value = payload?.[key];
  return typeof value === 'string' ? value : undefined;
}

export function normalizeApiError(error: HttpErrorResponse): ApiError {
  const payload = readRecord(error.error);
  const path = readString(payload, 'path') ?? error.url ?? undefined;
  const message = readString(payload, 'message') ?? error.message;
  const errorCode = readString(payload, 'error');
  const timestamp = readString(payload, 'timestamp');

  return {
    status: error.status,
    message,
    ...(errorCode !== undefined ? { error: errorCode } : {}),
    ...(path !== undefined ? { path } : {}),
    ...(timestamp !== undefined ? { timestamp } : {}),
  };
}

export const apiErrorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const authService = inject(AuthService, { optional: true });
  const authCapability = inject(AUTH_REFRESH, { optional: true });

  const token = authService?.getToken();
  const authorizedRequest = token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(authorizedRequest).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse)) {
        return throwError(() => error);
      }

      const refresh = authService
        ? () => authService.refresh()
        : authCapability
          ? (authCapability.refresh ?? authCapability.refreshToken)?.bind(authCapability)
          : undefined;

      if (error.status === 401 && refresh && !refreshInProgress && !req.headers.has(AUTH_RETRY_HEADER)) {
        refreshInProgress = true;
        return defer(() => {
          const result = refresh();
          return result === undefined ? of(undefined) : from(result);
        }).pipe(
          switchMap((refreshed) => {
            if (refreshed === false) {
              return throwError(() => normalizeApiError(error));
            }
            const refreshedToken = authService?.getToken();
            return next(
              refreshedToken
                ? authorizedRequest.clone({
                    setHeaders: {
                      Authorization: `Bearer ${refreshedToken}`,
                      [AUTH_RETRY_HEADER]: '1',
                    },
                  })
                : authorizedRequest.clone({ setHeaders: { [AUTH_RETRY_HEADER]: '1' } }),
            );
          }),
          catchError(() => throwError(() => normalizeApiError(error))),
          finalize(() => {
            refreshInProgress = false;
          }),
        );
      }

      if (error.status === 403 && !router.url.startsWith('/forbidden')) {
        void router.navigate(['/forbidden']);
      }

      return throwError(() => normalizeApiError(error));
    }),
  );
};
