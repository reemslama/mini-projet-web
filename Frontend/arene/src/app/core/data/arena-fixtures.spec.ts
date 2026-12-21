import { CHALLENGES, COMPANY_CHALLENGES, findChallenge, PAGE_SIZE } from './arena-fixtures';
import { NAV_BY_ROLE, navForRoles, NAV_ICONS, type UiNavItem } from '@/shared/ui/kit';
import type { AppRole } from '@/core/models/arena.models';

describe('arena fixtures', () => {
  it('keeps challenge ids unique', () => {
    const ids = CHALLENGES.map((challenge) => challenge.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBeGreaterThanOrEqual(PAGE_SIZE);
  });

  it('exposes the canonical AI for Tomorrow challenge', () => {
    const challenge = CHALLENGES.find((item) => item.id === 'ai-tomorrow');
    expect(challenge).toBeDefined();
    expect(challenge!.title).toBe('AI for Tomorrow');
    expect(challenge!.prize).toBe('€5,000');
    expect(challenge!.prizeValue).toBe(5000);
    expect(challenge!.closes).toBe('Jan 4');
    expect(challenge!.teams).toBe(14);
    expect(challenge!.prizes[0]?.amount).toBe('€5,000');
  });

  it('exposes the canonical GreenTech Challenge', () => {
    const challenge = CHALLENGES.find((item) => item.id === 'greentech');
    expect(challenge).toBeDefined();
    expect(challenge!.title).toBe('GreenTech Challenge');
    expect(challenge!.prize).toBe('€2,500');
    expect(challenge!.prizeValue).toBe(2500);
    expect(challenge!.closes).toBe('Jan 4');
    expect(challenge!.teams).toBe(18);
    expect(challenge!.prizes[0]?.amount).toBe('€2,500');
  });

  it('exposes the canonical Build in Public Weekend challenge', () => {
    const challenge = CHALLENGES.find((item) => item.id === 'build-in-public-weekend');
    expect(challenge).toBeDefined();
    expect(challenge!.title).toBe('Build in Public Weekend');
    expect(challenge!.prize).toBe('€1,200');
    expect(challenge!.prizeValue).toBe(1200);
    expect(challenge!.closes).toBe('Dec 23');
    expect(challenge!.teams).toBe(42);
    expect(challenge!.prizes[0]?.amount).toBe('€1,200');
  });

  it('keeps canonical challenge ids and team counts aligned with company rows', () => {
    for (const row of COMPANY_CHALLENGES) {
      const source = CHALLENGES.find((challenge) => challenge.id === row.id);
      expect(source, `${row.id} should exist in CHALLENGES`).toBeDefined();
      expect(row.title.length).toBeGreaterThan(0);
      if (row.applications > 0) {
        expect(row.applications).toBe(source!.teams);
      }
    }
  });

  it('resolves challenge ids with the canonical first-challenge fallback', () => {
    expect(findChallenge('greentech').id).toBe('greentech');
    expect(findChallenge('build-in-public-weekend').id).toBe('build-in-public-weekend');
    expect(findChallenge(null).id).toBe(CHALLENGES[0]!.id);
    expect(findChallenge(undefined).id).toBe(CHALLENGES[0]!.id);
    expect(findChallenge('real-time-fraud-detection-api').id).toBe('ai-tomorrow');
    expect(findChallenge('does-not-exist').id).toBe(CHALLENGES[0]!.id);
  });
});

describe('navigation', () => {
  const expectedCounts: Readonly<Record<AppRole, number>> = {
    DEVELOPER: 7,
    COMPANY: 4,
    EXPERT: 2,
    ADMIN: 3,
  };

  it('returns the expected item count for each single role', () => {
    for (const role of Object.keys(expectedCounts) as AppRole[]) {
      const items = navForRoles([role]);
      expect(items.length, `${role} nav count`).toBe(expectedCounts[role]);
      expect(items).toBe(NAV_BY_ROLE[role]);
    }
  });

  it('has well-formed items with unique labels and known icons', () => {
    for (const role of Object.keys(NAV_BY_ROLE) as AppRole[]) {
      const items = NAV_BY_ROLE[role];
      const labels = items.map((item: UiNavItem) => item.label);
      expect(new Set(labels).size, `${role} labels should be unique`).toBe(labels.length);
      for (const item of items) {
        expect(item.path.startsWith('/'), `${role} ${item.label} path`).toBe(true);
        expect(item.label.length).toBeGreaterThan(0);
        expect(Object.prototype.hasOwnProperty.call(NAV_ICONS, item.icon)).toBe(true);
      }
    }
  });

  it('prioritises ADMIN, then COMPANY, then EXPERT, then DEVELOPER', () => {
    expect(navForRoles(['DEVELOPER', 'EXPERT'])).toBe(NAV_BY_ROLE.EXPERT);
    expect(navForRoles(['DEVELOPER', 'COMPANY', 'EXPERT'])).toBe(NAV_BY_ROLE.COMPANY);
    expect(navForRoles(['DEVELOPER', 'COMPANY', 'ADMIN'])).toBe(NAV_BY_ROLE.ADMIN);
    expect(navForRoles(['ADMIN', 'COMPANY', 'EXPERT', 'DEVELOPER'])).toBe(NAV_BY_ROLE.ADMIN);
  });

  it('returns no items when no role is present', () => {
    expect(navForRoles([])).toEqual([]);
  });
});
