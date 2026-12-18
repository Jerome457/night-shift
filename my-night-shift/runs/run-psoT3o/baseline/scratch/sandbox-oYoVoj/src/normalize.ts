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
import { ageInDays, parseIsoDate } from './dates.js';
import { TriageError } from './errors.js';
import type { NormalizedIssue } from './types.js';

/**
 * Validates and cleans an untrusted issue value.
 *
 * @param now reference time; `createdAt` must not be later than this.
 * @throws {TriageError} with a code naming the offending field.
 */
export function normalizeIssue(input: unknown, now: Date): NormalizedIssue {
  if (stryMutAct_9fa48("378")) {
    {}
  } else {
    stryCov_9fa48("378");
    if (stryMutAct_9fa48("381") ? (typeof input !== 'object' || input === null) && Array.isArray(input) : stryMutAct_9fa48("380") ? false : stryMutAct_9fa48("379") ? true : (stryCov_9fa48("379", "380", "381"), (stryMutAct_9fa48("383") ? typeof input !== 'object' && input === null : stryMutAct_9fa48("382") ? false : (stryCov_9fa48("382", "383"), (stryMutAct_9fa48("385") ? typeof input === 'object' : stryMutAct_9fa48("384") ? false : (stryCov_9fa48("384", "385"), typeof input !== (stryMutAct_9fa48("386") ? "" : (stryCov_9fa48("386"), 'object')))) || (stryMutAct_9fa48("388") ? input !== null : stryMutAct_9fa48("387") ? false : (stryCov_9fa48("387", "388"), input === null)))) || Array.isArray(input))) {
      if (stryMutAct_9fa48("389")) {
        {}
      } else {
        stryCov_9fa48("389");
        throw new TriageError(stryMutAct_9fa48("391") ? "" : (stryCov_9fa48("391"), 'INVALID_ISSUE'), stryMutAct_9fa48("392") ? "" : (stryCov_9fa48("392"), 'Issue must be an object.'));
      }
    }
    const {
      title,
      description,
      labels,
      createdAt
    } = input as Record<string, unknown>;
    if (stryMutAct_9fa48("395") ? typeof title !== 'string' && title.trim() === '' : stryMutAct_9fa48("394") ? false : stryMutAct_9fa48("393") ? true : (stryCov_9fa48("393", "394", "395"), (stryMutAct_9fa48("397") ? typeof title === 'string' : stryMutAct_9fa48("396") ? false : (stryCov_9fa48("396", "397"), typeof title !== (stryMutAct_9fa48("398") ? "" : (stryCov_9fa48("398"), 'string')))) || (stryMutAct_9fa48("400") ? title.trim() !== '' : stryMutAct_9fa48("399") ? false : (stryCov_9fa48("399", "400"), (stryMutAct_9fa48("401") ? title : (stryCov_9fa48("401"), title.trim())) === (stryMutAct_9fa48("402") ? "Stryker was here!" : (stryCov_9fa48("402"), '')))))) {
      if (stryMutAct_9fa48("403")) {
        {}
      } else {
        stryCov_9fa48("403");
        throw new TriageError(stryMutAct_9fa48("405") ? "" : (stryCov_9fa48("405"), 'INVALID_TITLE'), stryMutAct_9fa48("406") ? "" : (stryCov_9fa48("406"), 'Issue title must be a non-empty string.'));
      }
    }
    let normalizedDescription = stryMutAct_9fa48("407") ? "Stryker was here!" : (stryCov_9fa48("407"), '');
    if (stryMutAct_9fa48("410") ? description !== undefined || description !== null : stryMutAct_9fa48("409") ? false : stryMutAct_9fa48("408") ? true : (stryCov_9fa48("408", "409", "410"), (stryMutAct_9fa48("412") ? description === undefined : stryMutAct_9fa48("411") ? true : (stryCov_9fa48("411", "412"), description !== undefined)) && (stryMutAct_9fa48("414") ? description === null : stryMutAct_9fa48("413") ? true : (stryCov_9fa48("413", "414"), description !== null)))) {
      if (stryMutAct_9fa48("415")) {
        {}
      } else {
        stryCov_9fa48("415");
        if (stryMutAct_9fa48("418") ? typeof description === 'string' : stryMutAct_9fa48("417") ? false : stryMutAct_9fa48("416") ? true : (stryCov_9fa48("416", "417", "418"), typeof description !== (stryMutAct_9fa48("419") ? "" : (stryCov_9fa48("419"), 'string')))) {
          if (stryMutAct_9fa48("420")) {
            {}
          } else {
            stryCov_9fa48("420");
            throw new TriageError(stryMutAct_9fa48("422") ? "" : (stryCov_9fa48("422"), 'INVALID_DESCRIPTION'), stryMutAct_9fa48("423") ? "" : (stryCov_9fa48("423"), 'Issue description must be a string.'));
          }
        }
        normalizedDescription = stryMutAct_9fa48("424") ? description : (stryCov_9fa48("424"), description.trim());
      }
    }
    let normalizedLabels: string[] = stryMutAct_9fa48("425") ? ["Stryker was here"] : (stryCov_9fa48("425"), []);
    if (stryMutAct_9fa48("428") ? labels !== undefined || labels !== null : stryMutAct_9fa48("427") ? false : stryMutAct_9fa48("426") ? true : (stryCov_9fa48("426", "427", "428"), (stryMutAct_9fa48("430") ? labels === undefined : stryMutAct_9fa48("429") ? true : (stryCov_9fa48("429", "430"), labels !== undefined)) && (stryMutAct_9fa48("432") ? labels === null : stryMutAct_9fa48("431") ? true : (stryCov_9fa48("431", "432"), labels !== null)))) {
      if (stryMutAct_9fa48("433")) {
        {}
      } else {
        stryCov_9fa48("433");
        if (stryMutAct_9fa48("436") ? false : stryMutAct_9fa48("435") ? true : stryMutAct_9fa48("434") ? Array.isArray(labels) : (stryCov_9fa48("434", "435", "436"), !Array.isArray(labels))) {
          if (stryMutAct_9fa48("437")) {
            {}
          } else {
            stryCov_9fa48("437");
            throw new TriageError(stryMutAct_9fa48("439") ? "" : (stryCov_9fa48("439"), 'INVALID_LABELS'), stryMutAct_9fa48("440") ? "" : (stryCov_9fa48("440"), 'Issue labels must be an array of non-empty strings.'));
          }
        }
        for (const label of labels) {
          if (stryMutAct_9fa48("441")) {
            {}
          } else {
            stryCov_9fa48("441");
            if (stryMutAct_9fa48("444") ? typeof label !== 'string' && label.trim() === '' : stryMutAct_9fa48("443") ? false : stryMutAct_9fa48("442") ? true : (stryCov_9fa48("442", "443", "444"), (stryMutAct_9fa48("446") ? typeof label === 'string' : stryMutAct_9fa48("445") ? false : (stryCov_9fa48("445", "446"), typeof label !== (stryMutAct_9fa48("447") ? "" : (stryCov_9fa48("447"), 'string')))) || (stryMutAct_9fa48("449") ? label.trim() !== '' : stryMutAct_9fa48("448") ? false : (stryCov_9fa48("448", "449"), (stryMutAct_9fa48("450") ? label : (stryCov_9fa48("450"), label.trim())) === (stryMutAct_9fa48("451") ? "Stryker was here!" : (stryCov_9fa48("451"), '')))))) {
              if (stryMutAct_9fa48("452")) {
                {}
              } else {
                stryCov_9fa48("452");
                throw new TriageError(stryMutAct_9fa48("454") ? "" : (stryCov_9fa48("454"), 'INVALID_LABELS'), stryMutAct_9fa48("455") ? "" : (stryCov_9fa48("455"), 'Issue labels must be an array of non-empty strings.'));
              }
            }
            const normalized = stryMutAct_9fa48("457") ? label.toLowerCase() : stryMutAct_9fa48("456") ? label.trim().toUpperCase() : (stryCov_9fa48("456", "457"), label.trim().toLowerCase());
            if (stryMutAct_9fa48("460") ? false : stryMutAct_9fa48("459") ? true : stryMutAct_9fa48("458") ? normalizedLabels.includes(normalized) : (stryCov_9fa48("458", "459", "460"), !normalizedLabels.includes(normalized))) if (stryMutAct_9fa48("461")) {
              ;
            } else {
              stryCov_9fa48("461");
              normalizedLabels.push(normalized);
            }
          }
        }
      }
    }
    if (stryMutAct_9fa48("464") ? typeof createdAt === 'string' : stryMutAct_9fa48("463") ? false : stryMutAct_9fa48("462") ? true : (stryCov_9fa48("462", "463", "464"), typeof createdAt !== (stryMutAct_9fa48("465") ? "" : (stryCov_9fa48("465"), 'string')))) {
      if (stryMutAct_9fa48("466")) {
        {}
      } else {
        stryCov_9fa48("466");
        throw new TriageError(stryMutAct_9fa48("468") ? "" : (stryCov_9fa48("468"), 'INVALID_DATE'), stryMutAct_9fa48("469") ? "" : (stryCov_9fa48("469"), 'createdAt must be an ISO-8601 date or date-time string.'));
      }
    }
    const created = parseIsoDate(createdAt);
    if (stryMutAct_9fa48("473") ? created.getTime() <= now.getTime() : stryMutAct_9fa48("472") ? created.getTime() >= now.getTime() : stryMutAct_9fa48("471") ? false : stryMutAct_9fa48("470") ? true : (stryCov_9fa48("470", "471", "472", "473"), created.getTime() > now.getTime())) {
      if (stryMutAct_9fa48("474")) {
        {}
      } else {
        stryCov_9fa48("474");
        throw new TriageError(stryMutAct_9fa48("476") ? "" : (stryCov_9fa48("476"), 'FUTURE_DATE'), stryMutAct_9fa48("477") ? `` : (stryCov_9fa48("477"), `createdAt ${createdAt} is later than the reference time ${now.toISOString()}.`));
      }
    }
    return stryMutAct_9fa48("478") ? {} : (stryCov_9fa48("478"), {
      title: stryMutAct_9fa48("479") ? title : (stryCov_9fa48("479"), title.trim()),
      description: normalizedDescription,
      labels: normalizedLabels,
      createdAt: created,
      ageDays: ageInDays(created, now)
    });
  }
}