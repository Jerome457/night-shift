// @ts-nocheck
import { describe, expect, it } from 'vitest';
import {
  findKeyword,
  findSecuritySignal,
  findWorkaround,
  keywordPattern,
  LABEL_RULES,
  labelRuleFor,
  SECURITY_KEYWORDS,
  SECURITY_LABELS,
  TEXT_SIGNALS,
  WORKAROUND_KEYWORDS,
} from '../src/signals.js';
import type { NormalizedIssue } from '../src/types.js';

function issue(title: string, description = '', labels: string[] = []): NormalizedIssue {
  return {
    title,
    description,
    labels,
    createdAt: new Date('2026-06-01T00:00:00Z'),
    ageDays: 0,
  };
}

describe('keywordPattern', () => {
  const down = keywordPattern(['down']);

  it.each(['The API is DOWN', 'is down.', 'Down for maintenance', '(down)', 'is down, again'])(
    'matches whole words case-insensitively in %s',
    (text) => {
      expect(down.test(text)).toBe(true);
    },
  );

  it.each(['download', 'downtown', 'countdown', 'undone', 'downstairs', 'markdown'])(
    'does not match %s, where the word is only part of another',
    (text) => {
      expect(down.test(text)).toBe(false);
    },
  );

  it('lets a keyword that is a prefix of another still match the longer one', () => {
    const pattern = keywordPattern(['crash', 'crashes', 'crashing']);
    expect(pattern.exec('it crashes')?.[0]).toBe('crashes');
    expect(pattern.exec('it is crashing')?.[0]).toBe('crashing');
    expect(pattern.exec('a crash')?.[0]).toBe('crash');
    expect(pattern.exec('crashed')).toBeNull();
  });

  it('matches a phrase across any run of whitespace', () => {
    const pattern = keywordPattern(['data loss']);
    expect(pattern.exec('DATA   LOSS')?.[0]).toBe('DATA   LOSS');
    expect(pattern.exec('data\nloss')?.[0]).toBe('data\nloss');
    expect(pattern.exec('data-loss')).toBeNull();
    expect(pattern.exec('data  lossy')).toBeNull();
  });

  it('treats regex metacharacters and apostrophes as literal text', () => {
    expect(keywordPattern(["can't"]).test("I can't log in")).toBe(true);
    expect(keywordPattern(['a.c']).test('abc')).toBe(false);
    expect(keywordPattern(['a.c']).test('a.c')).toBe(true);
    expect(keywordPattern(['c++']).test('c++')).toBe(true);
  });

  it('does not carry state between calls', () => {
    expect(down.test('down')).toBe(true);
    expect(down.test('down')).toBe(true);
  });
});

describe('findKeyword', () => {
  const down = keywordPattern(['down']);

  it('prefers the title and reports the matched text', () => {
    expect(findKeyword(issue('API is down', 'There is a full outage'), down)).toEqual({
      keyword: 'down',
      where: 'title',
    });
  });

  it('falls back to the description', () => {
    expect(findKeyword(issue('API problems', 'The API is DOWN'), down)).toEqual({
      keyword: 'down',
      where: 'description',
    });
  });

  it('returns null when neither field matches', () => {
    expect(findKeyword(issue('API problems', 'It is slow'), down)).toBeNull();
    expect(findKeyword(issue('', ''), down)).toBeNull();
  });

  it('lower-cases the match and collapses its whitespace', () => {
    const hit = findKeyword(issue('DATA\n  LOSS reported'), keywordPattern(['data loss']));
    expect(hit).toEqual({ keyword: 'data loss', where: 'title' });
  });

  it('does not look at labels', () => {
    expect(findKeyword(issue('Slow response', '', ['outage']), down)).toBeNull();
  });
});

describe('TEXT_SIGNALS', () => {
  it('has unique ids and unique keywords across signals', () => {
    const ids = TEXT_SIGNALS.map((signal) => signal.id);
    const keywords = TEXT_SIGNALS.flatMap((signal) => signal.keywords);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(keywords).size).toBe(keywords.length);
  });

  it('gives every signal a positive weight and a compiled pattern', () => {
    for (const signal of TEXT_SIGNALS) {
      expect(signal.weight).toBeGreaterThan(0);
      expect(signal.summary).not.toBe('');
      expect(signal.pattern).toBeInstanceOf(RegExp);
      for (const keyword of signal.keywords) {
        expect(signal.pattern.test(keyword.toUpperCase())).toBe(true);
      }
    }
  });
});

describe('LABEL_RULES', () => {
  it.each([
    ['p0', 'critical'],
    ['sev0', 'critical'],
    ['blocker', 'critical'],
    ['critical', 'critical'],
    ['p1', 'high'],
    ['sev1', 'high'],
    ['high', 'high'],
    ['p2', 'medium'],
    ['sev2', 'medium'],
    ['medium', 'medium'],
  ])('priority label %s sets a %s floor and adds nothing to the score', (label, floor) => {
    expect(labelRuleFor(label)).toEqual({ weight: 0, floor });
  });

  it.each(['regression', 'bug', 'production', 'customer', 'outage'])(
    'impact label %s adds 1',
    (label) => {
      expect(labelRuleFor(label)).toEqual({ weight: 1 });
    },
  );

  it.each([
    'minor',
    'cosmetic',
    'typo',
    'nit',
    'low',
    'p3',
    'sev3',
    'p4',
    'question',
    'support',
    'docs',
    'documentation',
    'duplicate',
    'wontfix',
  ])('low-priority label %s subtracts 1', (label) => {
    expect(labelRuleFor(label)).toEqual({ weight: -1 });
  });

  it.each(['enhancement', 'needs-triage', 'Bug', 'BUG', '', 'p5', 'blockers'])(
    'does not know the label %j',
    (label) => {
      expect(labelRuleFor(label)).toBeUndefined();
    },
  );

  it('leaves security labels out of the ordinary rules', () => {
    for (const label of SECURITY_LABELS) {
      expect(LABEL_RULES.has(label)).toBe(false);
    }
  });
});

describe('findSecuritySignal', () => {
  it('prefers a security label over security wording', () => {
    expect(findSecuritySignal(issue('XSS in comments', '', ['security', 'bug']))).toEqual({
      keyword: 'security',
      source: 'label',
    });
    expect(findSecuritySignal(issue('Login bug', '', ['vulnerability']))).toEqual({
      keyword: 'vulnerability',
      source: 'label',
    });
  });

  it('finds wording in the title, then the description', () => {
    expect(findSecuritySignal(issue('XSS in comments'))).toEqual({
      keyword: 'xss',
      source: 'title',
    });
    expect(findSecuritySignal(issue('Login bug', 'Possible SQL injection in the login form'))).toEqual(
      { keyword: 'sql injection', source: 'description' },
    );
  });

  it('recognises a CVE identifier', () => {
    expect(findSecuritySignal(issue('Upgrade parser for CVE-2026-1234'))?.keyword).toBe('cve');
  });

  it.each([
    'Invalid credentials are rejected',
    'Memory leak in the worker',
    'The merge force push fails',
    'Customers cannot log in',
    'Remote control is unavailable',
  ])('does not flag %s', (title) => {
    expect(findSecuritySignal(issue(title))).toBeNull();
  });

  it('covers the documented keyword list', () => {
    for (const keyword of SECURITY_KEYWORDS) {
      expect(findSecuritySignal(issue(`Report: ${keyword} found`))?.keyword).toBe(keyword);
    }
  });
});

describe('findWorkaround', () => {
  it.each(WORKAROUND_KEYWORDS)('finds "%s"', (keyword) => {
    const hit = findWorkaround(issue('Export fails', `A ${keyword.toUpperCase()} is available.`));
    expect(hit).toEqual({ keyword, where: 'description' });
  });

  it('prefers the title', () => {
    expect(findWorkaround(issue('Workaround for the crash', 'A workaround is to restart.'))).toEqual({
      keyword: 'workaround',
      where: 'title',
    });
  });

  it('returns null when no workaround is mentioned', () => {
    expect(findWorkaround(issue('Export fails', 'Nothing helps.'))).toBeNull();
  });

  it.each([
    'There is no workaround.',
    'No known workaround exists.',
    'We are without a workaround.',
    "We don't have a workaround yet.",
    "I can't find a workaround.",
    'Cannot work around this either.',
    'It is not possible to find a mitigation.',
  ])('ignores a negated workaround: %s', (description) => {
    expect(findWorkaround(issue('Export fails', description))).toBeNull();
  });

  it('ignores a negation in the title', () => {
    expect(findWorkaround(issue('No workaround for the export'))).toBeNull();
  });

  it('still finds a workaround in the other field when one mention is negated', () => {
    expect(findWorkaround(issue('No workaround', 'Workaround: export as CSV.'))).toEqual({
      keyword: 'workaround',
      where: 'description',
    });
    expect(findWorkaround(issue('Workaround: export as CSV.', 'There is no other workaround.'))).toEqual({
      keyword: 'workaround',
      where: 'title',
    });
  });

  it('looks only at the words before the match, not after', () => {
    expect(findWorkaround(issue('This workaround is not pretty.'))).toEqual({
      keyword: 'workaround',
      where: 'title',
    });
  });

  it('does not let a negation in an earlier sentence reach the match', () => {
    expect(findWorkaround(issue('Export fails', 'The button does not respond. A workaround is to use CSV.'))).toEqual(
      { keyword: 'workaround', where: 'description' },
    );
  });

  it.each([40, 41, 80])('stops looking back after 40 characters (negation %i characters before)', (gap) => {
    const text = `no${' '.repeat(gap)}workaround`;
    const hit = findWorkaround(issue(text));
    if (gap <= 40) {
      expect(hit).toBeNull();
    } else {
      expect(hit).toEqual({ keyword: 'workaround', where: 'title' });
    }
  });
});
