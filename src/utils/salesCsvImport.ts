import { EodLog } from '../types';

const MONTHS: Record<string, string> = {
  jan: '01',
  january: '01',
  feb: '02',
  february: '02',
  mar: '03',
  march: '03',
  apr: '04',
  april: '04',
  may: '05',
  jun: '06',
  june: '06',
  jul: '07',
  july: '07',
  aug: '08',
  august: '08',
  sep: '09',
  sept: '09',
  september: '09',
  oct: '10',
  october: '10',
  nov: '11',
  november: '11',
  dec: '12',
  december: '12',
};

function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    rows.push(row);
  }
  return rows;
}

function parseNum(val: string | undefined): number {
  if (!val) return 0;
  const cleaned = val.replace(/[$,%\s,]/g, '');
  if (!cleaned || cleaned === '-' || cleaned === '—') return 0;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

function parseYes(val: string | undefined): boolean {
  if (!val) return false;
  const v = val.trim().toLowerCase();
  return v === 'yes' || v === 'true' || v === '1' || v === 'y';
}

function parseDateCell(raw: string, fallbackYear: number): string | null {
  const s = raw.trim();
  if (!s) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;

  // Match "1 Dec" or "12 Dec 2025" or "Dec 1"
  const dayFirst = s.match(/^(\d{1,2})\s+([A-Za-z]+)(?:\s+(\d{4}))?$/);
  if (dayFirst) {
    const day = dayFirst[1].padStart(2, '0');
    const mon = MONTHS[dayFirst[2].toLowerCase()];
    const yr = dayFirst[3] || String(fallbackYear);
    if (mon) return `${yr}-${mon}-${day}`;
  }

  const monthFirst = s.match(/^([A-Za-z]+)\s+(\d{1,2})(?:,?\s+(\d{4}))?$/);
  if (monthFirst) {
    const mon = MONTHS[monthFirst[1].toLowerCase()];
    const day = monthFirst[2].padStart(2, '0');
    const yr = monthFirst[3] || String(fallbackYear);
    if (mon) return `${yr}-${mon}-${day}`;
  }

  return null;
}

export interface CsvImportResult {
  entries: Omit<EodLog, 'id'>[];
  skippedBlankDays: number;
  detectedMonthLabel: string | null;
}

/**
 * Parses either a standard flat EOD CSV OR the multi-setter/multi-closer
 * "Sales KPI Tracker" CSV format (e.g. Sales_KPI_Tracker_-_December_2025.csv).
 */
export function parseSalesKpiCsv(csvText: string): CsvImportResult {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) {
    throw new Error('CSV file appears empty.');
  }

  // Detect default year & month label from top metadata rows
  let fallbackYear = new Date().getFullYear();
  let detectedMonthLabel: string | null = null;
  for (let r = 0; r < Math.min(10, rows.length); r++) {
    for (const cell of rows[r]) {
      const m = cell.match(
        /^(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{4})$/i
      );
      if (m) {
        detectedMonthLabel = cell;
        fallbackYear = Number(m[2]);
      }
    }
  }

  // Find header row containing DATE
  let headerIdx = -1;
  for (let r = 0; r < Math.min(25, rows.length); r++) {
    const upper = rows[r].map((c) => c.toUpperCase());
    if (upper.includes('DATE') && (upper.includes('OUTREACH') || upper.includes('CLOSES') || upper.includes('CASH'))) {
      headerIdx = r;
      break;
    }
  }

  if (headerIdx === -1) {
    throw new Error('Could not find a DATE header row in this CSV.');
  }

  const headers = rows[headerIdx].map((h) => h.toUpperCase().replace(/\s+/g, ' ').trim());
  const dateCol = headers.indexOf('DATE');

  // Collect all occurrences of repeated Setter / Closer columns
  const findAll = (names: string[]) => {
    const idxs: number[] = [];
    headers.forEach((h, i) => {
      if (names.includes(h)) idxs.push(i);
    });
    return idxs;
  };

  const igCol = headers.indexOf('IG');
  const ytCol = headers.indexOf('YT');
  const storyCol = headers.indexOf('STORY');
  const adSpendCol = headers.indexOf('ADSPEND');
  const newFollowersCol = headers.indexOf('NEW FOLLOWERS');

  const outreachCols = findAll(['OUTREACH']);
  const ytLinksCols = findAll(['YT LINKS SENT', 'YT LINKS SET']);
  const newConvoCols = findAll(["NEW CONVO'S", 'NEW CONVOS', 'CONVOS']);
  const setterFollowUpCols = findAll(['FOLLOWUPS']);
  const callsProposedCols = findAll(['CALLS PROPOSED']);
  const setterBookedCols = findAll(['CALLS BOOKED']);
  const setterQualCols = findAll(['QUALIFIED CALLS']);

  const totalBookedCol = headers.indexOf('TOTAL SS BOOKED');
  const totalQualCol = headers.indexOf('TOTAL QUALIFIED CALLS');

  const ssTakenCols = findAll(['SS TAKEN', 'SHOWED']);
  const offersCols = findAll(['OFFERS', 'OFFERED']);
  const closesCols = findAll(['CLOSES', 'CLOSED']);
  const cashCols = findAll(['CASH']);
  const revCols = findAll(['REVENUE', 'REV']);

  const totalClosesCol = headers.indexOf('TOTAL CLOSES');
  const totalCashCol = headers.indexOf('TOTAL CASH');
  const totalRevCol = headers.indexOf('TOTAL REVENUE');
  const hoursCol = headers.indexOf('HOURS WORKED');
  const recapCol = headers.findIndex((h) => h.includes('DAY RECAP') || h === 'NOTE');

  const entries: Omit<EodLog, 'id'>[] = [];
  let skippedBlankDays = 0;

  for (let r = headerIdx + 1; r < rows.length; r++) {
    const row = rows[r];
    if (!row || row.length === 0) continue;

    const rawDate = row[dateCol] || '';
    const isoDate = parseDateCell(rawDate, fallbackYear);
    if (!isoDate) continue; // stops/skips summary footer rows cleanly

    const sumCols = (idxs: number[]) =>
      idxs.reduce((acc, idx) => acc + parseNum(row[idx]), 0);

    const ig = igCol >= 0 ? parseYes(row[igCol]) : false;
    const yt = ytCol >= 0 ? parseYes(row[ytCol]) : false;
    const story = storyCol >= 0 ? parseYes(row[storyCol]) : false;
    const adSpend = adSpendCol >= 0 ? parseNum(row[adSpendCol]) : 0;
    const newFollowers = newFollowersCol >= 0 ? parseNum(row[newFollowersCol]) : 0;

    const outreach = sumCols(outreachCols);
    const ytLinks = sumCols(ytLinksCols);
    const convos = sumCols(newConvoCols);
    const followUps = sumCols(setterFollowUpCols);
    const callsProposed = sumCols(callsProposedCols);
    const booked =
      totalBookedCol >= 0
        ? parseNum(row[totalBookedCol])
        : sumCols(setterBookedCols);
    const qualifiedCalls =
      totalQualCol >= 0
        ? parseNum(row[totalQualCol])
        : sumCols(setterQualCols);

    const showed = sumCols(ssTakenCols);
    const offered = sumCols(offersCols);
    const closed =
      totalClosesCol >= 0 ? parseNum(row[totalClosesCol]) : sumCols(closesCols);
    const cash =
      totalCashCol >= 0 ? parseNum(row[totalCashCol]) : sumCols(cashCols);
    const rev =
      totalRevCol >= 0 ? parseNum(row[totalRevCol]) : sumCols(revCols);

    const hoursWorked = hoursCol >= 0 ? parseNum(row[hoursCol]) : 0;
    const note = recapCol >= 0 ? (row[recapCol] || '').trim() : '';

    const hasAnyActivity =
      ig ||
      yt ||
      story ||
      adSpend > 0 ||
      newFollowers > 0 ||
      outreach > 0 ||
      ytLinks > 0 ||
      convos > 0 ||
      followUps > 0 ||
      callsProposed > 0 ||
      booked > 0 ||
      qualifiedCalls > 0 ||
      showed > 0 ||
      offered > 0 ||
      closed > 0 ||
      cash > 0 ||
      rev > 0 ||
      hoursWorked > 0 ||
      note.length > 0;

    if (!hasAnyActivity) {
      skippedBlankDays++;
      continue;
    }

    entries.push({
      date: isoDate,
      icpIn: newFollowers > 0 ? newFollowers : Math.max(convos, qualifiedCalls),
      outreach,
      convos,
      freebies: ytLinks,
      whopJoins: 0,
      booked,
      showed,
      offered,
      closed,
      laydowns: 0,
      cash,
      rev,
      followUps,
      callsProposed,
      qualifiedCalls,
      adSpend,
      hoursWorked,
      contentOutput: { ig, yt, story },
      note: note || (detectedMonthLabel ? `Imported from ${detectedMonthLabel} Sales KPI CSV` : 'Imported from Sales KPI CSV'),
    });
  }

  return { entries, skippedBlankDays, detectedMonthLabel };
}
