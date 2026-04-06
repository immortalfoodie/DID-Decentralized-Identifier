import { keccak256, toUtf8Bytes } from 'ethers';

export type StatusAssignment = {
  listId: string;
  index: number;
};

const STATUS_LIST_ID = keccak256(toUtf8Bytes('did-vault-issuer-v1'));
const statusMap = new Map<string, StatusAssignment>();
let nextIndex = 0;

export function assignStatus(credentialId: string): StatusAssignment {
  if (statusMap.has(credentialId)) {
    return statusMap.get(credentialId) as StatusAssignment;
  }

  const assignment: StatusAssignment = {
    listId: STATUS_LIST_ID,
    index: nextIndex
  };

  statusMap.set(credentialId, assignment);
  nextIndex += 1;

  return assignment;
}

export function getStatus(credentialId: string): StatusAssignment | undefined {
  return statusMap.get(credentialId);
}

export function getAllStatuses(): Array<{ credentialId: string; listId: string; index: number }> {
  return Array.from(statusMap.entries()).map(([credentialId, assignment]) => ({
    credentialId,
    listId: assignment.listId,
    index: assignment.index
  }));
}

export function unassignStatus(credentialId: string): void {
  statusMap.delete(credentialId);
}

export { STATUS_LIST_ID };
