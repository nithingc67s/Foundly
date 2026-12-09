import request from 'supertest';
import { connectDatabase, disconnectDatabase } from '../../server/src/config/database.js';
import { createApiApp } from '../../server/src/app.js';
import { Item } from '../../server/src/modules/items/item.model.js';
import { Claim } from '../../server/src/modules/claims/claim.model.js';
import { AuditLog } from '../../server/src/modules/moderation/auditLog.model.js';
import { AdminConfig } from '../../server/src/modules/moderation/adminConfig.model.js';

describe('Foundly Integration Tests — REST API & MongoDB', () => {
  let app;
  let adminToken;

  beforeAll(async () => {
    await connectDatabase();
    app = createApiApp();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  beforeEach(async () => {
    await Promise.all([
      Item.deleteMany({}),
      Claim.deleteMany({}),
      AuditLog.deleteMany({}),
      AdminConfig.deleteMany({}),
    ]);
    adminToken = null;
  });

  test('GET /api/v1/health reports healthy MongoDB connection', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.database).toBe('connected');
  });

  test('submits lost and found items, strips private data publicly, and supports search & pagination', async () => {
    const lostRes = await request(app).post('/api/v1/items/lost').send({
      itemName: 'Blue Ceramic Travel Mug',
      category: 'Other',
      description: 'Lost near Northgate platform bench with stainless steel lid.',
      location: 'Northgate Station',
      lostOrFoundDate: '2026-11-29',
      contactName: 'Samira Patel',
      contactDetails: 'samira@example.com',
      privateIdentifyingInfo: 'Sticker on base says SEATTLE-22',
    });

    expect(lostRes.status).toBe(201);
    expect(lostRes.body.data.itemReference).toMatch(/^FND-/);
    expect(lostRes.body.data.trackingToken).toMatch(/^FNDSEC-/);

    const foundRes = await request(app).post('/api/v1/items/found').send({
      itemName: 'Matte Black Smartwatch',
      category: 'Electronics',
      description: 'Found on bench outside Main Library entrance at noon.',
      location: 'Main Public Library',
      lostOrFoundDate: '2026-11-30',
      contactName: 'Library Desk',
      contactDetails: 'desk@library.example',
      secretCharacteristics: 'Lock screen photo of a golden retriever',
    });

    expect(foundRes.status).toBe(201);
    const foundRef = foundRes.body.data.itemReference;

    const detailRes = await request(app).get(`/api/v1/items/${foundRef}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.data.itemName).toBe('Matte Black Smartwatch');
    expect(detailRes.body.data.encryptedContactDetails).toBeUndefined();
    expect(detailRes.body.data.privateVerificationData).toBeUndefined();
    expect(detailRes.body.data.trackingTokenHash).toBeUndefined();
    expect(detailRes.body.data.contactName).toBeUndefined();

    const searchRes = await request(app).get('/api/v1/items/search').query({ q: 'Smartwatch' });
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data.length).toBe(1);
    expect(searchRes.body.data[0].itemReference).toBe(foundRef);

    const analyticsRes = await request(app).get('/api/v1/analytics/public');
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.data.activeLostReports).toBe(1);
    expect(analyticsRes.body.data.activeFoundReports).toBe(1);
  });

  test('executes full claim verification, tracking verification, approval, and return lifecycle', async () => {
    const foundRes = await request(app).post('/api/v1/items/found').send({
      itemName: 'Brown Leather Cardholder',
      category: 'Wallets and money',
      description: 'Found in Civic Center hallway near auditorium.',
      location: 'Civic Center',
      lostOrFoundDate: '2026-11-30',
      contactName: 'Civic Staff',
      contactDetails: 'staff@civic.example',
      secretCharacteristics: 'Contains transit card ending in 4021',
    });

    const { itemReference, trackingToken } = foundRes.body.data;

    // Submit claim
    const claimRes = await request(app).post(`/api/v1/items/${itemReference}/claims`).send({
      claimantName: 'Elena Vance',
      contactDetails: 'elena.vance@example.com',
      identifyingCharacteristics: 'Transit card inside ends with 4021 and initials E.V.',
      supportingInformation: 'Attended evening seminar.',
    });
    expect(claimRes.status).toBe(201);
    const claimRef = claimRes.body.data.claimReference;
    expect(claimRef).toMatch(/^CLM-/);

    // Duplicate claim from same contact must be rejected
    const dupRes = await request(app).post(`/api/v1/items/${itemReference}/claims`).send({
      claimantName: 'Elena Vance',
      contactDetails: 'elena.vance@example.com',
      identifyingCharacteristics: 'Duplicate attempt with same contact info.',
    });
    expect(dupRes.status).toBe(409);

    // Public tracking must NOT reveal private claim answers
    const pubTrack = await request(app).get(`/api/v1/tracking/${itemReference}`);
    expect(pubTrack.status).toBe(200);
    expect(pubTrack.body.data.currentStatus).toBe('CLAIM_PENDING');
    expect(pubTrack.body.data.claims).toBeUndefined();

    // Wrong secret must fail
    const badVerify = await request(app).post('/api/v1/tracking/verify').send({
      itemReference,
      trackingToken: 'FNDSEC-wrong-secret-token',
    });
    expect(badVerify.status).toBe(401);

    // Valid secret unlocks claims
    const goodVerify = await request(app).post('/api/v1/tracking/verify').send({
      itemReference,
      trackingToken,
    });
    expect(goodVerify.status).toBe(200);
    expect(goodVerify.body.data.claims.length).toBe(1);

    // Approve claim
    const approveRes = await request(app)
      .post(`/api/v1/tracking/claims/${claimRef}/decision`)
      .send({
        itemReference,
        trackingToken,
        decision: 'APPROVED',
        reviewNotes: 'Transit card last digits matched.',
      });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.claimStatus).toBe('APPROVED');

    // Mark returned
    const returnRes = await request(app).patch('/api/v1/tracking/status').send({
      itemReference,
      trackingToken,
      status: 'RETURNED',
    });
    expect(returnRes.status).toBe(200);
    expect(returnRes.body.data.status).toBe('RETURNED');
  });

  test('protects administrative endpoints and enforces bootstrap + bearer auth + audit logs', async () => {
    // Unauthenticated access rejected
    const unauth = await request(app).get('/api/v1/admin/items');
    expect(unauth.status).toBe(401);

    // Setup admin credential once
    const setupRes = await request(app).post('/api/v1/admin/auth/setup').send({
      passcode: 'StrongAdminPasscode2026!',
      operatorName: 'qa-moderator',
    });
    expect(setupRes.status).toBe(201);
    adminToken = setupRes.body.data.token;

    // Second setup attempt must lock out
    const secondSetup = await request(app).post('/api/v1/admin/auth/setup').send({
      passcode: 'AnotherPasscode2026!',
    });
    expect(secondSetup.status).toBe(409);

    // Create item and moderate via admin endpoint
    const lostRes = await request(app).post('/api/v1/items/lost').send({
      itemName: 'Spam Test Item',
      category: 'Other',
      description: 'Item created to test administrative moderation and audit logs.',
      location: 'Downtown Plaza',
      lostOrFoundDate: '2026-11-30',
      contactName: 'Tester',
      contactDetails: 'tester@example.com',
    });
    const ref = lostRes.body.data.itemReference;

    const patchRes = await request(app)
      .patch(`/api/v1/admin/items/${ref}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'ARCHIVED', isFlaggedSpam: true, moderationNotes: 'Test moderation' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.status).toBe('ARCHIVED');

    const analyticsRes = await request(app)
      .get('/api/v1/admin/analytics')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.data.recentAuditLogs.length).toBeGreaterThanOrEqual(2);
  });
});
