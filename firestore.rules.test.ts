/**
 * Security Rules Specification Verification Matrix for Global AI Product Hunter
 * Maps the 12 adversarial payloads from security_spec.md to rule invariants in firestore.rules.
 */
export interface RuleTestCase {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  enforcedBy: string;
}

export const DIRTY_DOZEN_TESTS: RuleTestCase[] = [
  { id: 1, name: 'Unauthenticated create', collection: 'savedProducts', operation: 'create', expected: 'PERMISSION_DENIED', enforcedBy: 'isVerifiedUser()' },
  { id: 2, name: 'Unverified email spoof', collection: 'users', operation: 'create', expected: 'PERMISSION_DENIED', enforcedBy: 'request.auth.token.email_verified == true' },
  { id: 3, name: 'Cross-user PII read', collection: 'users', operation: 'get', expected: 'PERMISSION_DENIED', enforcedBy: 'isOwner(userId)' },
  { id: 4, name: 'Unscoped collection list', collection: 'savedProducts', operation: 'list', expected: 'PERMISSION_DENIED', enforcedBy: 'resource.data.ownerId == request.auth.uid' },
  { id: 5, name: 'Owner identity spoofing', collection: 'savedProducts', operation: 'create', expected: 'PERMISSION_DENIED', enforcedBy: 'data.ownerId == request.auth.uid' },
  { id: 6, name: 'Shadow field injection', collection: 'adPosters', operation: 'create', expected: 'PERMISSION_DENIED', enforcedBy: 'data.keys().hasOnly(...)' },
  { id: 7, name: 'Immutable ownerId mutation', collection: 'savedProducts', operation: 'update', expected: 'PERMISSION_DENIED', enforcedBy: 'incoming().ownerId == existing().ownerId' },
  { id: 8, name: 'Client-forged createdAt timestamp', collection: 'dailyReports', operation: 'create', expected: 'PERMISSION_DENIED', enforcedBy: 'incoming().createdAt == request.time' },
  { id: 9, name: 'Path variable ID poisoning', collection: 'savedProducts', operation: 'create', expected: 'PERMISSION_DENIED', enforcedBy: 'isValidId(itemId)' },
  { id: 10, name: 'Oversized string payload', collection: 'adPosters', operation: 'create', expected: 'PERMISSION_DENIED', enforcedBy: 'data.headline.size() <= 200' },
  { id: 11, name: 'Unbounded array injection', collection: 'adPosters', operation: 'create', expected: 'PERMISSION_DENIED', enforcedBy: 'data.benefits.size() <= 6' },
  { id: 12, name: 'Invalid status enum / terminal lock bypass', collection: 'publishHistory', operation: 'update', expected: 'PERMISSION_DENIED', enforcedBy: 'status in [...] && existing().status != "published"' }
];
