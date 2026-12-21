import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ForbiddenComponent } from './forbidden/forbidden';
import { NotFoundComponent } from './not-found/not-found';
import { ServerErrorComponent } from './server-error/server-error';

function render<T>(component: Type<T>) {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    imports: [component],
    providers: [provideRouter([])],
  });
  const fixture = TestBed.createComponent(component);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  return { fixture, root };
}

function expectCenteredErrorLayout(
  root: HTMLElement,
  code: string,
  headingId: string,
  heading: string,
  copy: string,
) {
  const main = root.querySelector('main') as HTMLElement;
  expect(main).toBeTruthy();
  expect(main.classList.contains('arena-container')).toBe(true);
  expect(main.classList.contains('flex')).toBe(true);
  expect(main.classList.contains('min-h-[70vh]')).toBe(true);
  expect(main.classList.contains('flex-col')).toBe(true);
  expect(main.classList.contains('items-center')).toBe(true);
  expect(main.classList.contains('justify-center')).toBe(true);
  expect(main.classList.contains('text-center')).toBe(true);
  expect(main.getAttribute('aria-labelledby')).toBe(headingId);

  const headings = root.querySelectorAll('h1');
  expect(headings).toHaveLength(1);
  const h1 = headings[0] as HTMLElement;
  expect(h1.id).toBe(headingId);
  expect(h1.textContent?.trim()).toBe(heading);
  expect(h1.classList.contains('text-xl')).toBe(true);
  expect(h1.classList.contains('font-semibold')).toBe(true);

  const codeEl = Array.from(main.children).find((child) => child.tagName === 'P') as HTMLElement;
  expect(codeEl.textContent?.trim()).toBe(code);
  expect(codeEl.classList.contains('font-mono')).toBe(true);
  expect(codeEl.classList.contains('text-5xl')).toBe(true);
  expect(codeEl.classList.contains('font-bold')).toBe(true);
  expect(codeEl.classList.contains('text-primary')).toBe(true);
  expect(codeEl.classList.contains('tracking-tight')).toBe(true);
  expect(codeEl.getAttribute('aria-hidden')).toBe('true');

  const copyEl = Array.from(main.querySelectorAll('p')).find(
    (p) => p.textContent?.trim() === copy,
  ) as HTMLElement;
  expect(copyEl).toBeTruthy();
  expect(copyEl.classList.contains('text-sm')).toBe(true);
  expect(copyEl.classList.contains('text-muted-foreground')).toBe(true);
}

function expectPrimaryLink(anchor: HTMLAnchorElement, label: string, href: string) {
  expect(anchor.tagName).toBe('A');
  expect(anchor.textContent?.trim()).toBe(label);
  expect(anchor.getAttribute('href')).toBe(href);
  expect(anchor.classList.contains('bg-primary')).toBe(true);
  expect(anchor.classList.contains('text-primary-foreground')).toBe(true);
}

function expectSecondaryLink(anchor: HTMLAnchorElement, label: string, href: string) {
  expect(anchor.tagName).toBe('A');
  expect(anchor.textContent?.trim()).toBe(label);
  expect(anchor.getAttribute('href')).toBe(href);
  expect(anchor.classList.contains('border-border')).toBe(true);
  expect(anchor.classList.contains('bg-card')).toBe(true);
  expect(anchor.classList.contains('text-primary')).toBe(true);
}

describe('ForbiddenComponent', () => {
  it('renders the 403 state with primary and secondary actions', () => {
    const { root } = render(ForbiddenComponent);
    expectCenteredErrorLayout(
      root,
      '403',
      'forbidden-title',
      'Access denied',
      'You do not have permission for this page.',
    );

    const links = Array.from(root.querySelectorAll('a')) as HTMLAnchorElement[];
    expect(links).toHaveLength(2);
    expectPrimaryLink(links[0]!, 'Back to challenges', '/challenges');
    expectSecondaryLink(links[1]!, 'Go home', '/');
  });
});

describe('NotFoundComponent', () => {
  it('renders the 404 state with primary and secondary actions', () => {
    const { root } = render(NotFoundComponent);
    expectCenteredErrorLayout(
      root,
      '404',
      'not-found-title',
      'Page not found',
      'This page does not exist or has moved.',
    );

    const links = Array.from(root.querySelectorAll('a')) as HTMLAnchorElement[];
    expect(links).toHaveLength(2);
    expectPrimaryLink(links[0]!, 'Go home', '/');
    expectSecondaryLink(links[1]!, 'Browse challenges', '/challenges');
  });
});

describe('ServerErrorComponent', () => {
  it('renders the 500 state with retry and home actions', () => {
    const { root } = render(ServerErrorComponent);
    expectCenteredErrorLayout(
      root,
      '500',
      'server-error-title',
      'Server error',
      'Something went wrong. Try again.',
    );

    const retry = root.querySelector('button') as HTMLButtonElement;
    expect(retry).toBeTruthy();
    expect(retry.textContent?.trim()).toBe('Retry');
    expect(retry.getAttribute('type')).toBe('button');
    expect(retry.classList.contains('bg-primary')).toBe(true);
    expect(retry.classList.contains('text-primary-foreground')).toBe(true);

    const links = Array.from(root.querySelectorAll('a')) as HTMLAnchorElement[];
    expect(links).toHaveLength(1);
    expectSecondaryLink(links[0]!, 'Go home', '/');
  });

  it('reloads the current page when Retry is clicked', () => {
    const { root } = render(ServerErrorComponent);
    const reload = vi.fn();
    vi.stubGlobal('window', { location: { reload } });
    try {
      (root.querySelector('button') as HTMLButtonElement).click();
      expect(reload).toHaveBeenCalledTimes(1);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
