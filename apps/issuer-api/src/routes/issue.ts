import { randomUUID } from 'node:crypto';

import { encryptECIES, hashCredentialId, hashString } from '@did-vault/crypto';
import type {
  AadhaarCredentialSubject,
  PANCredentialSubject,
  W3CVerifiableCredential
} from '@did-vault/vc-types';
import { Router } from 'express';

import type { IssuerApiDependencies } from '../types';
import { DID_ETHR_REGEX, issueRequestSchema } from '../validation';

export function createIssueRouter(deps: IssuerApiDependencies): Router {
  const router = Router();

  router.post('/', async (req, res, next) => {
    const parsed = issueRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Validation failed',
        code: 'VALIDATION_ERROR',
        fieldErrors: parsed.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message
        }))
      });
      return;
    }

    const requestData = parsed.data;
    if (!DID_ETHR_REGEX.test(requestData.subjectDid)) {
      res.status(400).json({
        error: 'Invalid subject DID format',
        code: 'INVALID_DID',
        field: 'subjectDid'
      });
      return;
    }

    const credentialId = `urn:uuid:${randomUUID()}`;
    const issuedAt = new Date().toISOString();
    let statusAssigned = false;

    try {
      const statusAssignment = deps.assignStatus(credentialId);
      statusAssigned = true;

      const credentialSubject: AadhaarCredentialSubject | PANCredentialSubject =
        requestData.credentialType === 'AadhaarVC'
          ? {
              id: requestData.subjectDid,
              nameHash: requestData.nameHash,
              dateOfBirth: requestData.dateOfBirth,
              gender: requestData.gender,
              stateName: requestData.stateName,
              stateCode: requestData.stateCode,
              pincode: requestData.pincode
            }
          : {
              id: requestData.subjectDid,
              panHash: requestData.panHash,
              fullName: requestData.fullName,
              dob: requestData.dob,
              aadhaarLinked: requestData.aadhaarLinked
            };

      const credential: W3CVerifiableCredential = {
        '@context': ['https://www.w3.org/2018/credentials/v1'],
        id: credentialId,
        type: ['VerifiableCredential', requestData.credentialType],
        issuer: deps.issuerDid,
        issuanceDate: issuedAt,
        expirationDate: requestData.expirationDate,
        credentialSubject,
        credentialStatus: {
          id: `${statusAssignment.listId}#${statusAssignment.index}`,
          type: 'StatusList2021Entry',
          statusListIndex: String(statusAssignment.index),
          statusListCredential: statusAssignment.listId
        }
      };

      const vcJwt = await deps.signCredentialJwt(credential);
      const didDocument = await deps.resolveDidDocument(requestData.subjectDid);
      const subjectPublicKeyHex = deps.extractPublicKeyHexFromDidDocument(didDocument);

      const encryptedJwt = await encryptECIES(subjectPublicKeyHex, new TextEncoder().encode(vcJwt));
      const encryptedCid = await deps.uploadToIPFS(encryptedJwt);

      const issuanceTx = await deps.auditTrail.logIssuance(
        hashCredentialId(credentialId),
        `0x${hashString(requestData.subjectDid)}`
      );
      if (issuanceTx.wait) {
        await issuanceTx.wait();
      }

      if (deps.recordTransaction) {
        try {
          const blockNumber = await deps.provider.getBlockNumber();
          await deps.recordTransaction({
            txType: 'issuance-audit',
            txHash: issuanceTx.hash,
            credentialId,
            network: deps.network,
            chainId: deps.chainId,
            contract: 'AuditTrail',
            subjectDid: requestData.subjectDid,
            issuerDid: deps.issuerDid,
            blockNumber,
            recordedAt: new Date().toISOString()
          });
        } catch (recordError) {
          console.warn('[issuer-api:journal] failed to record issuance tx', recordError);
        }
      }

      res.status(201).json({
        vcJwt,
        encryptedCid,
        credentialId,
        statusListIndex: statusAssignment.index,
        issuedAt,
        credentialType: requestData.credentialType
      });
    } catch (error) {
      if (statusAssigned) {
        deps.unassignStatus(credentialId);
      }
      next(error);
    }
  });

  return router;
}
