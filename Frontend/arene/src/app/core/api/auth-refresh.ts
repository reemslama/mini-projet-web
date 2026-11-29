import { InjectionToken } from '@angular/core';
import type { Observable } from 'rxjs';

export interface AuthRefreshCapability {
  refresh?(): Observable<unknown> | PromiseLike<unknown> | void;
  refreshToken?(): Observable<unknown> | PromiseLike<unknown> | void;
}

export const AUTH_REFRESH = new InjectionToken<AuthRefreshCapability>('AUTH_REFRESH');
