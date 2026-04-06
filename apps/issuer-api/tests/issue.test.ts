import request from 'supertest';

import { createApp } from '../src/app';
import { createTestContext } from './testContext';

describe('POST /v1/credentials/issue', () => {
  it('issues Aadhaar credential successfully', async () => {
    const context = createTestContext();
    const app = createApp(context.deps);

    const response = await request(app).post('/v1/credentials/issue').send({
      credentialType: 'AadhaarVC',
      subjectDid: context.subjectDid,
      nameHash: 'a'.repeat(64),
      dateOfBirth: 631152000,
      gender: 'M',
      stateName: 'Maharashtra',
      stateCode: 27,
      pincode: '400001'
    });

    expect(response.status).toBe(201);
    expect(response.body.credentialType).toBe('AadhaarVC');
    expect(response.body.vcJwt).toMatch(/^ey/);
    expect(response.body.encryptedCid).toContain('bafy');
    expect(response.body.statusListIndex).toBe(0);
  });

  it('issues PAN credential successfully', async () => {
    const context = createTestContext();
    const app = createApp(context.deps);

    const response = await request(app).post('/v1/credentials/issue').send({
      credentialType: 'PANVC',
      subjectDid: context.subjectDid,
      panHash: 'b'.repeat(64),
      fullName: 'Asha Verma',
      dob: 631152000,
      aadhaarLinked: true
    });

    expect(response.status).toBe(201);
    expect(response.body.credentialType).toBe('PANVC');
    expect(response.body.statusListIndex).toBe(0);
  });

  it('returns 400 for missing credentialType', async () => {
    const context = createTestContext();
    const app = createApp(context.deps);

    const response = await request(app).post('/v1/credentials/issue').send({
      subjectDid: context.subjectDid
    });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('VALIDATION_ERROR');
  });

  it('returns 400 for invalid DID', async () => {
    const context = createTestContext();
    const app = createApp(context.deps);

    const response = await request(app).post('/v1/credentials/issue').send({
      credentialType: 'AadhaarVC',
      subjectDid: 'did:ethr:sepolia:not-valid',
      nameHash: 'a'.repeat(64),
      dateOfBirth: 631152000,
      gender: 'M',
      stateName: 'Maharashtra',
      stateCode: 27,
      pincode: '400001'
    });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('VALIDATION_ERROR');
  });

  it('returns 400 for invalid pincode', async () => {
    const context = createTestContext();
    const app = createApp(context.deps);

    const response = await request(app).post('/v1/credentials/issue').send({
      credentialType: 'AadhaarVC',
      subjectDid: context.subjectDid,
      nameHash: 'a'.repeat(64),
      dateOfBirth: 631152000,
      gender: 'M',
      stateName: 'Maharashtra',
      stateCode: 27,
      pincode: '400'
    });

    expect(response.status).toBe(400);
  });

  it('returns 400 for invalid stateCode', async () => {
    const context = createTestContext();
    const app = createApp(context.deps);

    const response = await request(app).post('/v1/credentials/issue').send({
      credentialType: 'AadhaarVC',
      subjectDid: context.subjectDid,
      nameHash: 'a'.repeat(64),
      dateOfBirth: 631152000,
      gender: 'M',
      stateName: 'Maharashtra',
      stateCode: 99,
      pincode: '400001'
    });

    expect(response.status).toBe(400);
  });

  it('returns 400 for invalid panHash', async () => {
    const context = createTestContext();
    const app = createApp(context.deps);

    const response = await request(app).post('/v1/credentials/issue').send({
      credentialType: 'PANVC',
      subjectDid: context.subjectDid,
      panHash: '1234',
      fullName: 'Asha Verma',
      dob: 631152000,
      aadhaarLinked: true
    });

    expect(response.status).toBe(400);
  });

  it('rolls back status assignment when signing fails', async () => {
    const context = createTestContext({
      signCredentialJwt: async () => {
        throw new Error('sign failed');
      }
    });
    const app = createApp(context.deps);

    const before = context.deps.getAllStatuses().length;

    const response = await request(app).post('/v1/credentials/issue').send({
      credentialType: 'PANVC',
      subjectDid: context.subjectDid,
      panHash: 'b'.repeat(64),
      fullName: 'Asha Verma',
      dob: 631152000,
      aadhaarLinked: true
    });

    const after = context.deps.getAllStatuses().length;
    expect(response.status).toBe(500);
    expect(after).toBe(before);
  });

  it('rolls back status assignment when DID resolution fails', async () => {
    const context = createTestContext({
      resolveDidDocument: async () => {
        throw new Error('resolve failed');
      }
    });
    const app = createApp(context.deps);

    const before = context.deps.getAllStatuses().length;

    const response = await request(app).post('/v1/credentials/issue').send({
      credentialType: 'PANVC',
      subjectDid: context.subjectDid,
      panHash: 'b'.repeat(64),
      fullName: 'Asha Verma',
      dob: 631152000,
      aadhaarLinked: true
    });

    const after = context.deps.getAllStatuses().length;
    expect(response.status).toBe(500);
    expect(after).toBe(before);
  });

  it('rolls back status assignment when key extraction fails', async () => {
    const context = createTestContext({
      extractPublicKeyHexFromDidDocument: () => {
        throw new Error('key extraction failed');
      }
    });
    const app = createApp(context.deps);

    const before = context.deps.getAllStatuses().length;

    const response = await request(app).post('/v1/credentials/issue').send({
      credentialType: 'PANVC',
      subjectDid: context.subjectDid,
      panHash: 'b'.repeat(64),
      fullName: 'Asha Verma',
      dob: 631152000,
      aadhaarLinked: true
    });

    const after = context.deps.getAllStatuses().length;
    expect(response.status).toBe(500);
    expect(after).toBe(before);
  });

  it('rolls back status assignment when IPFS upload fails', async () => {
    const context = createTestContext({
      uploadToIPFS: async () => {
        throw new Error('ipfs failed');
      }
    });
    const app = createApp(context.deps);

    const before = context.deps.getAllStatuses().length;

    const response = await request(app).post('/v1/credentials/issue').send({
      credentialType: 'PANVC',
      subjectDid: context.subjectDid,
      panHash: 'b'.repeat(64),
      fullName: 'Asha Verma',
      dob: 631152000,
      aadhaarLinked: true
    });

    const after = context.deps.getAllStatuses().length;
    expect(response.status).toBe(500);
    expect(after).toBe(before);
  });

  it('rolls back status assignment when audit log fails', async () => {
    const context = createTestContext({
      auditTrail: {
        logIssuance: async () => {
          throw new Error('audit failed');
        },
        logRevocation: async () => ({ hash: '0xunused' })
      }
    });
    const app = createApp(context.deps);

    const before = context.deps.getAllStatuses().length;

    const response = await request(app).post('/v1/credentials/issue').send({
      credentialType: 'PANVC',
      subjectDid: context.subjectDid,
      panHash: 'b'.repeat(64),
      fullName: 'Asha Verma',
      dob: 631152000,
      aadhaarLinked: true
    });

    const after = context.deps.getAllStatuses().length;
    expect(response.status).toBe(500);
    expect(after).toBe(before);
  });

  it('increments statusListIndex over multiple issuances', async () => {
    const context = createTestContext();
    const app = createApp(context.deps);

    const reqBody = {
      credentialType: 'PANVC',
      subjectDid: context.subjectDid,
      panHash: 'b'.repeat(64),
      fullName: 'Asha Verma',
      dob: 631152000,
      aadhaarLinked: true
    };

    const first = await request(app).post('/v1/credentials/issue').send(reqBody);
    const second = await request(app).post('/v1/credentials/issue').send(reqBody);

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(first.body.statusListIndex).toBe(0);
    expect(second.body.statusListIndex).toBe(1);
  });

  it('returns issuedAt and credentialType fields', async () => {
    const context = createTestContext();
    const app = createApp(context.deps);

    const response = await request(app).post('/v1/credentials/issue').send({
      credentialType: 'PANVC',
      subjectDid: context.subjectDid,
      panHash: 'b'.repeat(64),
      fullName: 'Asha Verma',
      dob: 631152000,
      aadhaarLinked: true
    });

    expect(response.status).toBe(201);
    expect(typeof response.body.issuedAt).toBe('string');
    expect(response.body.credentialType).toBe('PANVC');
  });

  it('returns structured fieldErrors on validation failure', async () => {
    const context = createTestContext();
    const app = createApp(context.deps);

    const response = await request(app).post('/v1/credentials/issue').send({
      credentialType: 'AadhaarVC',
      subjectDid: context.subjectDid,
      nameHash: 'bad-hash',
      dateOfBirth: -1,
      gender: 'X',
      stateName: '',
      stateCode: 50,
      pincode: 'abc'
    });

    expect(response.status).toBe(400);
    expect(Array.isArray(response.body.fieldErrors)).toBe(true);
    expect(response.body.fieldErrors.length).toBeGreaterThan(0);
  });
});
