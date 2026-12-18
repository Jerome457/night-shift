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
import type { NormalizedIssue, Priority } from './types.js';
export type KeywordLocation = 'title' | 'description';
export interface KeywordHit {
  /** The matched text, lower-cased with whitespace collapsed. */
  keyword: string;
  where: KeywordLocation;
}

/** A phrase group looked up in the title and description; scores once per issue. */
export interface TextSignal {
  readonly id: string;
  readonly weight: number;
  /** Short phrase used in the explanation. */
  readonly summary: string;
  readonly keywords: readonly string[];
  /** Whole-word, case-insensitive pattern over `keywords`. */
  readonly pattern: RegExp;
}

/** What a label contributes to the decision. */
export interface LabelRule {
  /** Change to the score. */
  readonly weight: number;
  /** Lowest priority the label allows; applied after every adjustment. */
  readonly floor?: Priority;
}
const ESCAPE_REGEX = stryMutAct_9fa48("480") ? /[^.*+?^${}()|[\]\\]/g : (stryCov_9fa48("480"), /[.*+?^${}()|[\]\\]/g);

/** Builds a case-insensitive, whole-word pattern; spaces match any run of whitespace. */
export function keywordPattern(keywords: readonly string[]): RegExp {
  if (stryMutAct_9fa48("481")) {
    {}
  } else {
    stryCov_9fa48("481");
    const alternatives = keywords.map(stryMutAct_9fa48("482") ? () => undefined : (stryCov_9fa48("482"), keyword => keyword.replace(ESCAPE_REGEX, stryMutAct_9fa48("483") ? "" : (stryCov_9fa48("483"), '\\$&')).replace(/ /g, stryMutAct_9fa48("484") ? "" : (stryCov_9fa48("484"), '\\s+'))));
    return new RegExp(stryMutAct_9fa48("485") ? `` : (stryCov_9fa48("485"), `(?<!\\w)(?:${alternatives.join(stryMutAct_9fa48("486") ? "" : (stryCov_9fa48("486"), '|'))})(?!\\w)`), stryMutAct_9fa48("487") ? "" : (stryCov_9fa48("487"), 'i'));
  }
}
function textSignal(id: string, weight: number, summary: string, keywords: string[]): TextSignal {
  if (stryMutAct_9fa48("488")) {
    {}
  } else {
    stryCov_9fa48("488");
    return stryMutAct_9fa48("489") ? {} : (stryCov_9fa48("489"), {
      id,
      weight,
      summary,
      keywords,
      pattern: keywordPattern(keywords)
    });
  }
}

/**
 * Impact signals looked up in the text. Each signal counts at most once per
 * issue, however many of its keywords occur and however often.
 */
export const TEXT_SIGNALS: readonly TextSignal[] = stryMutAct_9fa48("490") ? [] : (stryCov_9fa48("490"), [textSignal(stryMutAct_9fa48("491") ? "" : (stryCov_9fa48("491"), 'outage'), 4, stryMutAct_9fa48("492") ? "" : (stryCov_9fa48("492"), 'service outage'), stryMutAct_9fa48("493") ? [] : (stryCov_9fa48("493"), [stryMutAct_9fa48("494") ? "" : (stryCov_9fa48("494"), 'outage'), stryMutAct_9fa48("495") ? "" : (stryCov_9fa48("495"), 'down'), stryMutAct_9fa48("496") ? "" : (stryCov_9fa48("496"), 'unavailable'), stryMutAct_9fa48("497") ? "" : (stryCov_9fa48("497"), 'unreachable')])), textSignal(stryMutAct_9fa48("498") ? "" : (stryCov_9fa48("498"), 'data-loss'), 4, stryMutAct_9fa48("499") ? "" : (stryCov_9fa48("499"), 'data loss or corruption'), stryMutAct_9fa48("500") ? [] : (stryCov_9fa48("500"), [stryMutAct_9fa48("501") ? "" : (stryCov_9fa48("501"), 'data loss'), stryMutAct_9fa48("502") ? "" : (stryCov_9fa48("502"), 'lost data'), stryMutAct_9fa48("503") ? "" : (stryCov_9fa48("503"), 'data corruption'), stryMutAct_9fa48("504") ? "" : (stryCov_9fa48("504"), 'corrupted')])), textSignal(stryMutAct_9fa48("505") ? "" : (stryCov_9fa48("505"), 'crash'), 3, stryMutAct_9fa48("506") ? "" : (stryCov_9fa48("506"), 'crash'), stryMutAct_9fa48("507") ? [] : (stryCov_9fa48("507"), [stryMutAct_9fa48("508") ? "" : (stryCov_9fa48("508"), 'crash'), stryMutAct_9fa48("509") ? "" : (stryCov_9fa48("509"), 'crashes'), stryMutAct_9fa48("510") ? "" : (stryCov_9fa48("510"), 'crashing')])), textSignal(stryMutAct_9fa48("511") ? "" : (stryCov_9fa48("511"), 'blocking'), 2, stryMutAct_9fa48("512") ? "" : (stryCov_9fa48("512"), 'blocking failure'), stryMutAct_9fa48("513") ? [] : (stryCov_9fa48("513"), [stryMutAct_9fa48("514") ? "" : (stryCov_9fa48("514"), 'blocker'), stryMutAct_9fa48("515") ? "" : (stryCov_9fa48("515"), 'blocked'), stryMutAct_9fa48("516") ? "" : (stryCov_9fa48("516"), 'cannot'), stryMutAct_9fa48("517") ? "" : (stryCov_9fa48("517"), "can't"), stryMutAct_9fa48("518") ? "" : (stryCov_9fa48("518"), 'unable'), stryMutAct_9fa48("519") ? "" : (stryCov_9fa48("519"), 'fails'), stryMutAct_9fa48("520") ? "" : (stryCov_9fa48("520"), 'failing'), stryMutAct_9fa48("521") ? "" : (stryCov_9fa48("521"), 'failure'), stryMutAct_9fa48("522") ? "" : (stryCov_9fa48("522"), 'broken'), stryMutAct_9fa48("523") ? "" : (stryCov_9fa48("523"), 'regression')])), textSignal(stryMutAct_9fa48("524") ? "" : (stryCov_9fa48("524"), 'urgency'), 1, stryMutAct_9fa48("525") ? "" : (stryCov_9fa48("525"), 'explicit urgency'), stryMutAct_9fa48("526") ? [] : (stryCov_9fa48("526"), [stryMutAct_9fa48("527") ? "" : (stryCov_9fa48("527"), 'urgent'), stryMutAct_9fa48("528") ? "" : (stryCov_9fa48("528"), 'asap'), stryMutAct_9fa48("529") ? "" : (stryCov_9fa48("529"), 'immediately'), stryMutAct_9fa48("530") ? "" : (stryCov_9fa48("530"), 'emergency'), stryMutAct_9fa48("531") ? "" : (stryCov_9fa48("531"), 'deadline')])), textSignal(stryMutAct_9fa48("532") ? "" : (stryCov_9fa48("532"), 'production'), 1, stryMutAct_9fa48("533") ? "" : (stryCov_9fa48("533"), 'production or customer impact'), stryMutAct_9fa48("534") ? [] : (stryCov_9fa48("534"), [stryMutAct_9fa48("535") ? "" : (stryCov_9fa48("535"), 'production'), stryMutAct_9fa48("536") ? "" : (stryCov_9fa48("536"), 'customer'), stryMutAct_9fa48("537") ? "" : (stryCov_9fa48("537"), 'customers')]))]);
export const SECURITY_KEYWORDS: readonly string[] = stryMutAct_9fa48("538") ? [] : (stryCov_9fa48("538"), [stryMutAct_9fa48("539") ? "" : (stryCov_9fa48("539"), 'vulnerability'), stryMutAct_9fa48("540") ? "" : (stryCov_9fa48("540"), 'vulnerabilities'), stryMutAct_9fa48("541") ? "" : (stryCov_9fa48("541"), 'exploit'), stryMutAct_9fa48("542") ? "" : (stryCov_9fa48("542"), 'sql injection'), stryMutAct_9fa48("543") ? "" : (stryCov_9fa48("543"), 'xss'), stryMutAct_9fa48("544") ? "" : (stryCov_9fa48("544"), 'cross-site scripting'), stryMutAct_9fa48("545") ? "" : (stryCov_9fa48("545"), 'remote code execution'), stryMutAct_9fa48("546") ? "" : (stryCov_9fa48("546"), 'rce'), stryMutAct_9fa48("547") ? "" : (stryCov_9fa48("547"), 'data breach'), stryMutAct_9fa48("548") ? "" : (stryCov_9fa48("548"), 'security breach'), stryMutAct_9fa48("549") ? "" : (stryCov_9fa48("549"), 'credential leak'), stryMutAct_9fa48("550") ? "" : (stryCov_9fa48("550"), 'leaked credentials'), stryMutAct_9fa48("551") ? "" : (stryCov_9fa48("551"), 'leaked password'), stryMutAct_9fa48("552") ? "" : (stryCov_9fa48("552"), 'privilege escalation'), stryMutAct_9fa48("553") ? "" : (stryCov_9fa48("553"), 'authentication bypass'), stryMutAct_9fa48("554") ? "" : (stryCov_9fa48("554"), 'cve'), stryMutAct_9fa48("555") ? "" : (stryCov_9fa48("555"), 'malware'), stryMutAct_9fa48("556") ? "" : (stryCov_9fa48("556"), 'phishing'), stryMutAct_9fa48("557") ? "" : (stryCov_9fa48("557"), 'backdoor')]);
export const SECURITY_PATTERN = keywordPattern(SECURITY_KEYWORDS);
export const SECURITY_LABELS: ReadonlySet<string> = new Set(stryMutAct_9fa48("558") ? [] : (stryCov_9fa48("558"), [stryMutAct_9fa48("559") ? "" : (stryCov_9fa48("559"), 'security'), stryMutAct_9fa48("560") ? "" : (stryCov_9fa48("560"), 'security-incident'), stryMutAct_9fa48("561") ? "" : (stryCov_9fa48("561"), 'vulnerability'), stryMutAct_9fa48("562") ? "" : (stryCov_9fa48("562"), 'cve')]));
export const WORKAROUND_KEYWORDS: readonly string[] = stryMutAct_9fa48("563") ? [] : (stryCov_9fa48("563"), [stryMutAct_9fa48("564") ? "" : (stryCov_9fa48("564"), 'workaround'), stryMutAct_9fa48("565") ? "" : (stryCov_9fa48("565"), 'work around'), stryMutAct_9fa48("566") ? "" : (stryCov_9fa48("566"), 'mitigation'), stryMutAct_9fa48("567") ? "" : (stryCov_9fa48("567"), 'temporary fix')]);
export const WORKAROUND_PATTERN = keywordPattern(WORKAROUND_KEYWORDS);

/** A negation shortly before the match means the workaround does not exist. */
const NEGATION_PATTERN = stryMutAct_9fa48("570") ? /\b(?:no|not|without|never|cannot|can't|don't|doesn't|isn't|aren't|hasn't|haven't)\b[.!?\n]{0,40}$/i : stryMutAct_9fa48("569") ? /\b(?:no|not|without|never|cannot|can't|don't|doesn't|isn't|aren't|hasn't|haven't)\b[^.!?\n]$/i : stryMutAct_9fa48("568") ? /\b(?:no|not|without|never|cannot|can't|don't|doesn't|isn't|aren't|hasn't|haven't)\b[^.!?\n]{0,40}/i : (stryCov_9fa48("568", "569", "570"), /\b(?:no|not|without|never|cannot|can't|don't|doesn't|isn't|aren't|hasn't|haven't)\b[^.!?\n]{0,40}$/i);
function labelRule(weight: number, floor?: Priority): LabelRule {
  if (stryMutAct_9fa48("571")) {
    {}
  } else {
    stryCov_9fa48("571");
    return (stryMutAct_9fa48("574") ? floor !== undefined : stryMutAct_9fa48("573") ? false : stryMutAct_9fa48("572") ? true : (stryCov_9fa48("572", "573", "574"), floor === undefined)) ? stryMutAct_9fa48("575") ? {} : (stryCov_9fa48("575"), {
      weight
    }) : stryMutAct_9fa48("576") ? {} : (stryCov_9fa48("576"), {
      weight,
      floor
    });
  }
}

/** Known labels. Priority labels set a floor; the rest nudge the score. */
export const LABEL_RULES: ReadonlyMap<string, LabelRule> = new Map<string, LabelRule>(stryMutAct_9fa48("577") ? [] : (stryCov_9fa48("577"), [stryMutAct_9fa48("578") ? [] : (stryCov_9fa48("578"), [stryMutAct_9fa48("579") ? "" : (stryCov_9fa48("579"), 'p0'), labelRule(0, stryMutAct_9fa48("580") ? "" : (stryCov_9fa48("580"), 'critical'))]), stryMutAct_9fa48("581") ? [] : (stryCov_9fa48("581"), [stryMutAct_9fa48("582") ? "" : (stryCov_9fa48("582"), 'sev0'), labelRule(0, stryMutAct_9fa48("583") ? "" : (stryCov_9fa48("583"), 'critical'))]), stryMutAct_9fa48("584") ? [] : (stryCov_9fa48("584"), [stryMutAct_9fa48("585") ? "" : (stryCov_9fa48("585"), 'blocker'), labelRule(0, stryMutAct_9fa48("586") ? "" : (stryCov_9fa48("586"), 'critical'))]), stryMutAct_9fa48("587") ? [] : (stryCov_9fa48("587"), [stryMutAct_9fa48("588") ? "" : (stryCov_9fa48("588"), 'critical'), labelRule(0, stryMutAct_9fa48("589") ? "" : (stryCov_9fa48("589"), 'critical'))]), stryMutAct_9fa48("590") ? [] : (stryCov_9fa48("590"), [stryMutAct_9fa48("591") ? "" : (stryCov_9fa48("591"), 'p1'), labelRule(0, stryMutAct_9fa48("592") ? "" : (stryCov_9fa48("592"), 'high'))]), stryMutAct_9fa48("593") ? [] : (stryCov_9fa48("593"), [stryMutAct_9fa48("594") ? "" : (stryCov_9fa48("594"), 'sev1'), labelRule(0, stryMutAct_9fa48("595") ? "" : (stryCov_9fa48("595"), 'high'))]), stryMutAct_9fa48("596") ? [] : (stryCov_9fa48("596"), [stryMutAct_9fa48("597") ? "" : (stryCov_9fa48("597"), 'high'), labelRule(0, stryMutAct_9fa48("598") ? "" : (stryCov_9fa48("598"), 'high'))]), stryMutAct_9fa48("599") ? [] : (stryCov_9fa48("599"), [stryMutAct_9fa48("600") ? "" : (stryCov_9fa48("600"), 'p2'), labelRule(0, stryMutAct_9fa48("601") ? "" : (stryCov_9fa48("601"), 'medium'))]), stryMutAct_9fa48("602") ? [] : (stryCov_9fa48("602"), [stryMutAct_9fa48("603") ? "" : (stryCov_9fa48("603"), 'sev2'), labelRule(0, stryMutAct_9fa48("604") ? "" : (stryCov_9fa48("604"), 'medium'))]), stryMutAct_9fa48("605") ? [] : (stryCov_9fa48("605"), [stryMutAct_9fa48("606") ? "" : (stryCov_9fa48("606"), 'medium'), labelRule(0, stryMutAct_9fa48("607") ? "" : (stryCov_9fa48("607"), 'medium'))]), stryMutAct_9fa48("608") ? [] : (stryCov_9fa48("608"), [stryMutAct_9fa48("609") ? "" : (stryCov_9fa48("609"), 'regression'), labelRule(1)]), stryMutAct_9fa48("610") ? [] : (stryCov_9fa48("610"), [stryMutAct_9fa48("611") ? "" : (stryCov_9fa48("611"), 'bug'), labelRule(1)]), stryMutAct_9fa48("612") ? [] : (stryCov_9fa48("612"), [stryMutAct_9fa48("613") ? "" : (stryCov_9fa48("613"), 'production'), labelRule(1)]), stryMutAct_9fa48("614") ? [] : (stryCov_9fa48("614"), [stryMutAct_9fa48("615") ? "" : (stryCov_9fa48("615"), 'customer'), labelRule(1)]), stryMutAct_9fa48("616") ? [] : (stryCov_9fa48("616"), [stryMutAct_9fa48("617") ? "" : (stryCov_9fa48("617"), 'outage'), labelRule(1)]), stryMutAct_9fa48("618") ? [] : (stryCov_9fa48("618"), [stryMutAct_9fa48("619") ? "" : (stryCov_9fa48("619"), 'minor'), labelRule(stryMutAct_9fa48("620") ? +1 : (stryCov_9fa48("620"), -1))]), stryMutAct_9fa48("621") ? [] : (stryCov_9fa48("621"), [stryMutAct_9fa48("622") ? "" : (stryCov_9fa48("622"), 'cosmetic'), labelRule(stryMutAct_9fa48("623") ? +1 : (stryCov_9fa48("623"), -1))]), stryMutAct_9fa48("624") ? [] : (stryCov_9fa48("624"), [stryMutAct_9fa48("625") ? "" : (stryCov_9fa48("625"), 'typo'), labelRule(stryMutAct_9fa48("626") ? +1 : (stryCov_9fa48("626"), -1))]), stryMutAct_9fa48("627") ? [] : (stryCov_9fa48("627"), [stryMutAct_9fa48("628") ? "" : (stryCov_9fa48("628"), 'nit'), labelRule(stryMutAct_9fa48("629") ? +1 : (stryCov_9fa48("629"), -1))]), stryMutAct_9fa48("630") ? [] : (stryCov_9fa48("630"), [stryMutAct_9fa48("631") ? "" : (stryCov_9fa48("631"), 'low'), labelRule(stryMutAct_9fa48("632") ? +1 : (stryCov_9fa48("632"), -1))]), stryMutAct_9fa48("633") ? [] : (stryCov_9fa48("633"), [stryMutAct_9fa48("634") ? "" : (stryCov_9fa48("634"), 'p3'), labelRule(stryMutAct_9fa48("635") ? +1 : (stryCov_9fa48("635"), -1))]), stryMutAct_9fa48("636") ? [] : (stryCov_9fa48("636"), [stryMutAct_9fa48("637") ? "" : (stryCov_9fa48("637"), 'sev3'), labelRule(stryMutAct_9fa48("638") ? +1 : (stryCov_9fa48("638"), -1))]), stryMutAct_9fa48("639") ? [] : (stryCov_9fa48("639"), [stryMutAct_9fa48("640") ? "" : (stryCov_9fa48("640"), 'p4'), labelRule(stryMutAct_9fa48("641") ? +1 : (stryCov_9fa48("641"), -1))]), stryMutAct_9fa48("642") ? [] : (stryCov_9fa48("642"), [stryMutAct_9fa48("643") ? "" : (stryCov_9fa48("643"), 'question'), labelRule(stryMutAct_9fa48("644") ? +1 : (stryCov_9fa48("644"), -1))]), stryMutAct_9fa48("645") ? [] : (stryCov_9fa48("645"), [stryMutAct_9fa48("646") ? "" : (stryCov_9fa48("646"), 'support'), labelRule(stryMutAct_9fa48("647") ? +1 : (stryCov_9fa48("647"), -1))]), stryMutAct_9fa48("648") ? [] : (stryCov_9fa48("648"), [stryMutAct_9fa48("649") ? "" : (stryCov_9fa48("649"), 'docs'), labelRule(stryMutAct_9fa48("650") ? +1 : (stryCov_9fa48("650"), -1))]), stryMutAct_9fa48("651") ? [] : (stryCov_9fa48("651"), [stryMutAct_9fa48("652") ? "" : (stryCov_9fa48("652"), 'documentation'), labelRule(stryMutAct_9fa48("653") ? +1 : (stryCov_9fa48("653"), -1))]), stryMutAct_9fa48("654") ? [] : (stryCov_9fa48("654"), [stryMutAct_9fa48("655") ? "" : (stryCov_9fa48("655"), 'duplicate'), labelRule(stryMutAct_9fa48("656") ? +1 : (stryCov_9fa48("656"), -1))]), stryMutAct_9fa48("657") ? [] : (stryCov_9fa48("657"), [stryMutAct_9fa48("658") ? "" : (stryCov_9fa48("658"), 'wontfix'), labelRule(stryMutAct_9fa48("659") ? +1 : (stryCov_9fa48("659"), -1))])]));
export function labelRuleFor(label: string): LabelRule | undefined {
  if (stryMutAct_9fa48("660")) {
    {}
  } else {
    stryCov_9fa48("660");
    return LABEL_RULES.get(label);
  }
}
function normalizeHit(text: string): string {
  if (stryMutAct_9fa48("661")) {
    {}
  } else {
    stryCov_9fa48("661");
    return stryMutAct_9fa48("662") ? text.replace(/\s+/g, ' ').toUpperCase() : (stryCov_9fa48("662"), text.replace(stryMutAct_9fa48("664") ? /\S+/g : stryMutAct_9fa48("663") ? /\s/g : (stryCov_9fa48("663", "664"), /\s+/g), stryMutAct_9fa48("665") ? "" : (stryCov_9fa48("665"), ' ')).toLowerCase());
  }
}

/** Finds a keyword in the title, then the description. Reports the first hit only. */
export function findKeyword(issue: NormalizedIssue, pattern: RegExp): KeywordHit | null {
  if (stryMutAct_9fa48("666")) {
    {}
  } else {
    stryCov_9fa48("666");
    const inTitle = pattern.exec(issue.title);
    if (stryMutAct_9fa48("668") ? false : stryMutAct_9fa48("667") ? true : (stryCov_9fa48("667", "668"), inTitle)) return stryMutAct_9fa48("669") ? {} : (stryCov_9fa48("669"), {
      keyword: normalizeHit(inTitle[0]),
      where: stryMutAct_9fa48("670") ? "" : (stryCov_9fa48("670"), 'title')
    });
    const inDescription = pattern.exec(issue.description);
    if (stryMutAct_9fa48("672") ? false : stryMutAct_9fa48("671") ? true : (stryCov_9fa48("671", "672"), inDescription)) return stryMutAct_9fa48("673") ? {} : (stryCov_9fa48("673"), {
      keyword: normalizeHit(inDescription[0]),
      where: stryMutAct_9fa48("674") ? "" : (stryCov_9fa48("674"), 'description')
    });
    return null;
  }
}
export interface SecuritySignal {
  keyword: string;
  source: 'label' | KeywordLocation;
}

/** Security labels take precedence over security wording in the text. */
export function findSecuritySignal(issue: NormalizedIssue): SecuritySignal | null {
  if (stryMutAct_9fa48("675")) {
    {}
  } else {
    stryCov_9fa48("675");
    const label = issue.labels.find(stryMutAct_9fa48("676") ? () => undefined : (stryCov_9fa48("676"), candidate => SECURITY_LABELS.has(candidate)));
    if (stryMutAct_9fa48("679") ? label === undefined : stryMutAct_9fa48("678") ? false : stryMutAct_9fa48("677") ? true : (stryCov_9fa48("677", "678", "679"), label !== undefined)) return stryMutAct_9fa48("680") ? {} : (stryCov_9fa48("680"), {
      keyword: label,
      source: stryMutAct_9fa48("681") ? "" : (stryCov_9fa48("681"), 'label')
    });
    const hit = findKeyword(issue, SECURITY_PATTERN);
    return stryMutAct_9fa48("684") ? hit || {
      keyword: hit.keyword,
      source: hit.where
    } : stryMutAct_9fa48("683") ? false : stryMutAct_9fa48("682") ? true : (stryCov_9fa48("682", "683", "684"), hit && (stryMutAct_9fa48("685") ? {} : (stryCov_9fa48("685"), {
      keyword: hit.keyword,
      source: hit.where
    })));
  }
}

/**
 * Finds a usable workaround. A negated mention ("no workaround") in one field
 * does not hide a positive one in the other.
 */
export function findWorkaround(issue: NormalizedIssue): KeywordHit | null {
  if (stryMutAct_9fa48("686")) {
    {}
  } else {
    stryCov_9fa48("686");
    const fields: [KeywordLocation, string][] = stryMutAct_9fa48("687") ? [] : (stryCov_9fa48("687"), [stryMutAct_9fa48("688") ? [] : (stryCov_9fa48("688"), [stryMutAct_9fa48("689") ? "" : (stryCov_9fa48("689"), 'title'), issue.title]), stryMutAct_9fa48("690") ? [] : (stryCov_9fa48("690"), [stryMutAct_9fa48("691") ? "" : (stryCov_9fa48("691"), 'description'), issue.description])]);
    for (const [where, text] of fields) {
      if (stryMutAct_9fa48("692")) {
        {}
      } else {
        stryCov_9fa48("692");
        const match = WORKAROUND_PATTERN.exec(text);
        if (stryMutAct_9fa48("695") ? match || !NEGATION_PATTERN.test(text.slice(0, match.index)) : stryMutAct_9fa48("694") ? false : stryMutAct_9fa48("693") ? true : (stryCov_9fa48("693", "694", "695"), match && (stryMutAct_9fa48("696") ? NEGATION_PATTERN.test(text.slice(0, match.index)) : (stryCov_9fa48("696"), !NEGATION_PATTERN.test(stryMutAct_9fa48("697") ? text : (stryCov_9fa48("697"), text.slice(0, match.index))))))) {
          if (stryMutAct_9fa48("698")) {
            {}
          } else {
            stryCov_9fa48("698");
            return stryMutAct_9fa48("699") ? {} : (stryCov_9fa48("699"), {
              keyword: normalizeHit(match[0]),
              where
            });
          }
        }
      }
    }
    return null;
  }
}