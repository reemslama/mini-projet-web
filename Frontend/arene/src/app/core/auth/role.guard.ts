import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import type { AppRole } from '@/core/models/arena.models';

import { AuthService } from './auth.service';

/** Allows admins and holders of any requested role; keeps returnUrl on both redirects. */
export const roleGuard = (roles: AppRole[]): CanActivateFn => {
  return (_route, state) => {
    const auth = inject(AuthService);
    const router = inject(Router);

    if (!auth.isAuthenticated()) {
      return router.createUrlTree(['/'], { queryParams: { returnUrl: state.url } });
    }

    if (roles.some(role => auth.hasRole(role))) {
      return true;
    }

    return router.createUrlTree(['/forbidden'], { queryParams: { returnUrl: state.url } });
  };
};
