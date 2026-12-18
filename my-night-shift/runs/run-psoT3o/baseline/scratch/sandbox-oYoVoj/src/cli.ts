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
import { TriageError } from './errors.js';
import { resolveOptions, triageIssue } from './triage.js';
import { PRIORITIES, priorityRank, type IssueInput, type Priority, type TriageOptions, type TriageResult } from './types.js';
export const EXIT_OK = 0;
/** At least one issue was invalid; the valid ones were still reported. */
export const EXIT_INVALID_ISSUES = 1;
/** Bad arguments, unreadable file, or malformed JSON. */
export const EXIT_USAGE = 2;
export interface CliIo {
  readFile(path: string): string;
  stdout(text: string): void;
  stderr(text: string): void;
}
export interface CliOptions {
  path: string;
  format: 'text' | 'json';
  now?: string;
  staleDays?: number;
}

/** Bad command line or input file; the message is meant for the user. */
export class CliUsageError extends Error {
  constructor(message: string) {
    if (stryMutAct_9fa48("6")) {
      {}
    } else {
      stryCov_9fa48("6");
      super(message);
      this.name = stryMutAct_9fa48("7") ? "" : (stryCov_9fa48("7"), 'CliUsageError');
    }
  }
}
export const USAGE = stryMutAct_9fa48("8") ? `` : (stryCov_9fa48("8"), `Usage: issue-triage <issues.json> [options]

Reads a JSON file of issues (an array, or an object with an "issues" array),
prints a suggested priority for each, most urgent first.

Options:
  --format <text|json>  Output format (default: text)
  --now <iso-date>      Reference time for age rules (default: current time)
  --stale-days <n>      Days before an open issue counts as stale (default: 90)
  -h, --help            Show this help

Exit codes: 0 all issues triaged; 1 some issues were invalid; 2 usage or input file error.
`);
function messageOf(error: unknown): string {
  if (stryMutAct_9fa48("9")) {
    {}
  } else {
    stryCov_9fa48("9");
    return error instanceof Error ? error.message : String(error);
  }
}

/**
 * Parses the command line.
 *
 * @returns the options, or `'help'` when help was requested.
 * @throws {CliUsageError}
 */
export function parseArgs(argv: readonly string[]): CliOptions | 'help' {
  if (stryMutAct_9fa48("10")) {
    {}
  } else {
    stryCov_9fa48("10");
    let path: string | undefined;
    let format: 'text' | 'json' = stryMutAct_9fa48("11") ? "" : (stryCov_9fa48("11"), 'text');
    let now: string | undefined;
    let staleDays: number | undefined;
    for (let index = 0; stryMutAct_9fa48("14") ? index >= argv.length : stryMutAct_9fa48("13") ? index <= argv.length : stryMutAct_9fa48("12") ? false : (stryCov_9fa48("12", "13", "14"), index < argv.length); stryMutAct_9fa48("15") ? index -= 1 : (stryCov_9fa48("15"), index += 1)) {
      if (stryMutAct_9fa48("16")) {
        {}
      } else {
        stryCov_9fa48("16");
        let arg = argv[index] as string;
        if (stryMutAct_9fa48("19") ? arg === '-h' && arg === '--help' : stryMutAct_9fa48("18") ? false : stryMutAct_9fa48("17") ? true : (stryCov_9fa48("17", "18", "19"), (stryMutAct_9fa48("21") ? arg !== '-h' : stryMutAct_9fa48("20") ? false : (stryCov_9fa48("20", "21"), arg === (stryMutAct_9fa48("22") ? "" : (stryCov_9fa48("22"), '-h')))) || (stryMutAct_9fa48("24") ? arg !== '--help' : stryMutAct_9fa48("23") ? false : (stryCov_9fa48("23", "24"), arg === (stryMutAct_9fa48("25") ? "" : (stryCov_9fa48("25"), '--help')))))) return stryMutAct_9fa48("26") ? "" : (stryCov_9fa48("26"), 'help');
        if (stryMutAct_9fa48("29") ? false : stryMutAct_9fa48("28") ? true : stryMutAct_9fa48("27") ? arg.startsWith('--') : (stryCov_9fa48("27", "28", "29"), !(stryMutAct_9fa48("30") ? arg.endsWith('--') : (stryCov_9fa48("30"), arg.startsWith(stryMutAct_9fa48("31") ? "" : (stryCov_9fa48("31"), '--')))))) {
          if (stryMutAct_9fa48("32")) {
            {}
          } else {
            stryCov_9fa48("32");
            if (stryMutAct_9fa48("35") ? path === undefined : stryMutAct_9fa48("34") ? false : stryMutAct_9fa48("33") ? true : (stryCov_9fa48("33", "34", "35"), path !== undefined)) throw new CliUsageError(stryMutAct_9fa48("37") ? `` : (stryCov_9fa48("37"), `Unexpected extra argument "${arg}".`));
            path = arg;
            continue;
          }
        }
        let value: string | undefined;
        const equals = arg.indexOf(stryMutAct_9fa48("38") ? "" : (stryCov_9fa48("38"), '='));
        if (stryMutAct_9fa48("41") ? equals === -1 : stryMutAct_9fa48("40") ? false : stryMutAct_9fa48("39") ? true : (stryCov_9fa48("39", "40", "41"), equals !== (stryMutAct_9fa48("42") ? +1 : (stryCov_9fa48("42"), -1)))) {
          if (stryMutAct_9fa48("43")) {
            {}
          } else {
            stryCov_9fa48("43");
            value = stryMutAct_9fa48("44") ? arg : (stryCov_9fa48("44"), arg.slice(stryMutAct_9fa48("45") ? equals - 1 : (stryCov_9fa48("45"), equals + 1)));
            arg = stryMutAct_9fa48("46") ? arg : (stryCov_9fa48("46"), arg.slice(0, equals));
          }
        } else {
          if (stryMutAct_9fa48("47")) {
            {}
          } else {
            stryCov_9fa48("47");
            value = argv[stryMutAct_9fa48("48") ? index - 1 : (stryCov_9fa48("48"), index + 1)];
            stryMutAct_9fa48("49") ? index -= 1 : (stryCov_9fa48("49"), index += 1);
          }
        }
        if (stryMutAct_9fa48("52") ? value !== undefined : stryMutAct_9fa48("51") ? false : stryMutAct_9fa48("50") ? true : (stryCov_9fa48("50", "51", "52"), value === undefined)) throw new CliUsageError(stryMutAct_9fa48("54") ? `` : (stryCov_9fa48("54"), `Option ${arg} needs a value.`));
        switch (arg) {
          case stryMutAct_9fa48("56") ? "" : (stryCov_9fa48("56"), '--format'):
            if (stryMutAct_9fa48("55")) {} else {
              stryCov_9fa48("55");
              if (stryMutAct_9fa48("59") ? value !== 'text' || value !== 'json' : stryMutAct_9fa48("58") ? false : stryMutAct_9fa48("57") ? true : (stryCov_9fa48("57", "58", "59"), (stryMutAct_9fa48("61") ? value === 'text' : stryMutAct_9fa48("60") ? true : (stryCov_9fa48("60", "61"), value !== (stryMutAct_9fa48("62") ? "" : (stryCov_9fa48("62"), 'text')))) && (stryMutAct_9fa48("64") ? value === 'json' : stryMutAct_9fa48("63") ? true : (stryCov_9fa48("63", "64"), value !== (stryMutAct_9fa48("65") ? "" : (stryCov_9fa48("65"), 'json')))))) {
                if (stryMutAct_9fa48("66")) {
                  {}
                } else {
                  stryCov_9fa48("66");
                  throw new CliUsageError(stryMutAct_9fa48("68") ? `` : (stryCov_9fa48("68"), `--format must be "text" or "json", got "${value}".`));
                }
              }
              format = value;
              break;
            }
          case stryMutAct_9fa48("70") ? "" : (stryCov_9fa48("70"), '--now'):
            if (stryMutAct_9fa48("69")) {} else {
              stryCov_9fa48("69");
              now = value;
              break;
            }
          case stryMutAct_9fa48("72") ? "" : (stryCov_9fa48("72"), '--stale-days'):
            if (stryMutAct_9fa48("71")) {} else {
              stryCov_9fa48("71");
              {
                if (stryMutAct_9fa48("73")) {
                  {}
                } else {
                  stryCov_9fa48("73");
                  const parsed = Number(value);
                  if (stryMutAct_9fa48("76") ? (value.trim() === '' || !Number.isFinite(parsed)) && parsed < 0 : stryMutAct_9fa48("75") ? false : stryMutAct_9fa48("74") ? true : (stryCov_9fa48("74", "75", "76"), (stryMutAct_9fa48("78") ? value.trim() === '' && !Number.isFinite(parsed) : stryMutAct_9fa48("77") ? false : (stryCov_9fa48("77", "78"), (stryMutAct_9fa48("80") ? value.trim() !== '' : stryMutAct_9fa48("79") ? false : (stryCov_9fa48("79", "80"), (stryMutAct_9fa48("81") ? value : (stryCov_9fa48("81"), value.trim())) === (stryMutAct_9fa48("82") ? "Stryker was here!" : (stryCov_9fa48("82"), '')))) || (stryMutAct_9fa48("83") ? Number.isFinite(parsed) : (stryCov_9fa48("83"), !Number.isFinite(parsed))))) || (stryMutAct_9fa48("86") ? parsed >= 0 : stryMutAct_9fa48("85") ? parsed <= 0 : stryMutAct_9fa48("84") ? false : (stryCov_9fa48("84", "85", "86"), parsed < 0)))) {
                    if (stryMutAct_9fa48("87")) {
                      {}
                    } else {
                      stryCov_9fa48("87");
                      throw new CliUsageError(stryMutAct_9fa48("89") ? `` : (stryCov_9fa48("89"), `--stale-days must be a number of days that is zero or more, got "${value}".`));
                    }
                  }
                  staleDays = parsed;
                  break;
                }
              }
            }
          default:
            if (stryMutAct_9fa48("90")) {} else {
              stryCov_9fa48("90");
              throw new CliUsageError(stryMutAct_9fa48("92") ? `` : (stryCov_9fa48("92"), `Unknown option ${arg}.`));
            }
        }
      }
    }
    if (stryMutAct_9fa48("95") ? path !== undefined : stryMutAct_9fa48("94") ? false : stryMutAct_9fa48("93") ? true : (stryCov_9fa48("93", "94", "95"), path === undefined)) throw new CliUsageError(stryMutAct_9fa48("97") ? "" : (stryCov_9fa48("97"), 'Missing path to the issues JSON file.'));
    return stryMutAct_9fa48("98") ? {} : (stryCov_9fa48("98"), {
      path,
      format,
      now,
      staleDays
    });
  }
}

/**
 * Reads the issue list out of a JSON document: a top-level array, or an object
 * with an `issues` array.
 *
 * @throws {CliUsageError} when the text is not JSON of that shape.
 */
export function parseIssuesDocument(text: string): unknown[] {
  if (stryMutAct_9fa48("99")) {
    {}
  } else {
    stryCov_9fa48("99");
    let parsed: unknown;
    try {
      if (stryMutAct_9fa48("100")) {
        {}
      } else {
        stryCov_9fa48("100");
        parsed = JSON.parse(text.replace(stryMutAct_9fa48("101") ? /\uFEFF/ : (stryCov_9fa48("101"), /^\uFEFF/), stryMutAct_9fa48("102") ? "Stryker was here!" : (stryCov_9fa48("102"), '')));
      }
    } catch (error) {
      if (stryMutAct_9fa48("103")) {
        {}
      } else {
        stryCov_9fa48("103");
        throw new CliUsageError(stryMutAct_9fa48("105") ? `` : (stryCov_9fa48("105"), `Input is not valid JSON: ${messageOf(error)}`));
      }
    }
    if (stryMutAct_9fa48("107") ? false : stryMutAct_9fa48("106") ? true : (stryCov_9fa48("106", "107"), Array.isArray(parsed))) return parsed;
    const nested = (stryMutAct_9fa48("110") ? typeof parsed === 'object' || parsed !== null : stryMutAct_9fa48("109") ? false : stryMutAct_9fa48("108") ? true : (stryCov_9fa48("108", "109", "110"), (stryMutAct_9fa48("112") ? typeof parsed !== 'object' : stryMutAct_9fa48("111") ? true : (stryCov_9fa48("111", "112"), typeof parsed === (stryMutAct_9fa48("113") ? "" : (stryCov_9fa48("113"), 'object')))) && (stryMutAct_9fa48("115") ? parsed === null : stryMutAct_9fa48("114") ? true : (stryCov_9fa48("114", "115"), parsed !== null)))) ? (parsed as Record<string, unknown>).issues : undefined;
    if (stryMutAct_9fa48("118") ? false : stryMutAct_9fa48("117") ? true : stryMutAct_9fa48("116") ? Array.isArray(nested) : (stryCov_9fa48("116", "117", "118"), !Array.isArray(nested))) {
      if (stryMutAct_9fa48("119")) {
        {}
      } else {
        stryCov_9fa48("119");
        throw new CliUsageError(stryMutAct_9fa48("121") ? "" : (stryCov_9fa48("121"), 'Expected a JSON array of issues, or an object with an "issues" array.'));
      }
    }
    return nested;
  }
}
export interface TriagedIssue extends TriageResult {
  /** Zero-based position in the input file. */
  index: number;
  title: string;
}
export interface FailedIssue {
  index: number;
  title: string;
  error: string;
}
function readTitle(raw: unknown): string {
  if (stryMutAct_9fa48("122")) {
    {}
  } else {
    stryCov_9fa48("122");
    if (stryMutAct_9fa48("125") ? typeof raw === 'object' && raw !== null || !Array.isArray(raw) : stryMutAct_9fa48("124") ? false : stryMutAct_9fa48("123") ? true : (stryCov_9fa48("123", "124", "125"), (stryMutAct_9fa48("127") ? typeof raw === 'object' || raw !== null : stryMutAct_9fa48("126") ? true : (stryCov_9fa48("126", "127"), (stryMutAct_9fa48("129") ? typeof raw !== 'object' : stryMutAct_9fa48("128") ? true : (stryCov_9fa48("128", "129"), typeof raw === (stryMutAct_9fa48("130") ? "" : (stryCov_9fa48("130"), 'object')))) && (stryMutAct_9fa48("132") ? raw === null : stryMutAct_9fa48("131") ? true : (stryCov_9fa48("131", "132"), raw !== null)))) && (stryMutAct_9fa48("133") ? Array.isArray(raw) : (stryCov_9fa48("133"), !Array.isArray(raw))))) {
      if (stryMutAct_9fa48("134")) {
        {}
      } else {
        stryCov_9fa48("134");
        const title = (raw as Record<string, unknown>).title;
        if (stryMutAct_9fa48("137") ? typeof title !== 'string' : stryMutAct_9fa48("136") ? false : stryMutAct_9fa48("135") ? true : (stryCov_9fa48("135", "136", "137"), typeof title === (stryMutAct_9fa48("138") ? "" : (stryCov_9fa48("138"), 'string')))) return stryMutAct_9fa48("139") ? title : (stryCov_9fa48("139"), title.trim());
      }
    }
    return stryMutAct_9fa48("140") ? "Stryker was here!" : (stryCov_9fa48("140"), '');
  }
}
function plural(count: number, noun: string): string {
  if (stryMutAct_9fa48("141")) {
    {}
  } else {
    stryCov_9fa48("141");
    return stryMutAct_9fa48("142") ? `` : (stryCov_9fa48("142"), `${count} ${noun}${(stryMutAct_9fa48("145") ? count !== 1 : stryMutAct_9fa48("144") ? false : stryMutAct_9fa48("143") ? true : (stryCov_9fa48("143", "144", "145"), count === 1)) ? stryMutAct_9fa48("146") ? "Stryker was here!" : (stryCov_9fa48("146"), '') : stryMutAct_9fa48("147") ? "" : (stryCov_9fa48("147"), 's')}`);
  }
}

/** Table ordered by priority, most urgent first; the header summarises the counts. */
export function formatReport(issues: readonly TriagedIssue[]): string {
  if (stryMutAct_9fa48("148")) {
    {}
  } else {
    stryCov_9fa48("148");
    if (stryMutAct_9fa48("151") ? issues.length !== 0 : stryMutAct_9fa48("150") ? false : stryMutAct_9fa48("149") ? true : (stryCov_9fa48("149", "150", "151"), issues.length === 0)) return stryMutAct_9fa48("152") ? "" : (stryCov_9fa48("152"), 'No issues to triage.\n');
    const counts = new Map<Priority, number>();
    for (const issue of issues) counts.set(issue.priority, stryMutAct_9fa48("154") ? (counts.get(issue.priority) ?? 0) - 1 : (stryCov_9fa48("154"), (stryMutAct_9fa48("155") ? counts.get(issue.priority) && 0 : (stryCov_9fa48("155"), counts.get(issue.priority) ?? 0)) + 1));
    const breakdown = stryMutAct_9fa48("157") ? [...PRIORITIES].filter(priority => (counts.get(priority) ?? 0) > 0).map(priority => `${priority} ${counts.get(priority)}`).join(', ') : stryMutAct_9fa48("156") ? [...PRIORITIES].reverse().map(priority => `${priority} ${counts.get(priority)}`).join(', ') : (stryCov_9fa48("156", "157"), (stryMutAct_9fa48("158") ? [] : (stryCov_9fa48("158"), [...PRIORITIES])).reverse().filter(stryMutAct_9fa48("159") ? () => undefined : (stryCov_9fa48("159"), priority => stryMutAct_9fa48("163") ? (counts.get(priority) ?? 0) <= 0 : stryMutAct_9fa48("162") ? (counts.get(priority) ?? 0) >= 0 : stryMutAct_9fa48("161") ? false : stryMutAct_9fa48("160") ? true : (stryCov_9fa48("160", "161", "162", "163"), (stryMutAct_9fa48("164") ? counts.get(priority) && 0 : (stryCov_9fa48("164"), counts.get(priority) ?? 0)) > 0))).map(stryMutAct_9fa48("165") ? () => undefined : (stryCov_9fa48("165"), priority => stryMutAct_9fa48("166") ? `` : (stryCov_9fa48("166"), `${priority} ${counts.get(priority)}`))).join(stryMutAct_9fa48("167") ? "" : (stryCov_9fa48("167"), ', ')));
    const lines = stryMutAct_9fa48("168") ? [] : (stryCov_9fa48("168"), [stryMutAct_9fa48("169") ? `` : (stryCov_9fa48("169"), `Triaged ${plural(issues.length, stryMutAct_9fa48("170") ? "" : (stryCov_9fa48("170"), 'issue'))} (${breakdown}).`), stryMutAct_9fa48("171") ? "Stryker was here!" : (stryCov_9fa48("171"), '')]);
    for (const issue of issues) {
      if (stryMutAct_9fa48("172")) {
        {}
      } else {
        stryCov_9fa48("172");
        lines.push(stryMutAct_9fa48("174") ? `` : (stryCov_9fa48("174"), `#${stryMutAct_9fa48("175") ? issue.index - 1 : (stryCov_9fa48("175"), issue.index + 1)} [${stryMutAct_9fa48("176") ? issue.priority.toLowerCase() : (stryCov_9fa48("176"), issue.priority.toUpperCase())}] score ${issue.score}, open ${plural(issue.ageDays, stryMutAct_9fa48("177") ? "" : (stryCov_9fa48("177"), 'day'))} - ${issue.title}`));
        lines.push(stryMutAct_9fa48("179") ? `` : (stryCov_9fa48("179"), `   ${issue.explanation}`));
      }
    }
    return stryMutAct_9fa48("180") ? `` : (stryCov_9fa48("180"), `${lines.join(stryMutAct_9fa48("181") ? "" : (stryCov_9fa48("181"), '\n'))}\n`);
  }
}
function formatFailures(failures: readonly FailedIssue[]): string {
  if (stryMutAct_9fa48("182")) {
    {}
  } else {
    stryCov_9fa48("182");
    const lines = failures.map(failure => {
      if (stryMutAct_9fa48("183")) {
        {}
      } else {
        stryCov_9fa48("183");
        const title = (stryMutAct_9fa48("186") ? failure.title !== '' : stryMutAct_9fa48("185") ? false : stryMutAct_9fa48("184") ? true : (stryCov_9fa48("184", "185", "186"), failure.title === (stryMutAct_9fa48("187") ? "Stryker was here!" : (stryCov_9fa48("187"), '')))) ? stryMutAct_9fa48("188") ? "Stryker was here!" : (stryCov_9fa48("188"), '') : stryMutAct_9fa48("189") ? `` : (stryCov_9fa48("189"), ` "${failure.title}"`);
        return stryMutAct_9fa48("190") ? `` : (stryCov_9fa48("190"), `Issue #${stryMutAct_9fa48("191") ? failure.index - 1 : (stryCov_9fa48("191"), failure.index + 1)}${title}: ${failure.error}`);
      }
    });
    lines.push(stryMutAct_9fa48("193") ? `` : (stryCov_9fa48("193"), `${plural(failures.length, stryMutAct_9fa48("194") ? "" : (stryCov_9fa48("194"), 'issue'))} could not be triaged.`));
    return stryMutAct_9fa48("195") ? `` : (stryCov_9fa48("195"), `${lines.join(stryMutAct_9fa48("196") ? "" : (stryCov_9fa48("196"), '\n'))}\n`);
  }
}

/**
 * Runs the command line against the given I/O and returns the exit code.
 * Invalid issues do not stop the run; they are reported on stderr.
 */
export function runCli(argv: readonly string[], io: CliIo): number {
  if (stryMutAct_9fa48("197")) {
    {}
  } else {
    stryCov_9fa48("197");
    let options: CliOptions | 'help';
    try {
      if (stryMutAct_9fa48("198")) {
        {}
      } else {
        stryCov_9fa48("198");
        options = parseArgs(argv);
      }
    } catch (error) {
      if (stryMutAct_9fa48("199")) {
        {}
      } else {
        stryCov_9fa48("199");
        io.stderr(stryMutAct_9fa48("201") ? `` : (stryCov_9fa48("201"), `${messageOf(error)}\n\n${USAGE}`));
        return EXIT_USAGE;
      }
    }
    if (stryMutAct_9fa48("204") ? options !== 'help' : stryMutAct_9fa48("203") ? false : stryMutAct_9fa48("202") ? true : (stryCov_9fa48("202", "203", "204"), options === (stryMutAct_9fa48("205") ? "" : (stryCov_9fa48("205"), 'help')))) {
      if (stryMutAct_9fa48("206")) {
        {}
      } else {
        stryCov_9fa48("206");
        if (stryMutAct_9fa48("207")) {
          ;
        } else {
          stryCov_9fa48("207");
          io.stdout(USAGE);
        }
        return EXIT_OK;
      }
    }
    let issues: unknown[];
    let triageOptions: TriageOptions;
    try {
      if (stryMutAct_9fa48("208")) {
        {}
      } else {
        stryCov_9fa48("208");
        issues = parseIssuesDocument(io.readFile(options.path));
        triageOptions = resolveOptions(stryMutAct_9fa48("209") ? {} : (stryCov_9fa48("209"), {
          now: options.now,
          staleDays: options.staleDays
        }));
      }
    } catch (error) {
      if (stryMutAct_9fa48("210")) {
        {}
      } else {
        stryCov_9fa48("210");
        io.stderr(stryMutAct_9fa48("212") ? `` : (stryCov_9fa48("212"), `${messageOf(error)}\n`));
        return EXIT_USAGE;
      }
    }
    const triaged: TriagedIssue[] = stryMutAct_9fa48("213") ? ["Stryker was here"] : (stryCov_9fa48("213"), []);
    const failures: FailedIssue[] = stryMutAct_9fa48("214") ? ["Stryker was here"] : (stryCov_9fa48("214"), []);
    if (stryMutAct_9fa48("215")) {
      ;
    } else {
      stryCov_9fa48("215");
      issues.forEach((raw, index) => {
        if (stryMutAct_9fa48("216")) {
          {}
        } else {
          stryCov_9fa48("216");
          try {
            if (stryMutAct_9fa48("217")) {
              {}
            } else {
              stryCov_9fa48("217");
              const result = triageIssue(raw as IssueInput, triageOptions);
              triaged.push(stryMutAct_9fa48("219") ? {} : (stryCov_9fa48("219"), {
                index,
                title: readTitle(raw),
                ...result
              }));
            }
          } catch (error) {
            if (stryMutAct_9fa48("220")) {
              {}
            } else {
              stryCov_9fa48("220");
              if (stryMutAct_9fa48("223") ? false : stryMutAct_9fa48("222") ? true : stryMutAct_9fa48("221") ? error instanceof TriageError : (stryCov_9fa48("221", "222", "223"), !(error instanceof TriageError))) throw error;
              failures.push(stryMutAct_9fa48("225") ? {} : (stryCov_9fa48("225"), {
                index,
                title: readTitle(raw),
                error: error.message
              }));
            }
          }
        }
      });
    }
    stryMutAct_9fa48("227") ? triaged : (stryCov_9fa48("227"), triaged.sort(stryMutAct_9fa48("228") ? () => undefined : (stryCov_9fa48("228"), (a, b) => stryMutAct_9fa48("231") ? (priorityRank(b.priority) - priorityRank(a.priority) || b.score - a.score) && a.index - b.index : stryMutAct_9fa48("230") ? false : stryMutAct_9fa48("229") ? true : (stryCov_9fa48("229", "230", "231"), (stryMutAct_9fa48("233") ? priorityRank(b.priority) - priorityRank(a.priority) && b.score - a.score : stryMutAct_9fa48("232") ? false : (stryCov_9fa48("232", "233"), (stryMutAct_9fa48("234") ? priorityRank(b.priority) + priorityRank(a.priority) : (stryCov_9fa48("234"), priorityRank(b.priority) - priorityRank(a.priority))) || (stryMutAct_9fa48("235") ? b.score + a.score : (stryCov_9fa48("235"), b.score - a.score)))) || (stryMutAct_9fa48("236") ? a.index + b.index : (stryCov_9fa48("236"), a.index - b.index))))));
    if (stryMutAct_9fa48("239") ? options.format !== 'json' : stryMutAct_9fa48("238") ? false : stryMutAct_9fa48("237") ? true : (stryCov_9fa48("237", "238", "239"), options.format === (stryMutAct_9fa48("240") ? "" : (stryCov_9fa48("240"), 'json')))) {
      if (stryMutAct_9fa48("241")) {
        {}
      } else {
        stryCov_9fa48("241");
        io.stdout(stryMutAct_9fa48("243") ? `` : (stryCov_9fa48("243"), `${JSON.stringify(stryMutAct_9fa48("244") ? {} : (stryCov_9fa48("244"), {
          issues: triaged,
          errors: failures
        }), null, 2)}\n`));
      }
    } else {
      if (stryMutAct_9fa48("245")) {
        {}
      } else {
        stryCov_9fa48("245");
        if (stryMutAct_9fa48("246")) {
          ;
        } else {
          stryCov_9fa48("246");
          io.stdout(formatReport(triaged));
        }
      }
    }
    if (stryMutAct_9fa48("250") ? failures.length <= 0 : stryMutAct_9fa48("249") ? failures.length >= 0 : stryMutAct_9fa48("248") ? false : stryMutAct_9fa48("247") ? true : (stryCov_9fa48("247", "248", "249", "250"), failures.length > 0)) {
      if (stryMutAct_9fa48("251")) {
        {}
      } else {
        stryCov_9fa48("251");
        if (stryMutAct_9fa48("252")) {
          ;
        } else {
          stryCov_9fa48("252");
          io.stderr(formatFailures(failures));
        }
        return EXIT_INVALID_ISSUES;
      }
    }
    return EXIT_OK;
  }
}