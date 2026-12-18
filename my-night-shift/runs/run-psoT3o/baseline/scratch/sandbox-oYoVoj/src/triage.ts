// @ts-nocheck
function stryNS_9fa48() {
  var g = typeof globalThis === 'object' && globalThis && globalThis.Math === Math && globalThis || new Function("return this")();
  var ns = g.__stryker__ || (g.__stryker__ = {});
  if (ns.activeMutant === undefined && g.process && g.process.env && g.process.env.__STRYKER_ACTIVE_MUTANT__) {
    ns.activeMutant = g.process.env.__STRYKER_ACTIVE_MUTANT__;
  }
  function retrieveNS() {
    return ns;
  }
  stryNS_9fa48 = retrieveNS;
  return retrieveNS();
}
stryNS_9fa48();
function stryCov_9fa48() {
  var ns = stryNS_9fa48();
  var cov = ns.mutantCoverage || (ns.mutantCoverage = {
    static: {},
    perTest: {}
  });
  function cover() {
    var c = cov.static;
    if (ns.currentTestId) {
      c = cov.perTest[ns.currentTestId] = cov.perTest[ns.currentTestId] || {};
    }
    var a = arguments;
    for (var i = 0; i < a.length; i++) {
      c[a[i]] = (c[a[i]] || 0) + 1;
    }
  }
  stryCov_9fa48 = cover;
  cover.apply(null, arguments);
}
function stryMutAct_9fa48(id) {
  var ns = stryNS_9fa48();
  function isActive(id) {
    if (ns.activeMutant === id) {
      if (ns.hitCount !== void 0 && ++ns.hitCount > ns.hitLimit) {
        throw new Error('Stryker: Hit count limit reached (' + ns.hitCount + ')');
      }
      return true;
    }
    return false;
  }
  stryMutAct_9fa48 = isActive;
  return isActive(id);
}
import { parseIsoDate } from './dates.js';
import { TriageError } from './errors.js';
import { normalizeIssue } from './normalize.js';
import { findKeyword, findSecuritySignal, findWorkaround, labelRuleFor, TEXT_SIGNALS } from './signals.js';
import { PRIORITIES, priorityRank, type IssueInput, type NormalizedIssue, type Priority, type TriageOptions, type TriageResult } from './types.js';

/** Days an issue must be open before it counts as stale. */
export const DEFAULT_STALE_DAYS = 90;

/** Score at which each priority band starts. */
export const SCORE_THRESHOLDS = {
  medium: 2,
  high: 3,
  critical: 5
} as const;
export interface ResolvedOptions {
  now: Date;
  staleDays: number;
}

/**
 * Fills in defaults and validates the options.
 *
 * @throws {TriageError} with code `INVALID_OPTIONS`.
 */
export function resolveOptions(options: TriageOptions = {}): ResolvedOptions {
  if (stryMutAct_9fa48("700")) {
    {}
  } else {
    stryCov_9fa48("700");
    const {
      now,
      staleDays = DEFAULT_STALE_DAYS
    } = options;
    let reference: Date | string;
    if (stryMutAct_9fa48("703") ? now !== undefined : stryMutAct_9fa48("702") ? false : stryMutAct_9fa48("701") ? true : (stryCov_9fa48("701", "702", "703"), now === undefined)) {
      if (stryMutAct_9fa48("704")) {
        {}
      } else {
        stryCov_9fa48("704");
        reference = new Date();
      }
    } else if (stryMutAct_9fa48("707") ? typeof now !== 'string' : stryMutAct_9fa48("706") ? false : stryMutAct_9fa48("705") ? true : (stryCov_9fa48("705", "706", "707"), typeof now === (stryMutAct_9fa48("708") ? "" : (stryCov_9fa48("708"), 'string')))) {
      if (stryMutAct_9fa48("709")) {
        {}
      } else {
        stryCov_9fa48("709");
        try {
          if (stryMutAct_9fa48("710")) {
            {}
          } else {
            stryCov_9fa48("710");
            reference = parseIsoDate(now);
          }
        } catch {
          if (stryMutAct_9fa48("711")) {
            {}
          } else {
            stryCov_9fa48("711");
            throw new TriageError(stryMutAct_9fa48("713") ? "" : (stryCov_9fa48("713"), 'INVALID_OPTIONS'), stryMutAct_9fa48("714") ? "" : (stryCov_9fa48("714"), 'options.now must be a Date or a valid ISO-8601 string.'));
          }
        }
      }
    } else {
      if (stryMutAct_9fa48("715")) {
        {}
      } else {
        stryCov_9fa48("715");
        reference = now;
      }
    }
    if (stryMutAct_9fa48("718") ? !(reference instanceof Date) && Number.isNaN(reference.getTime()) : stryMutAct_9fa48("717") ? false : stryMutAct_9fa48("716") ? true : (stryCov_9fa48("716", "717", "718"), (stryMutAct_9fa48("719") ? reference instanceof Date : (stryCov_9fa48("719"), !(reference instanceof Date))) || Number.isNaN(reference.getTime()))) {
      if (stryMutAct_9fa48("720")) {
        {}
      } else {
        stryCov_9fa48("720");
        throw new TriageError(stryMutAct_9fa48("722") ? "" : (stryCov_9fa48("722"), 'INVALID_OPTIONS'), stryMutAct_9fa48("723") ? "" : (stryCov_9fa48("723"), 'options.now must be a Date or a valid ISO-8601 string.'));
      }
    }
    if (stryMutAct_9fa48("726") ? (typeof staleDays !== 'number' || !Number.isFinite(staleDays)) && staleDays < 0 : stryMutAct_9fa48("725") ? false : stryMutAct_9fa48("724") ? true : (stryCov_9fa48("724", "725", "726"), (stryMutAct_9fa48("728") ? typeof staleDays !== 'number' && !Number.isFinite(staleDays) : stryMutAct_9fa48("727") ? false : (stryCov_9fa48("727", "728"), (stryMutAct_9fa48("730") ? typeof staleDays === 'number' : stryMutAct_9fa48("729") ? false : (stryCov_9fa48("729", "730"), typeof staleDays !== (stryMutAct_9fa48("731") ? "" : (stryCov_9fa48("731"), 'number')))) || (stryMutAct_9fa48("732") ? Number.isFinite(staleDays) : (stryCov_9fa48("732"), !Number.isFinite(staleDays))))) || (stryMutAct_9fa48("735") ? staleDays >= 0 : stryMutAct_9fa48("734") ? staleDays <= 0 : stryMutAct_9fa48("733") ? false : (stryCov_9fa48("733", "734", "735"), staleDays < 0)))) {
      if (stryMutAct_9fa48("736")) {
        {}
      } else {
        stryCov_9fa48("736");
        throw new TriageError(stryMutAct_9fa48("738") ? "" : (stryCov_9fa48("738"), 'INVALID_OPTIONS'), stryMutAct_9fa48("739") ? "" : (stryCov_9fa48("739"), 'options.staleDays must be a finite number of days that is zero or more.'));
      }
    }
    return stryMutAct_9fa48("740") ? {} : (stryCov_9fa48("740"), {
      now: reference,
      staleDays
    });
  }
}

/** Maps a score to its priority band. */
export function priorityFromScore(score: number): Priority {
  if (stryMutAct_9fa48("741")) {
    {}
  } else {
    stryCov_9fa48("741");
    if (stryMutAct_9fa48("745") ? score < SCORE_THRESHOLDS.critical : stryMutAct_9fa48("744") ? score > SCORE_THRESHOLDS.critical : stryMutAct_9fa48("743") ? false : stryMutAct_9fa48("742") ? true : (stryCov_9fa48("742", "743", "744", "745"), score >= SCORE_THRESHOLDS.critical)) return stryMutAct_9fa48("746") ? "" : (stryCov_9fa48("746"), 'critical');
    if (stryMutAct_9fa48("750") ? score < SCORE_THRESHOLDS.high : stryMutAct_9fa48("749") ? score > SCORE_THRESHOLDS.high : stryMutAct_9fa48("748") ? false : stryMutAct_9fa48("747") ? true : (stryCov_9fa48("747", "748", "749", "750"), score >= SCORE_THRESHOLDS.high)) return stryMutAct_9fa48("751") ? "" : (stryCov_9fa48("751"), 'high');
    if (stryMutAct_9fa48("755") ? score < SCORE_THRESHOLDS.medium : stryMutAct_9fa48("754") ? score > SCORE_THRESHOLDS.medium : stryMutAct_9fa48("753") ? false : stryMutAct_9fa48("752") ? true : (stryCov_9fa48("752", "753", "754", "755"), score >= SCORE_THRESHOLDS.medium)) return stryMutAct_9fa48("756") ? "" : (stryCov_9fa48("756"), 'medium');
    return stryMutAct_9fa48("757") ? "" : (stryCov_9fa48("757"), 'low');
  }
}
function capitalize(text: string): string {
  if (stryMutAct_9fa48("758")) {
    {}
  } else {
    stryCov_9fa48("758");
    return stryMutAct_9fa48("759") ? text.charAt(0).toUpperCase() - text.slice(1) : (stryCov_9fa48("759"), (stryMutAct_9fa48("761") ? text.toUpperCase() : stryMutAct_9fa48("760") ? text.charAt(0).toLowerCase() : (stryCov_9fa48("760", "761"), text.charAt(0).toUpperCase())) + (stryMutAct_9fa48("762") ? text : (stryCov_9fa48("762"), text.slice(1))));
  }
}
function oneLevelDown(priority: Priority): Priority {
  if (stryMutAct_9fa48("763")) {
    {}
  } else {
    stryCov_9fa48("763");
    return PRIORITIES[priorityRank(priority) - 1] as Priority;
  }
}
function buildResult(priority: Priority, score: number, ageDays: number, reasons: string[]): TriageResult {
  if (stryMutAct_9fa48("764")) {
    {}
  } else {
    stryCov_9fa48("764");
    return stryMutAct_9fa48("765") ? {} : (stryCov_9fa48("765"), {
      priority,
      score,
      ageDays,
      reasons,
      explanation: (stryMutAct_9fa48("766") ? [] : (stryCov_9fa48("766"), [stryMutAct_9fa48("767") ? `` : (stryCov_9fa48("767"), `Suggested priority: ${priority}.`), ...reasons])).join(stryMutAct_9fa48("768") ? "" : (stryCov_9fa48("768"), ' '))
    });
  }
}

/**
 * Runs the decision rules over a normalized issue, in this order:
 *
 * 1. security label or wording -> critical, nothing can lower it;
 * 2. score the text signals (once each) and the known labels -> priority band;
 * 3. a mentioned workaround lowers the band by one level;
 * 4. an issue open for `staleDays` or more lowers it by one more level;
 * 5. a priority label (p0, sev1, ...) raises the result to at least its floor.
 */
export function evaluate(issue: NormalizedIssue, staleDays: number): TriageResult {
  if (stryMutAct_9fa48("769")) {
    {}
  } else {
    stryCov_9fa48("769");
    const reasons: string[] = stryMutAct_9fa48("770") ? ["Stryker was here"] : (stryCov_9fa48("770"), []);
    let score = 0;
    for (const signal of TEXT_SIGNALS) {
      if (stryMutAct_9fa48("771")) {
        {}
      } else {
        stryCov_9fa48("771");
        const hit = findKeyword(issue, signal.pattern);
        if (stryMutAct_9fa48("773") ? false : stryMutAct_9fa48("772") ? true : (stryCov_9fa48("772", "773"), hit)) {
          if (stryMutAct_9fa48("774")) {
            {}
          } else {
            stryCov_9fa48("774");
            stryMutAct_9fa48("775") ? score -= signal.weight : (stryCov_9fa48("775"), score += signal.weight);
            reasons.push(stryMutAct_9fa48("777") ? `` : (stryCov_9fa48("777"), `${capitalize(signal.summary)} ("${hit.keyword}" in ${hit.where}) adds ${signal.weight}.`));
          }
        }
      }
    }
    let floor: Priority | undefined;
    let floorLabel = stryMutAct_9fa48("778") ? "Stryker was here!" : (stryCov_9fa48("778"), '');
    for (const label of issue.labels) {
      if (stryMutAct_9fa48("779")) {
        {}
      } else {
        stryCov_9fa48("779");
        const rule = labelRuleFor(label);
        if (stryMutAct_9fa48("782") ? rule !== undefined : stryMutAct_9fa48("781") ? false : stryMutAct_9fa48("780") ? true : (stryCov_9fa48("780", "781", "782"), rule === undefined)) continue;
        stryMutAct_9fa48("783") ? score -= rule.weight : (stryCov_9fa48("783"), score += rule.weight);
        if (stryMutAct_9fa48("786") ? rule.weight === 0 : stryMutAct_9fa48("785") ? false : stryMutAct_9fa48("784") ? true : (stryCov_9fa48("784", "785", "786"), rule.weight !== 0)) {
          if (stryMutAct_9fa48("787")) {
            {}
          } else {
            stryCov_9fa48("787");
            const verb = (stryMutAct_9fa48("791") ? rule.weight <= 0 : stryMutAct_9fa48("790") ? rule.weight >= 0 : stryMutAct_9fa48("789") ? false : stryMutAct_9fa48("788") ? true : (stryCov_9fa48("788", "789", "790", "791"), rule.weight > 0)) ? stryMutAct_9fa48("792") ? "" : (stryCov_9fa48("792"), 'adds') : stryMutAct_9fa48("793") ? "" : (stryCov_9fa48("793"), 'subtracts');
            reasons.push(stryMutAct_9fa48("795") ? `` : (stryCov_9fa48("795"), `Label "${label}" ${verb} ${Math.abs(rule.weight)}.`));
          }
        }
        if (stryMutAct_9fa48("798") ? rule.floor !== undefined || floor === undefined || priorityRank(rule.floor) > priorityRank(floor) : stryMutAct_9fa48("797") ? false : stryMutAct_9fa48("796") ? true : (stryCov_9fa48("796", "797", "798"), (stryMutAct_9fa48("800") ? rule.floor === undefined : stryMutAct_9fa48("799") ? true : (stryCov_9fa48("799", "800"), rule.floor !== undefined)) && (stryMutAct_9fa48("802") ? floor === undefined && priorityRank(rule.floor) > priorityRank(floor) : stryMutAct_9fa48("801") ? true : (stryCov_9fa48("801", "802"), (stryMutAct_9fa48("804") ? floor !== undefined : stryMutAct_9fa48("803") ? false : (stryCov_9fa48("803", "804"), floor === undefined)) || (stryMutAct_9fa48("807") ? priorityRank(rule.floor) <= priorityRank(floor) : stryMutAct_9fa48("806") ? priorityRank(rule.floor) >= priorityRank(floor) : stryMutAct_9fa48("805") ? false : (stryCov_9fa48("805", "806", "807"), priorityRank(rule.floor) > priorityRank(floor))))))) {
          if (stryMutAct_9fa48("808")) {
            {}
          } else {
            stryCov_9fa48("808");
            floor = rule.floor;
            floorLabel = label;
          }
        }
      }
    }
    const security = findSecuritySignal(issue);
    if (stryMutAct_9fa48("810") ? false : stryMutAct_9fa48("809") ? true : (stryCov_9fa48("809", "810"), security)) {
      if (stryMutAct_9fa48("811")) {
        {}
      } else {
        stryCov_9fa48("811");
        const source = (stryMutAct_9fa48("814") ? security.source !== 'label' : stryMutAct_9fa48("813") ? false : stryMutAct_9fa48("812") ? true : (stryCov_9fa48("812", "813", "814"), security.source === (stryMutAct_9fa48("815") ? "" : (stryCov_9fa48("815"), 'label')))) ? stryMutAct_9fa48("816") ? `` : (stryCov_9fa48("816"), `label "${security.keyword}"`) : stryMutAct_9fa48("817") ? `` : (stryCov_9fa48("817"), `"${security.keyword}" in ${security.source}`);
        reasons.push(stryMutAct_9fa48("819") ? `` : (stryCov_9fa48("819"), `Security concern (${source}): security issues are always critical.`));
        return buildResult(stryMutAct_9fa48("820") ? "" : (stryCov_9fa48("820"), 'critical'), stryMutAct_9fa48("821") ? Math.min(score, SCORE_THRESHOLDS.critical) : (stryCov_9fa48("821"), Math.max(score, SCORE_THRESHOLDS.critical)), issue.ageDays, reasons);
      }
    }
    let priority = priorityFromScore(score);
    const {
      medium,
      high,
      critical
    } = SCORE_THRESHOLDS;
    if (stryMutAct_9fa48("825") ? score > 0 : stryMutAct_9fa48("824") ? score < 0 : stryMutAct_9fa48("823") ? false : stryMutAct_9fa48("822") ? true : (stryCov_9fa48("822", "823", "824", "825"), score <= 0)) {
      if (stryMutAct_9fa48("826")) {
        {}
      } else {
        stryCov_9fa48("826");
        reasons.push(stryMutAct_9fa48("828") ? `` : (stryCov_9fa48("828"), `No impact signals found (score ${score}); defaulting to low.`));
      }
    } else if (stryMutAct_9fa48("831") ? priority !== 'low' : stryMutAct_9fa48("830") ? false : stryMutAct_9fa48("829") ? true : (stryCov_9fa48("829", "830", "831"), priority === (stryMutAct_9fa48("832") ? "" : (stryCov_9fa48("832"), 'low')))) {
      if (stryMutAct_9fa48("833")) {
        {}
      } else {
        stryCov_9fa48("833");
        reasons.push(stryMutAct_9fa48("835") ? `` : (stryCov_9fa48("835"), `Score ${score} is below the medium threshold of ${medium}.`));
      }
    } else {
      if (stryMutAct_9fa48("836")) {
        {}
      } else {
        stryCov_9fa48("836");
        reasons.push(stryMutAct_9fa48("838") ? `` : (stryCov_9fa48("838"), `Score ${score} is in the ${priority} band (medium from ${medium}, high from ${high}, critical from ${critical}).`));
      }
    }
    if (stryMutAct_9fa48("841") ? priority === 'low' : stryMutAct_9fa48("840") ? false : stryMutAct_9fa48("839") ? true : (stryCov_9fa48("839", "840", "841"), priority !== (stryMutAct_9fa48("842") ? "" : (stryCov_9fa48("842"), 'low')))) {
      if (stryMutAct_9fa48("843")) {
        {}
      } else {
        stryCov_9fa48("843");
        const workaround = findWorkaround(issue);
        if (stryMutAct_9fa48("845") ? false : stryMutAct_9fa48("844") ? true : (stryCov_9fa48("844", "845"), workaround)) {
          if (stryMutAct_9fa48("846")) {
            {}
          } else {
            stryCov_9fa48("846");
            const lowered = oneLevelDown(priority);
            reasons.push(stryMutAct_9fa48("848") ? `` : (stryCov_9fa48("848"), `Workaround available ("${workaround.keyword}" in ${workaround.where}): lowered from ${priority} to ${lowered}.`));
            priority = lowered;
          }
        }
      }
    }
    if (stryMutAct_9fa48("851") ? priority !== 'low' || issue.ageDays >= staleDays : stryMutAct_9fa48("850") ? false : stryMutAct_9fa48("849") ? true : (stryCov_9fa48("849", "850", "851"), (stryMutAct_9fa48("853") ? priority === 'low' : stryMutAct_9fa48("852") ? true : (stryCov_9fa48("852", "853"), priority !== (stryMutAct_9fa48("854") ? "" : (stryCov_9fa48("854"), 'low')))) && (stryMutAct_9fa48("857") ? issue.ageDays < staleDays : stryMutAct_9fa48("856") ? issue.ageDays > staleDays : stryMutAct_9fa48("855") ? true : (stryCov_9fa48("855", "856", "857"), issue.ageDays >= staleDays)))) {
      if (stryMutAct_9fa48("858")) {
        {}
      } else {
        stryCov_9fa48("858");
        const lowered = oneLevelDown(priority);
        reasons.push(stryMutAct_9fa48("860") ? `` : (stryCov_9fa48("860"), `Open for ${issue.ageDays} days (stale at ${staleDays}): lowered from ${priority} to ${lowered}.`));
        priority = lowered;
      }
    }
    if (stryMutAct_9fa48("863") ? floor !== undefined || priorityRank(floor) > priorityRank(priority) : stryMutAct_9fa48("862") ? false : stryMutAct_9fa48("861") ? true : (stryCov_9fa48("861", "862", "863"), (stryMutAct_9fa48("865") ? floor === undefined : stryMutAct_9fa48("864") ? true : (stryCov_9fa48("864", "865"), floor !== undefined)) && (stryMutAct_9fa48("868") ? priorityRank(floor) <= priorityRank(priority) : stryMutAct_9fa48("867") ? priorityRank(floor) >= priorityRank(priority) : stryMutAct_9fa48("866") ? true : (stryCov_9fa48("866", "867", "868"), priorityRank(floor) > priorityRank(priority))))) {
      if (stryMutAct_9fa48("869")) {
        {}
      } else {
        stryCov_9fa48("869");
        reasons.push(stryMutAct_9fa48("871") ? `` : (stryCov_9fa48("871"), `Priority label "${floorLabel}" sets a floor of ${floor}.`));
        priority = floor;
      }
    }
    return buildResult(priority, score, issue.ageDays, reasons);
  }
}

/**
 * Suggests a priority for one issue and explains the decision.
 *
 * @throws {TriageError} when the issue or the options are invalid.
 */
export function triageIssue(issue: IssueInput, options: TriageOptions = {}): TriageResult {
  if (stryMutAct_9fa48("872")) {
    {}
  } else {
    stryCov_9fa48("872");
    const {
      now,
      staleDays
    } = resolveOptions(options);
    return evaluate(normalizeIssue(issue, now), staleDays);
  }
}

/**
 * Triages several issues against one reference time, in input order.
 *
 * @throws {TriageError} for the first invalid issue or option.
 */
export function triageIssues(issues: readonly IssueInput[], options: TriageOptions = {}): TriageResult[] {
  if (stryMutAct_9fa48("873")) {
    {}
  } else {
    stryCov_9fa48("873");
    const {
      now,
      staleDays
    } = resolveOptions(options);
    return issues.map(stryMutAct_9fa48("874") ? () => undefined : (stryCov_9fa48("874"), issue => evaluate(normalizeIssue(issue, now), staleDays)));
  }
}