import Papa from "papaparse";
import JSON5 from "json5";

export type QARecord = { Q: string; A?: string; expected?: string } & Record<string, any>;

export function parseJSON(text: string): QARecord[] {
  const data = JSON5.parse(text);
  if (Array.isArray(data)) {
    return data.map((item) => normalizeRecord(item));
  }
  // single object or other shape
  return [normalizeRecord(data)];
}

export function parseCSV(text: string): QARecord[] {
  const { data, errors } = Papa.parse<string[]>(text, {
    header: false,
  });
  if (errors?.length) {
    // try header mode if first attempt failed
    const alt = Papa.parse<Record<string, string>>(text, { header: true });
    if (!alt.errors.length) {
      const headerRecords = alt.data
        .filter((r) => Object.keys(r).length > 0)
        .map((r) => normalizeRecord(r));
      return headerRecords;
    }
  }

  // No headers: map columns
  const rows = (data as string[][]).filter((r) => r && r.length);
  const [first, ...rest] = rows;

  // Detect if first row looks like header
  const looksLikeHeader = first?.every((c) => /^(q|question|a|answer|expected|keywords|gold|reference|ground[_ ]?truth)$/i.test((c || "").trim()));
  if (looksLikeHeader) {
    const headers = first.map((h) => (h || "").trim().toLowerCase());
    return rest.map((row) => {
      const obj: Record<string, any> = {};
      headers.forEach((h, i) => (obj[h] = row[i]));
      return normalizeRecord(obj);
    });
  }

  // 2+ columns: assume first two are Q/A
  return rows.map((row) => normalizeRecord({ Q: row[0], A: row[1], expected: row[2] }));
}

export function parseTXT(text: string): QARecord[] {
  // Simple parser: split by blank lines, expect lines like Q: ..., A: ...
  const blocks = text
    .split(/\n\s*\n/g)
    .map((b) => b.trim())
    .filter(Boolean);

  const records: QARecord[] = [];
  for (const block of blocks) {
    const qMatch = block.match(/^\s*(?:Q|Question)\s*[:\-]?\s*(.*)$/im);
    const aMatch = block.match(/^\s*(?:A|Answer)\s*[:\-]?\s*(.*)$/im);
    const eMatch = block.match(/^\s*(?:Expected|Keywords?|Gold|Reference|Ground[_ ]?Truth)\s*[:\-]?\s*(.*)$/im);
    if (qMatch) {
      records.push(normalizeRecord({ Q: qMatch[1] || "", A: aMatch?.[1] || "", expected: eMatch?.[1] || "" }));
    } else {
      // no markers: treat entire block as question
      records.push(normalizeRecord({ Q: block }));
    }
  }
  return records;
}

export function tryParseAny(fileName: string, text: string): QARecord[] {
  const ext = fileName.toLowerCase().split(".").pop();
  try {
    if (ext === "json") return parseJSON(text);
    if (ext === "csv") return parseCSV(text);
    if (ext === "txt") return parseTXT(text);
    // Try JSON then CSV then TXT heuristics
    try {
      return parseJSON(text);
    } catch {}
    try {
      return parseCSV(text);
    } catch {}
    return parseTXT(text);
  } catch (e) {
    throw new Error(`Failed to parse ${fileName}: ${(e as Error).message}`);
  }
}

export function normalizeRecord(input: any): QARecord {
  if (!input || typeof input !== "object") {
    return { Q: String(input ?? "") };
  }
  // Flexible key mapping
  const map = (obj: any, keys: string[]): string | undefined => {
    for (const k of keys) {
      const found = Object.keys(obj).find((ok) => ok.toLowerCase() === k.toLowerCase());
      if (found) return String(obj[found] ?? "");
    }
    return undefined;
  };
  const Q = map(input, ["Q", "Question", "question", "prompt"]) ?? "";
  const A = map(input, ["A", "Answer", "answer", "response", "completion"]);
  const expected = map(input, ["expected", "Expected", "keywords", "Keywords", "gold", "reference", "ground_truth", "ground truth", "groundTruth", "target"]);
  return { ...input, Q, ...(A !== undefined ? { A } : {}), ...(expected !== undefined ? { expected } : {}) };
}

export function toCSV(data: any[]): string {
  return Papa.unparse(data);
}