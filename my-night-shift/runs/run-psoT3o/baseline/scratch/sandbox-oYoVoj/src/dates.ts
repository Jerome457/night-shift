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
export const MS_PER_DAY = 86_400_000;

/**
 * `YYYY-MM-DD`, optionally followed by `THH:mm`, `:ss` and `.sss`.
 * A time must carry a timezone (`Z` or `+HH:MM`); a bare date is midnight UTC.
 */
const ISO_PATTERN = stryMutAct_9fa48("277") ? /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|([+-])(\d{2}):?(\D{2})))?$/ : stryMutAct_9fa48("276") ? /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|([+-])(\d{2}):?(\d)))?$/ : stryMutAct_9fa48("275") ? /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|([+-])(\d{2}):(\d{2})))?$/ : stryMutAct_9fa48("274") ? /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|([+-])(\D{2}):?(\d{2})))?$/ : stryMutAct_9fa48("273") ? /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|([+-])(\d):?(\d{2})))?$/ : stryMutAct_9fa48("272") ? /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|([^+-])(\d{2}):?(\d{2})))?$/ : stryMutAct_9fa48("271") ? /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\D{1,3}))?)?(Z|([+-])(\d{2}):?(\d{2})))?$/ : stryMutAct_9fa48("270") ? /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d))?)?(Z|([+-])(\d{2}):?(\d{2})))?$/ : stryMutAct_9fa48("269") ? /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3})))?(Z|([+-])(\d{2}):?(\d{2})))?$/ : stryMutAct_9fa48("268") ? /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\D{2})(?:\.(\d{1,3}))?)?(Z|([+-])(\d{2}):?(\d{2})))?$/ : stryMutAct_9fa48("267") ? /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d)(?:\.(\d{1,3}))?)?(Z|([+-])(\d{2}):?(\d{2})))?$/ : stryMutAct_9fa48("266") ? /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)(Z|([+-])(\d{2}):?(\d{2})))?$/ : stryMutAct_9fa48("265") ? /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\D{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|([+-])(\d{2}):?(\d{2})))?$/ : stryMutAct_9fa48("264") ? /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d)(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|([+-])(\d{2}):?(\d{2})))?$/ : stryMutAct_9fa48("263") ? /^(\d{4})-(\d{2})-(\d{2})(?:T(\D{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|([+-])(\d{2}):?(\d{2})))?$/ : stryMutAct_9fa48("262") ? /^(\d{4})-(\d{2})-(\d{2})(?:T(\d):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|([+-])(\d{2}):?(\d{2})))?$/ : stryMutAct_9fa48("261") ? /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|([+-])(\d{2}):?(\d{2})))$/ : stryMutAct_9fa48("260") ? /^(\d{4})-(\d{2})-(\D{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|([+-])(\d{2}):?(\d{2})))?$/ : stryMutAct_9fa48("259") ? /^(\d{4})-(\d{2})-(\d)(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|([+-])(\d{2}):?(\d{2})))?$/ : stryMutAct_9fa48("258") ? /^(\d{4})-(\D{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|([+-])(\d{2}):?(\d{2})))?$/ : stryMutAct_9fa48("257") ? /^(\d{4})-(\d)-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|([+-])(\d{2}):?(\d{2})))?$/ : stryMutAct_9fa48("256") ? /^(\D{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|([+-])(\d{2}):?(\d{2})))?$/ : stryMutAct_9fa48("255") ? /^(\d)-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|([+-])(\d{2}):?(\d{2})))?$/ : stryMutAct_9fa48("254") ? /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|([+-])(\d{2}):?(\d{2})))?/ : stryMutAct_9fa48("253") ? /(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|([+-])(\d{2}):?(\d{2})))?$/ : (stryCov_9fa48("253", "254", "255", "256", "257", "258", "259", "260", "261", "262", "263", "264", "265", "266", "267", "268", "269", "270", "271", "272", "273", "274", "275", "276", "277"), /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|([+-])(\d{2}):?(\d{2})))?$/);
function daysInMonth(year: number, month: number): number {
  if (stryMutAct_9fa48("278")) {
    {}
  } else {
    stryCov_9fa48("278");
    const leap = stryMutAct_9fa48("281") ? year % 4 === 0 && year % 100 !== 0 && year % 400 === 0 : stryMutAct_9fa48("280") ? false : stryMutAct_9fa48("279") ? true : (stryCov_9fa48("279", "280", "281"), (stryMutAct_9fa48("283") ? year % 4 === 0 || year % 100 !== 0 : stryMutAct_9fa48("282") ? false : (stryCov_9fa48("282", "283"), (stryMutAct_9fa48("285") ? year % 4 !== 0 : stryMutAct_9fa48("284") ? true : (stryCov_9fa48("284", "285"), (stryMutAct_9fa48("286") ? year * 4 : (stryCov_9fa48("286"), year % 4)) === 0)) && (stryMutAct_9fa48("288") ? year % 100 === 0 : stryMutAct_9fa48("287") ? true : (stryCov_9fa48("287", "288"), (stryMutAct_9fa48("289") ? year * 100 : (stryCov_9fa48("289"), year % 100)) !== 0)))) || (stryMutAct_9fa48("291") ? year % 400 !== 0 : stryMutAct_9fa48("290") ? false : (stryCov_9fa48("290", "291"), (stryMutAct_9fa48("292") ? year * 400 : (stryCov_9fa48("292"), year % 400)) === 0)));
    const lengths = stryMutAct_9fa48("293") ? [] : (stryCov_9fa48("293"), [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]);
    return lengths[month - 1] as number;
  }
}
function invalidDate(value: string): TriageError {
  if (stryMutAct_9fa48("294")) {
    {}
  } else {
    stryCov_9fa48("294");
    return new TriageError(stryMutAct_9fa48("295") ? "" : (stryCov_9fa48("295"), 'INVALID_DATE'), stryMutAct_9fa48("296") ? `` : (stryCov_9fa48("296"), `createdAt must be an ISO-8601 date (YYYY-MM-DD) or a date-time with a timezone, got ${JSON.stringify(value)}.`));
  }
}

/**
 * Strictly parses an ISO-8601 date or date-time.
 *
 * Unlike `new Date(string)`, this rejects impossible calendar dates such as
 * `2023-02-29` and never falls back to the host's local timezone.
 *
 * @throws {TriageError} with code `INVALID_DATE`.
 */
export function parseIsoDate(value: string): Date {
  if (stryMutAct_9fa48("297")) {
    {}
  } else {
    stryCov_9fa48("297");
    const match = ISO_PATTERN.exec(value);
    if (stryMutAct_9fa48("300") ? false : stryMutAct_9fa48("299") ? true : stryMutAct_9fa48("298") ? match : (stryCov_9fa48("298", "299", "300"), !match)) throw invalidDate(value);
    const [, yearText, monthText, dayText, hourText = stryMutAct_9fa48("301") ? "" : (stryCov_9fa48("301"), '00'), minuteText = stryMutAct_9fa48("302") ? "" : (stryCov_9fa48("302"), '00'), secondText = stryMutAct_9fa48("303") ? "" : (stryCov_9fa48("303"), '00'), fractionText, zone = stryMutAct_9fa48("304") ? "" : (stryCov_9fa48("304"), 'Z'), sign = stryMutAct_9fa48("305") ? "" : (stryCov_9fa48("305"), '+'), offsetHourText = stryMutAct_9fa48("306") ? "" : (stryCov_9fa48("306"), '00'), offsetMinuteText = stryMutAct_9fa48("307") ? "" : (stryCov_9fa48("307"), '00')] = match;
    const year = Number(yearText);
    const month = Number(monthText);
    const day = Number(dayText);
    const hour = Number(hourText);
    const minute = Number(minuteText);
    const second = Number(secondText);
    const offsetHour = Number(offsetHourText);
    const offsetMinute = Number(offsetMinuteText);
    if (stryMutAct_9fa48("310") ? (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month) || hour > 23 || minute > 59 || second > 59 || offsetHour > 23) && offsetMinute > 59 : stryMutAct_9fa48("309") ? false : stryMutAct_9fa48("308") ? true : (stryCov_9fa48("308", "309", "310"), (stryMutAct_9fa48("312") ? (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month) || hour > 23 || minute > 59 || second > 59) && offsetHour > 23 : stryMutAct_9fa48("311") ? false : (stryCov_9fa48("311", "312"), (stryMutAct_9fa48("314") ? (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month) || hour > 23 || minute > 59) && second > 59 : stryMutAct_9fa48("313") ? false : (stryCov_9fa48("313", "314"), (stryMutAct_9fa48("316") ? (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month) || hour > 23) && minute > 59 : stryMutAct_9fa48("315") ? false : (stryCov_9fa48("315", "316"), (stryMutAct_9fa48("318") ? (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) && hour > 23 : stryMutAct_9fa48("317") ? false : (stryCov_9fa48("317", "318"), (stryMutAct_9fa48("320") ? (month < 1 || month > 12 || day < 1) && day > daysInMonth(year, month) : stryMutAct_9fa48("319") ? false : (stryCov_9fa48("319", "320"), (stryMutAct_9fa48("322") ? (month < 1 || month > 12) && day < 1 : stryMutAct_9fa48("321") ? false : (stryCov_9fa48("321", "322"), (stryMutAct_9fa48("324") ? month < 1 && month > 12 : stryMutAct_9fa48("323") ? false : (stryCov_9fa48("323", "324"), (stryMutAct_9fa48("327") ? month >= 1 : stryMutAct_9fa48("326") ? month <= 1 : stryMutAct_9fa48("325") ? false : (stryCov_9fa48("325", "326", "327"), month < 1)) || (stryMutAct_9fa48("330") ? month <= 12 : stryMutAct_9fa48("329") ? month >= 12 : stryMutAct_9fa48("328") ? false : (stryCov_9fa48("328", "329", "330"), month > 12)))) || (stryMutAct_9fa48("333") ? day >= 1 : stryMutAct_9fa48("332") ? day <= 1 : stryMutAct_9fa48("331") ? false : (stryCov_9fa48("331", "332", "333"), day < 1)))) || (stryMutAct_9fa48("336") ? day <= daysInMonth(year, month) : stryMutAct_9fa48("335") ? day >= daysInMonth(year, month) : stryMutAct_9fa48("334") ? false : (stryCov_9fa48("334", "335", "336"), day > daysInMonth(year, month))))) || (stryMutAct_9fa48("339") ? hour <= 23 : stryMutAct_9fa48("338") ? hour >= 23 : stryMutAct_9fa48("337") ? false : (stryCov_9fa48("337", "338", "339"), hour > 23)))) || (stryMutAct_9fa48("342") ? minute <= 59 : stryMutAct_9fa48("341") ? minute >= 59 : stryMutAct_9fa48("340") ? false : (stryCov_9fa48("340", "341", "342"), minute > 59)))) || (stryMutAct_9fa48("345") ? second <= 59 : stryMutAct_9fa48("344") ? second >= 59 : stryMutAct_9fa48("343") ? false : (stryCov_9fa48("343", "344", "345"), second > 59)))) || (stryMutAct_9fa48("348") ? offsetHour <= 23 : stryMutAct_9fa48("347") ? offsetHour >= 23 : stryMutAct_9fa48("346") ? false : (stryCov_9fa48("346", "347", "348"), offsetHour > 23)))) || (stryMutAct_9fa48("351") ? offsetMinute <= 59 : stryMutAct_9fa48("350") ? offsetMinute >= 59 : stryMutAct_9fa48("349") ? false : (stryCov_9fa48("349", "350", "351"), offsetMinute > 59)))) {
      if (stryMutAct_9fa48("352")) {
        {}
      } else {
        stryCov_9fa48("352");
        throw invalidDate(value);
      }
    }

    // setUTCFullYear (unlike Date.UTC) keeps years 0-99 as written.
    const date = new Date(0);
    stryMutAct_9fa48("354") ? date.setUTCMonth(year, month - 1, day) : (stryCov_9fa48("354"), date.setUTCFullYear(year, stryMutAct_9fa48("355") ? month + 1 : (stryCov_9fa48("355"), month - 1), day));
    stryMutAct_9fa48("357") ? date.setUTCMinutes(hour, minute, second, fractionText ? Number(fractionText.padEnd(3, '0')) : 0) : (stryCov_9fa48("357"), date.setUTCHours(hour, minute, second, fractionText ? Number(fractionText.padEnd(3, stryMutAct_9fa48("358") ? "" : (stryCov_9fa48("358"), '0'))) : 0));
    const offsetMs = (stryMutAct_9fa48("361") ? zone !== 'Z' : stryMutAct_9fa48("360") ? false : stryMutAct_9fa48("359") ? true : (stryCov_9fa48("359", "360", "361"), zone === (stryMutAct_9fa48("362") ? "" : (stryCov_9fa48("362"), 'Z')))) ? 0 : stryMutAct_9fa48("363") ? (sign === '-' ? -1 : 1) * (offsetHour * 60 + offsetMinute) / 60_000 : (stryCov_9fa48("363"), (stryMutAct_9fa48("364") ? (sign === '-' ? -1 : 1) / (offsetHour * 60 + offsetMinute) : (stryCov_9fa48("364"), ((stryMutAct_9fa48("367") ? sign !== '-' : stryMutAct_9fa48("366") ? false : stryMutAct_9fa48("365") ? true : (stryCov_9fa48("365", "366", "367"), sign === (stryMutAct_9fa48("368") ? "" : (stryCov_9fa48("368"), '-')))) ? stryMutAct_9fa48("369") ? +1 : (stryCov_9fa48("369"), -1) : 1) * (stryMutAct_9fa48("370") ? offsetHour * 60 - offsetMinute : (stryCov_9fa48("370"), (stryMutAct_9fa48("371") ? offsetHour / 60 : (stryCov_9fa48("371"), offsetHour * 60)) + offsetMinute)))) * 60_000);
    return new Date(stryMutAct_9fa48("372") ? date.getTime() + offsetMs : (stryCov_9fa48("372"), date.getTime() - offsetMs));
  }
}

/** Whole days elapsed from `from` to `to`; never negative for `to >= from`. */
export function ageInDays(from: Date, to: Date): number {
  if (stryMutAct_9fa48("373")) {
    {}
  } else {
    stryCov_9fa48("373");
    return Math.floor(stryMutAct_9fa48("374") ? (to.getTime() - from.getTime()) * MS_PER_DAY : (stryCov_9fa48("374"), (stryMutAct_9fa48("375") ? to.getTime() + from.getTime() : (stryCov_9fa48("375"), to.getTime() - from.getTime())) / MS_PER_DAY));
  }
}