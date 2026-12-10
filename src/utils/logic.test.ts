import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatINR,
  parseSpicesBoardDate,
  formatIndianDate,
  convertToKg,
  calculateOrderTotal,
  buildWhatsAppUrl,
} from './formatting';
import {
  aggregateDailyMarketPrices,
  computePriceTrend,
  filterHistoryByRange,
  type AuctionRecord,
} from './marketMath';
import {
  applyStockAdjustment,
  isLowStock,
  validateEnquiryInput,
} from './inventoryLogic';
import { parseSpicesBoardHtml } from './spicesBoardParser';

test('Indian currency and date formatting work accurately', () => {
  assert.equal(formatINR(3000), '₹3,000');
  assert.equal(formatINR(125000), '₹1,25,000');
  assert.deepEqual(parseSpicesBoardDate('10-Dec-2026'), {
    iso: '2026-12-10',
    display: '10/12/2026',
  });
  assert.equal(formatIndianDate('2026-12-09'), '09/12/2026');
});

test('Price calculator converts units and computes exact totals', () => {
  assert.equal(convertToKg(10, 'KG'), 10);
  assert.equal(convertToKg(500, 'G'), 0.5);
  assert.equal(convertToKg(2, 'Quintals'), 200);
  assert.equal(convertToKg(1, 'Metric Tonnes'), 1000);
  assert.equal(calculateOrderTotal(10, 'KG', 3000), 30000);
  assert.equal(calculateOrderTotal(500, 'G', 3000), 1500);
  assert.equal(calculateOrderTotal(1, 'Quintals', 2850), 285000);
});

test('WhatsApp URL builder creates pre-filled message with sanitized phone', () => {
  const url = buildWhatsAppUrl('+91 98765-43210', {
    businessName: 'Malabar Crest Plantation',
    customerName: 'Arjun Nair',
    productName: 'Premium Green Cardamom (8mm+)',
    quantity: 10,
    unit: 'KG',
    pricePerKg: 3000,
    estimatedTotal: 30000,
    location: 'Kochi',
  });
  assert.ok(url);
  assert.ok(url.startsWith('https://wa.me/919876543210?text='));
  const decoded = decodeURIComponent(url.split('text=')[1]);
  assert.match(decoded, /Arjun Nair/);
  assert.match(decoded, /10 KG/);
  assert.match(decoded, /₹3,000/);
  assert.equal(buildWhatsAppUrl('', {
    businessName: 'Test',
    customerName: 'A',
    productName: 'P',
    quantity: 1,
    unit: 'KG',
    pricePerKg: 100,
    estimatedTotal: 100,
  }), null);
});

test('Stock adjustments update accurately and block negative quantities', () => {
  const sale = applyStockAdjustment(250, 25, 'deduct');
  assert.equal(sale.nextQty, 225);
  assert.equal(sale.actualDelta, -25);
  assert.equal(sale.error, undefined);

  const negativeAttempt = applyStockAdjustment(20, 25, 'deduct');
  assert.equal(negativeAttempt.nextQty, 20);
  assert.ok(negativeAttempt.error);

  const harvest = applyStockAdjustment(225, 100, 'add');
  assert.equal(harvest.nextQty, 325);
  assert.equal(harvest.actualDelta, 100);

  assert.equal(isLowStock(25, 30), true);
  assert.equal(isLowStock(31, 30), false);
});

test('Enquiry validation catches empty or invalid fields', () => {
  const invalid = validateEnquiryInput({
    customerName: 'A',
    mobileNumber: '123',
    email: 'not-an-email',
    location: '',
    productName: '',
    requiredQuantity: 0,
    unit: 'KG',
  });
  assert.ok(invalid.customerName);
  assert.ok(invalid.mobileNumber);
  assert.ok(invalid.email);
  assert.ok(invalid.location);
  assert.ok(invalid.productName);
  assert.ok(invalid.requiredQuantity);

  const valid = validateEnquiryInput({
    customerName: 'Ramesh Menon',
    mobileNumber: '+91 9847012345',
    email: 'ramesh@spicetraders.in',
    location: 'Ernakulam, Kerala',
    productName: 'Extra Bold 8mm Green Cardamom',
    requiredQuantity: 25,
    unit: 'KG',
  });
  assert.deepEqual(valid, {});
});

test('Spices Board HTML parser extracts auction rows and aggregates trends', () => {
  const sampleHtml = `
    <table>
      <tr>
        <td align="center">1</td>
        <td align="center">10-Dec-2026</td>
        <td>Mas Enterprises, Vandanmettu</td>
        <td align="center">204</td>
        <td align="center">60495.9</td>
        <td align="center">60495.9</td>
        <td align="center">3519.00</td>
        <td align="center">2475.00</td>
        <td align="center">2708.88</td>
      </tr>
      <tr>
        <td align="center">2</td>
        <td align="center">10-Dec-2026</td>
        <td>Header Systems (India) Limited, Nedumkandam</td>
        <td align="center">236</td>
        <td align="center">69402.5</td>
        <td align="center">65664.5</td>
        <td align="center">3109.00</td>
        <td align="center">2326.00</td>
        <td align="center">2657.03</td>
      </tr>
      <tr>
        <td align="center">3</td>
        <td align="center">09-Dec-2026</td>
        <td>Spice More Trading Company, Kumily</td>
        <td align="center">139</td>
        <td align="center">49865.6</td>
        <td align="center">49624</td>
        <td align="center">3104.00</td>
        <td align="center">2274.00</td>
        <td align="center">2684.17</td>
      </tr>
    </table>
  `;

  const parsed: AuctionRecord[] = parseSpicesBoardHtml(sampleHtml);
  assert.equal(parsed.length, 3);
  assert.equal(parsed[0].auctionDateIso, '2026-12-10');
  assert.equal(parsed[0].auctionDateDisplay, '10/12/2026');
  assert.equal(parsed[0].minPrice, 2475);
  assert.equal(parsed[0].maxPrice, 3519);

  const aggregated = aggregateDailyMarketPrices(parsed);
  assert.equal(aggregated.length, 2);
  assert.equal(aggregated[0].auctionDateIso, '2026-12-09');
  assert.equal(aggregated[1].auctionDateIso, '2026-12-10');
  assert.equal(aggregated[1].minPrice, 2326);
  assert.equal(aggregated[1].maxPrice, 3519);

  const trend = computePriceTrend(aggregated);
  assert.equal(trend.previousDateDisplay, '09/12/2026');
  assert.equal(trend.direction, 'down');

  const sevenDays = filterHistoryByRange(aggregated, 7, '2026-12-10');
  assert.equal(sevenDays.length, 2);
});
