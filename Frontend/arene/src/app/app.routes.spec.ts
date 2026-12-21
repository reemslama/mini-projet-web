import { TestBed } from '@angular/core/testing';
import {
  provideRouter,
  Router,
  type ActivatedRouteSnapshot,
  type CanActivateFn,
  type Route,
  type RouterStateSnapshot,
  type UrlTree,
} from '@angular/router';

import { routes } from './app.routes';
import { authGuard, AuthService, roleGuard } from '@/core/auth';
import { AppShellComponent, PublicShellComponent } from '@/core/layout';
import type { AppRole } from '@/core/models/arena.models';

interface FlatRoute {
  readonly path: string;
  readonly route: Route;
}

function joinPath(parent: string, child: string): string {
  if (!parent) {
    return child;
  }
  if (!child) {
    return parent;
  }
  return `${parent}/${child}`;
}

function flattenRoutes(routeList: readonly Route[], parent = ''): FlatRoute[] {
  return routeList.flatMap((route) => {
    const path = joinPath(parent, route.path ?? '');
    const own: FlatRoute = { path, route };
    return route.children ? [own, ...flattenRoutes(route.children, path)] : [own];
  });
}

const flat = flattenRoutes(routes);

function findRoute(path: string): FlatRoute {
  const match = flat.find((entry) => entry.path === path);
  if (!match) {
    throw new Error(`Expected a route with path "${path}"`);
  }
  return match;
}

describe('app routes', () => {
  it('registers the three system error routes as standalone lazy pages', () => {
    const expectations = [
      { path: 'forbidden', title: '403 · Access denied | ARÈNE' },
      { path: '500', title: '500 · Server error | ARÈNE' },
      { path: '**', title: '404 · Page not found | ARÈNE' },
    ];

    for (const { path, title } of expectations) {
      const entry = findRoute(path);
      expect(entry.route.title).toBe(title);
      expect(typeof entry.route.loadComponent).toBe('function');
      expect(entry.route.canActivate).toBeUndefined();
    }
  });

  it('serves public pages from the unguarded public shell', () => {
    const shell = routes.find((route) => route.component === PublicShellComponent);
    expect(shell).toBeDefined();
    expect(shell!.canActivate).toBeUndefined();
    expect(shell!.path).toBe('');

    const childPaths = (shell!.children ?? []).map((child) => child.path);
    expect(childPaths).toEqual(['', 'challenges', 'challenges/:id', 'leaderboard']);
  });

  it('guards the authenticated shell with authGuard', () => {
    const shell = routes.find((route) => route.component === AppShellComponent);
    expect(shell).toBeDefined();
    expect(shell!.canActivate).toContain(authGuard);
  });

  it('protects each role area with a canActivate guard and keeps error routes outside the shells', () => {
    const rolePaths = ['dev', 'company', 'expert', 'admin'];
    for (const path of rolePaths) {
      const entry = findRoute(path);
      expect(Array.isArray(entry.route.canActivate), `${path} canActivate`).toBe(true);
      expect(entry.route.canActivate!.length, `${path} canActivate length`).toBe(1);
      expect(typeof entry.route.canActivate![0]).toBe('function');
    }

    const protectedPaths = [
      'profile',
      'dev',
      'dev/teams',
      'dev/submissions/new',
      'company/monitoring',
      'expert/review/:id',
      'admin',
    ];
    for (const path of protectedPaths) {
      expect(
        flat.some((entry) => entry.path === path),
        `${path} should be registered`,
      ).toBe(true);
    }

    const shellChildren =
      routes.find((route) => route.component === AppShellComponent)!.children ?? [];
    const shellChildPaths = shellChildren.map((child) => child.path);
    expect(shellChildPaths).not.toContain('forbidden');
    expect(shellChildPaths).not.toContain('500');
    expect(shellChildPaths).not.toContain('**');
  });
});

describe('route guards', () => {
  function stubAuth(roles: readonly AppRole[]) {
    return {
      isAuthenticated: () => roles.length > 0,
      hasRole: (role: AppRole) => roles.includes('ADMIN') || roles.includes(role),
    };
  }

  function runGuard(guard: CanActivateFn, url: string, roles: readonly AppRole[]) {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), { provide: AuthService, useValue: stubAuth(roles) }],
    });
    const router = TestBed.inject(Router);
    const result = TestBed.runInInjectionContext(() =>
      guard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
    ) as boolean | UrlTree;
    return { result, router };
  }

  function serialized(tree: boolean | UrlTree, router: Router): string | boolean {
    return typeof tree === 'boolean' ? tree : router.serializeUrl(tree);
  }

  it('allows a holder of the requested role', () => {
    const { result, router } = runGuard(roleGuard(['DEVELOPER']), '/dev/teams', ['DEVELOPER']);
    expect(serialized(result, router)).toBe(true);
  });

  it('lets ADMIN inherit any requested role', () => {
    const { result, router } = runGuard(roleGuard(['COMPANY']), '/company', ['ADMIN']);
    expect(serialized(result, router)).toBe(true);
  });

  it('sends anonymous users home with a returnUrl', () => {
    const { result, router } = runGuard(roleGuard(['DEVELOPER']), '/dev/teams', []);
    expect(serialized(result, router)).toBe('/?returnUrl=%2Fdev%2Fteams');
  });

  it('sends authenticated users without the role to /forbidden with a returnUrl', () => {
    const { result, router } = runGuard(roleGuard(['DEVELOPER']), '/dev/teams', ['COMPANY']);
    expect(serialized(result, router)).toBe('/forbidden?returnUrl=%2Fdev%2Fteams');
  });

  it('authGuard redirects anonymous users and admits authenticated users', () => {
    const anonymous = runGuard(authGuard, '/profile', []);
    expect(serialized(anonymous.result, anonymous.router)).toBe('/?returnUrl=%2Fprofile');

    const signedIn = runGuard(authGuard, '/profile', ['DEVELOPER']);
    expect(serialized(signedIn.result, signedIn.router)).toBe(true);
  });
});
