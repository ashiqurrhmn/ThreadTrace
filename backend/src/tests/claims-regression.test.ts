import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AudienceProxy } from '../patterns/audienceProxy';
import { ClaimVerificationVisitor, FootprintRollupVisitor } from '../patterns/lineageVisitor';
import { LotLineageNode, LineageEvidenceSummary } from '../patterns/lotComposite';
import { getAllocationStrategy } from '../patterns/allocationStrategy';
import type { CachedPassportEntry } from '../ports/cache.port';
import type { PassportPayload } from '../patterns/passportBuilder';

const now = new Date('2026-12-08T00:00:00Z');
function evidence(id: string, validFrom = '2026-01-01T00:00:00Z'): LineageEvidenceSummary {
  return { id, certificateNumber: id, certTypeCode: 'GRS', certTypeName: 'GRS', claimTag: 'RECYCLED', certifiedPercent: 100, issuer: 'Test', scope: 'Test', validFrom, validUntil: '2027-01-01T00:00:00Z', status: 'VALID', partyId: null, lotId: null };
}
function lot(id: string, root: boolean, evidences: LineageEvidenceSummary[] = []): LotLineageNode {
  return new LotLineageNode({ id, lotCode: id, materialType: 'Test', styleCode: null, status: 'RECEIVED', quantity: 100, unit: 'KG', weightKg: 100, pieceCount: 100, isRootSource: root, claimedOrganicPct: 0, claimedRecycledPct: 0, events: [], evidences });
}
function link(child: LotLineageNode, parent: LotLineageNode, weight = 50) {
  child.addParent(parent, { processStep: 'SEW', allocatedWeightKg: weight, allocatedPieces: null, allocationRatio: weight / 100 });
}

test('orphan input is counted as uncertified rather than omitted', () => {
  const parent = lot('certified', true, [evidence('valid')]);
  const orphan = lot('orphan', false);
  const child = lot('merged', false);
  link(child, parent); link(child, orphan);
  const visitor = new ClaimVerificationVisitor(now); child.accept(visitor);
  assert.equal(visitor.getResult(0, 100).certifiedRecycledPct, 50);
});

test('a certificate is not valid before its start date', () => {
  const root = lot('future', true, [evidence('future', '2026-12-09T00:00:00Z')]);
  const visitor = new ClaimVerificationVisitor(now); root.accept(visitor);
  assert.equal(visitor.getResult(0, 100).certifiedRecycledPct, 0);
});

test('shared lineage contributes once per distinct path', () => {
  const root = lot('root', true, [evidence('valid')]);
  root.events.push({ id: 'event', eventType: 'CUT', partyId: 'p', partyName: 'p', partyType: 'FACTORY', partyCity: 'c', partyCountry: 'c', inputWeightKg: 100, outputWeightKg: 100, lossPercent: 0, massBalanceStatus: 'OK', waterLiters: 100, energyKwh: 0, co2eKg: 0, occurredAt: now.toISOString() });
  const left = lot('left', false), right = lot('right', false), child = lot('child', false);
  link(left, root); link(right, root); link(child, left); link(child, right);
  const visitor = new FootprintRollupVisitor(getAllocationStrategy('MASS')); child.accept(visitor);
  assert.equal(visitor.getResult(1).totalWaterLiters, 50);
});

test('cache withholds recycled claims when any supporting certificate expires', () => {
  const entry: CachedPassportEntry = { passportCode: 'DPP', version: 1, etag: 'x', availableVersions: [1], cachedAt: now.toISOString(), publicPayload: { verifiedClaims: { recycledPct: 80, organicPct: 0, badges: ['Verified 80% Recycled'] }, certifications: [{ id: 'old', validUntil: '2026-01-01T00:00:00Z' }, { id: 'valid', validUntil: '2027-01-01T00:00:00Z' }] }, evidenceSnapshot: [
    { id: 'old', certificateNumber: 'old', certTypeCode: 'GRS', claimTag: 'RECYCLED', issuer: 'Test', validUntil: '2026-01-01T00:00:00Z', status: 'VALID' },
    { id: 'valid', certificateNumber: 'valid', certTypeCode: 'GRS', claimTag: 'RECYCLED', issuer: 'Test', validUntil: '2027-01-01T00:00:00Z', status: 'VALID' },
  ] };
  const result = AudienceProxy.applyRealtimeExpiryFilter(entry, now) as { verifiedClaims: { recycledPct: number; badges: string[] }; certifications: Array<{ id: string }> };
  assert.equal(result.verifiedClaims.recycledPct, 0);
  assert.deepEqual(result.verifiedClaims.badges, []);
  assert.deepEqual(result.certifications.map((item) => item.id), ['valid']);
});

test('public passport removes confidential keys nested in custom data', () => {
  const payload = { passportCode: 'DPP', version: 1, styleCode: 'S', shipmentRef: 'S', brandName: 'B', brandCountry: 'BD', lotCode: 'L', materialType: 'M', fibreComposition: [], verifiedClaims: { organicPct: 0, recycledPct: 0, badges: [] }, originByProcessStep: [], certifications: [], footprint: {} as PassportPayload['footprint'], careAndRepair: { nested: { contactEmail: 'private@example.test', instruction: 'wash' } }, endOfLifeGuidance: {}, customFields: { inner: [{ workerCount: 42, safe: true }] }, integrity: { verified: false, eventsChecked: 0, integrityHash: '' }, publishedAt: now.toISOString() } satisfies PassportPayload;
  const result = AudienceProxy.projectPassportForPublic(payload);
  assert.deepEqual(AudienceProxy.scanForConfidentialFields(result), []);
  assert.deepEqual(result.customFields, { inner: [{ safe: true }] });
});
