import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rules = fs.readFileSync('firestore.rules', 'utf8');

test('Firestore security rules include all 8 required collections and security invariants', () => {
  const requiredMatches = [
    'match /products/{productId}',
    'match /inventory/{inventoryId}',
    'match /marketPrices/{priceId}',
    'match /customerEnquiries/{enquiryId}',
    'match /orders/{orderId}',
    'match /admins/{adminId}',
    'match /businessSettings/{settingId}',
    'match /stockHistory/{historyId}',
  ];

  for (const m of requiredMatches) {
    assert.ok(rules.includes(m), `Missing match block: ${m}`);
  }

  // Dirty Dozen invariant checks in static rules
  assert.ok(rules.includes('allow read, write: if false;'), 'Global default deny missing');
  assert.ok(rules.includes('request.auth.token.email_verified == true'), 'Email verification check missing');
  assert.ok(rules.includes("incoming().status == 'New Enquiry'"), 'Customer enquiry initial status lock missing');
  assert.ok(rules.includes('allow get: if isAdmin() && isValidId(enquiryId);'), 'Customer enquiry PII isolation missing');
  assert.ok(rules.includes('allow list: if isAdmin();'), 'Customer enquiry list PII isolation missing');
  assert.ok(rules.includes('data.availableQuantity >= 0'), 'Non-negative stock constraint missing');
  assert.ok(rules.includes('incoming().createdAt == existing().createdAt'), 'Immutable createdAt check missing');
});
