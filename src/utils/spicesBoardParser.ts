import * as cheerio from 'cheerio';
import { parseSpicesBoardDate } from './formatting.ts';
import type { AuctionRecord } from './marketMath.ts';

function parseNumericCell(text: string): number {
  const cleaned = text.replace(/,/g, '').trim();
  const num = Number.parseFloat(cleaned);
  return Number.isFinite(num) ? num : 0;
}

export function parseSpicesBoardHtml(html: string): AuctionRecord[] {
  const $ = cheerio.load(html);
  const results: AuctionRecord[] = [];
  const seen = new Set<string>();

  $('table tr').each((_, row) => {
    const cells = $(row).find('td');
    if (cells.length < 9) return;

    const dateText = $(cells[1]).text().trim();
    const parsedDate = parseSpicesBoardDate(dateText);
    if (!parsedDate) return;

    const auctioneer = $(cells[2]).text().replace(/\s+/g, ' ').trim();
    if (!auctioneer) return;

    const lots = parseNumericCell($(cells[3]).text());
    const qtyArrivedKg = parseNumericCell($(cells[4]).text());
    const qtySoldKg = parseNumericCell($(cells[5]).text());
    const maxPrice = parseNumericCell($(cells[6]).text());
    const minPrice = parseNumericCell($(cells[7]).text());
    const avgPrice = parseNumericCell($(cells[8]).text());

    if (avgPrice <= 0 && maxPrice <= 0) return;

    const dedupeKey = `${parsedDate.iso}::${auctioneer.toLowerCase()}`;
    if (seen.has(dedupeKey)) return;
    seen.add(dedupeKey);

    results.push({
      auctionDateIso: parsedDate.iso,
      auctionDateDisplay: parsedDate.display,
      auctioneer,
      lots,
      qtyArrivedKg,
      qtySoldKg,
      minPrice,
      maxPrice,
      avgPrice,
      sourceType: 'spices_board',
    });
  });

  return results;
}
