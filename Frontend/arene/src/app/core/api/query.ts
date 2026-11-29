import { HttpParams } from '@angular/common/http';

import type { QueryValue } from './api.models';

export function toHttpParams(values: Record<string, QueryValue>): HttpParams {
  let params = new HttpParams();

  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined && value !== null) {
      params = params.set(key, value);
    }
  }

  return params;
}
