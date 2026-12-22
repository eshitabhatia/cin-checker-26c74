const table = (s: string) => Object.fromEntries(s.split('|').map(p => p.split(':'))) as Record<string, string>;
export const STATES = table('AN:Andaman and Nicobar|AP:Andhra Pradesh|AR:Arunachal Pradesh|AS:Assam|BR:Bihar|CH:Chandigarh|CT:Chhattisgarh|DD:Daman and Diu (legacy)|DL:Delhi|DN:Dadra and Nagar Haveli (legacy)|GA:Goa|GJ:Gujarat|HP:Himachal Pradesh|HR:Haryana|JH:Jharkhand|JK:Jammu and Kashmir|KA:Karnataka|KL:Kerala|LD:Lakshadweep|LH:Ladakh|MH:Maharashtra|ML:Meghalaya|MN:Manipur|MP:Madhya Pradesh|MZ:Mizoram|NL:Nagaland|OR:Odisha|OD:Odisha|PB:Punjab|PY:Puducherry|RJ:Rajasthan|SK:Sikkim|TG:Telangana|TS:Telangana|TN:Tamil Nadu|TR:Tripura|UP:Uttar Pradesh|UR:Uttarakhand|UT:Uttarakhand|WB:West Bengal|PN:Maharashtra (RoC Pune)|TZ:Tamil Nadu (RoC Coimbatore)|DC:Delhi (RoC Delhi-II)|MR:Maharashtra (RoC Mumbai-II)|ME:Maharashtra (RoC Nagpur)|UW:Uttar Pradesh (RoC UP-II)|WR:West Bengal (RoC Kolkata-II)');
const ODD = table('LA:Ladakh|CG:Chhattisgarh|UK:Uttarakhand|UA:Uttarakhand|DH:Dadra and Nagar Haveli and Daman and Diu');
export const CLASSES = table('PTC:Private limited company|PLC:Public limited company|OPC:One Person Company|NPL:Not-for-profit (Section 8)|FTC:Subsidiary of a foreign company (private)|FLC:Subsidiary of a foreign company (public)|GOI:Central government company|SGC:State government company|GAP:General association (public)|GAT:General association (private)|ULL:Unlimited liability (public)|ULT:Unlimited liability (private)');

export type Status = 'valid' | 'warning' | 'invalid' | 'unchecked';
export type Part = { label: string; value: string; meaning: string; start: number };
export type Result = { line: number; input: string; id: string; type: string; status: Status; errors: string[]; warnings: string[]; bad: number[]; parts: Part[]; duplicateOf?: number };

export const clean = (s: string) => s.toUpperCase().replace(/[\s\u200B-\u200D\uFEFF\-\u2010-\u2015\u2212]/g, '').replace(/\.+$/, '');

export function check(input: string, line = 1, strict = false, now = new Date().getFullYear()): Result {
  const id = clean(input);
  const r: Result = { line, input: input.trim(), id, type: 'Unknown', status: 'valid', errors: [], warnings: [], bad: [], parts: [] };
  const done = () => { r.status = r.errors.length ? 'invalid' : r.warnings.length ? 'warning' : 'valid'; return r; };
  const fail = (m: string) => { r.errors.push(m); return done(); };

  if (/^F\d{4,7}$/.test(id)) { r.type = 'FCRN'; r.status = 'unchecked'; r.warnings.push('Looks like a Foreign Company Registration Number. This tool does not validate FCRNs.'); return r; }
  if (/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/.test(id)) return fail('This looks like a GSTIN, not a CIN or LLPIN.');
  if (/^[A-Z]{5}\d{4}[A-Z]$/.test(id)) return fail('This looks like a PAN, not a CIN or LLPIN.');
  const tokens = input.trim().split(/\s+/).map(clean);
  if (tokens.filter(t => t.length === 21 || /^[A-Z]{3}\d{4}$/.test(t)).length > 1) return fail('This line seems to hold two IDs. Put one ID on each line.');

  if (id.length <= 10) {
    r.type = 'LLPIN';
    if (id.length !== 7) r.errors.push(`Length is ${id.length}, expected 7 (3 letters and 4 digits).`);
    else [...id].forEach((c, i) => {
      if (!(i < 3 ? /[A-Z]/ : /\d/).test(c)) { r.bad.push(i); r.errors.push(`Position ${i + 1} '${c}' should be a ${i < 3 ? 'letter' : 'digit'}.`); }
    });
    if (!r.errors.length) {
      r.id = `${id.slice(0, 3)}-${id.slice(3)}`;
      if (id.endsWith('0000')) r.warnings.push("Number '0000' is unlikely to have been issued.");
    }
    return done();
  }

  r.type = 'CIN';
  if (id.length !== 21) return fail(`Length is ${id.length}, expected 21.`);
  const want = 'S' + 'D'.repeat(5) + 'AA' + 'DDDD' + 'AAA' + 'D'.repeat(6);
  [...id].forEach((c, i) => {
    const k = want[i];
    if ((k === 'S' && /[LU]/.test(c)) || (k === 'D' && /\d/.test(c)) || (k === 'A' && /[A-Z]/.test(c))) return;
    r.bad.push(i);
    const hint = k === 'D' && c === 'O' ? ' Did you mean zero?' : k === 'D' && c === 'I' ? ' Did you mean 1?' : k === 'A' && c === '0' ? ' Did you mean the letter O?' : '';
    r.errors.push(`Position ${i + 1} '${c}' should be ${k === 'S' ? 'L or U' : k === 'D' ? 'a digit' : 'a letter'}.${hint}`);
  });
  const cut = (a: number, b: number) => id.slice(a, b);
  const list = cut(0, 1), nic = cut(1, 6), st = cut(6, 8), year = cut(8, 12), cls = cut(12, 15), serial = cut(15, 21);
  const unknown = (from: number, to: number, msg: string) => {
    if (strict) { r.errors.push(msg); for (let i = from; i < to; i++) r.bad.push(i); } else r.warnings.push(msg);
  };
  if (/^[A-Z]{2}$/.test(st) && !STATES[st]) {
    if (ODD[st]) r.warnings.push(`Position 7–8 '${st}' is a non-standard code for ${ODD[st]}. Verify on MCA.`);
    else unknown(6, 8, `Position 7–8 '${st}' is not a recognised state/RoC code.`);
  }
  if (/^[A-Z]{3}$/.test(cls) && !CLASSES[cls]) unknown(12, 15, `Position 13–15 '${cls}' is not a recognised company class.`);
  if (/^\d{4}$/.test(year) && (+year > now || +year < 1850)) {
    r.errors.push(+year > now ? `Year ${year} is in the future.` : `Year ${year} is before 1850.`); r.bad.push(8, 9, 10, 11);
  }
  if (nic === '00000') r.warnings.push("NIC code '00000' does not identify an activity.");
  if (serial === '000000') r.warnings.push("Serial '000000' is unlikely to have been issued.");
  if (list === 'L' && (cls === 'PTC' || cls === 'OPC')) r.warnings.push(`Listed (L) is unusual for class ${cls}.`);
  const p = (label: string, value: string, start: number, meaning: string) => ({ label, value, start, meaning });
  r.parts = [
    p('Listing', list, 0, list === 'L' ? 'Listed' : list === 'U' ? 'Unlisted' : 'Invalid'),
    p('NIC', nic, 1, 'Industry code'),
    p('State', st, 6, STATES[st] ?? ODD[st] ?? 'Not recognised'),
    p('Year', year, 8, 'Incorporation year'),
    p('Type', cls, 12, CLASSES[cls] ?? 'Not recognised'),
    p('Serial', serial, 15, 'Registration number'),
  ];
  return done();
}

export function checkAll(text: string, strict = false): Result[] {
  const seen = new Map<string, number>();
  const out: Result[] = [];
  text.split(/\r\n|\r|\n/).forEach((row, n) => row.split(/[,;]/).forEach(piece => {
    if (!clean(piece)) return;
    const r = check(piece, n + 1, strict);
    const key = clean(piece);
    if (seen.has(key)) r.duplicateOf = seen.get(key); else seen.set(key, r.line);
    out.push(r);
  }));
  return out;
}

const record = (r: Result) => ({ line: r.line, input: r.input, normalized: r.id, type: r.type, status: r.status,
  errors: r.errors, warnings: r.warnings, duplicateOfLine: r.duplicateOf ?? null,
  details: Object.fromEntries(r.parts.map(p => [p.label.toLowerCase(), p.value])) });
export const toJSON = (rs: Result[]) => JSON.stringify(rs.map(record), null, 2);
export function toCSV(rs: Result[]) {
  // leading apostrophe stops spreadsheets running a pasted value as a formula
  const cell = (v: unknown) => { let s = String(v ?? ''); if (/^[=+\-@\t]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const head = ['line', 'input', 'normalized', 'type', 'status', 'errors', 'warnings', 'duplicate_of_line', 'listing', 'nic', 'state', 'year', 'class', 'serial'];
  const rows = rs.map(r => [r.line, r.input, r.id, r.type, r.status, r.errors.join(' '), r.warnings.join(' '), r.duplicateOf, ...[0, 1, 2, 3, 4, 5].map(i => r.parts[i]?.value)]);
  return [head, ...rows].map(x => x.map(cell).join(',')).join('\r\n');
}
