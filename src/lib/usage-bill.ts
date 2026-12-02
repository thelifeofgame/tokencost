export const USAGE_FILE_LIMIT = 1024 * 1024;
const ROW_LIMIT = 10_000;
export const USAGE_CSV_HEADER = 'model,input_tokens,output_tokens,cached_input_tokens,amount_usd';
export const USAGE_CSV_EXAMPLE = `${USAGE_CSV_HEADER}\ngpt-4o,7200000,1800000,2600000,32.45\ngemini-4-carbon,3000000,600000,1000000,16.50`;

export interface UsageRow {
  model: string;
  input: number;
  output: number;
  cached: number;
  amount: number | null;
}

type ParseError = 'tooLarge' | 'invalidHeader' | 'invalidRow' | 'empty';
export type UsageParseResult = { rows: UsageRow[] } | { error: ParseError; line?: number };

function readRecords(text: string) {
  const records: { fields: string[]; line: number }[] = [];
  let fields: string[] = [];
  let field = '';
  let state: 'plain' | 'quoted' | 'closed' = 'plain';
  let line = 1;
  let startLine = line;

  for (let i = 0; i <= text.length; i++) {
    const char = text[i];
    if (char === '\r' && text[i + 1] === '\n') i++;
    const newline = char === '\n' || char === '\r';
    if (state === 'quoted') {
      if (char === undefined) return { invalidLine: startLine };
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          state = 'closed';
        }
      } else {
        field += newline ? '\n' : char;
        if (newline) line++;
      }
      continue;
    }
    if (char === ',' || newline || char === undefined) {
      fields.push(field.trim());
      field = '';
      state = 'plain';
      if (newline || char === undefined) {
        if (fields.length > 1 || fields[0]) records.push({ fields, line: startLine });
        if (records.length > ROW_LIMIT + 1) return { tooLarge: true };
        fields = [];
        startLine = ++line;
      }
    } else if (char === '"' && state === 'plain' && !field) {
      state = 'quoted';
    } else if (char !== '"' && state === 'plain') {
      field += char;
    } else {
      return { invalidLine: startLine };
    }
  }

  return { records };
}

export function parseUsageCsv(text: string): UsageParseResult {
  if (text.length > USAGE_FILE_LIMIT || new TextEncoder().encode(text).length > USAGE_FILE_LIMIT) {
    return { error: 'tooLarge' };
  }
  const { records, invalidLine, tooLarge } = readRecords(text.replace(/^\uFEFF/, ''));
  if (tooLarge) return { error: 'tooLarge' };
  if (invalidLine) return { error: 'invalidRow', line: invalidLine };
  if (!records?.length) return { error: 'empty' };

  const header = records[0].fields.map(value => value.toLowerCase());
  const columns = USAGE_CSV_HEADER.split(',').map(name => header.indexOf(name));
  const [modelColumn, inputColumn, outputColumn, cachedColumn, amountColumn] = columns;
  if (modelColumn < 0 || inputColumn < 0 || outputColumn < 0 ||
      header.some(name => !USAGE_CSV_HEADER.split(',').includes(name)) ||
      new Set(header).size !== header.length) {
    return { error: 'invalidHeader' };
  }

  function tokens(value: string) {
    return /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) ? Number(value) : NaN;
  }

  const rows: UsageRow[] = [];
  for (const { fields, line } of records.slice(1)) {
    if (fields.length !== header.length) return { error: 'invalidRow', line };
    const model = fields[modelColumn];
    const input = tokens(fields[inputColumn]);
    const output = tokens(fields[outputColumn]);
    const cached = cachedColumn === -1 || fields[cachedColumn] === '' ? 0 : tokens(fields[cachedColumn]);
    const rawAmount = amountColumn === -1 ? '' : fields[amountColumn];
    const amount = rawAmount === '' ? null : /^\d+(?:\.\d+)?$/.test(rawAmount) ? Number(rawAmount) : NaN;
    if (!model || model.length > 160 || /[\u0000-\u001f]/.test(model) ||
        !Number.isFinite(input) || !Number.isFinite(output) || !Number.isFinite(cached) ||
        cached > input || (amount !== null && (!Number.isFinite(amount) || amount > Number.MAX_SAFE_INTEGER / ROW_LIMIT))) {
      return { error: 'invalidRow', line };
    }
    rows.push({ model, input, output, cached, amount });
  }
  return rows.length ? { rows } : { error: 'empty' };
}

interface BillRate {
  inputPerM: number;
  outputPerM: number;
  cachedInputPerM: number;
}

export function estimateUsageCost(row: UsageRow, rate: BillRate, retainCache = true) {
  const cached = retainCache ? row.cached : 0;
  return ((row.input - cached) * rate.inputPerM + cached * rate.cachedInputPerM + row.output * rate.outputPerM) / 1_000_000;
}

interface BillAmounts {
  billed: number;
  estimated: number;
  missingBilled: number;
  missingRates: number;
}

export function summarizeUsage(rows: UsageRow[], rates: ReadonlyMap<string, BillRate>) {
  const totals = { billed: 0, estimated: 0, missingBilled: 0, missingRates: 0 };
  const models = new Map<string, BillAmounts>();
  for (const row of rows) {
    const key = row.model.toLowerCase();
    const rate = rates.get(key);
    const estimate = rate ? estimateUsageCost(row, rate) : null;
    const model = models.get(key) ?? { billed: 0, estimated: 0, missingBilled: 0, missingRates: 0 };
    for (const summary of [totals, model]) {
      if (row.amount === null) summary.missingBilled++;
      else summary.billed += row.amount;
      if (estimate === null) summary.missingRates++;
      else summary.estimated += estimate;
    }
    models.set(key, model);
  }
  return { ...totals, models: Array.from(models.entries()).sort(([, a], [, b]) => b.billed - a.billed || b.estimated - a.estimated) };
}
