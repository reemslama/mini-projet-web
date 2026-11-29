import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter } from '@angular/router';

import { apiErrorInterceptor } from '@/core/api/error.interceptor';
import { AuthService } from '@/core/auth';
import { provideZard } from '@/shared/core/provider/providezard';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideZard(),
    // apiErrorInterceptor owns the Authorization header (and 401 refresh), so authInterceptor
    // is intentionally left unregistered to avoid setting the header twice.
    provideHttpClient(withInterceptors([apiErrorInterceptor])),
    provideAppInitializer(() => inject(AuthService).init()),
  ],
};
