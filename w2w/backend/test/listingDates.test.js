import test from 'node:test'
import assert from 'node:assert/strict'
import {dateAsDate, dateComparison, effectiveExpiryDate, getManualDates, hasDateMismatch, normalizeDate} from '../src/utils/listingDates.js'
import {Listing} from '../src/models/index.js'

test('normalizes ISO and day-first label dates without accepting impossible dates', () => {
  assert.equal(normalizeDate('2026-12-20'), '2026-12-20')
  assert.equal(normalizeDate('20/12/2026'), '2026-12-20')
  assert.equal(normalizeDate('2026-12-20T00:00:00.000Z'), '2026-12-20')
  assert.equal(normalizeDate('31/02/2026'), '')
})

test('keeps EXP and Use By separate and uses the earliest strict distribution date', () => {
  const manual = getManualDates({manualDates: {
    manufacturingDate: '2026-11-01',
    expiryDate: '2026-12-20',
    bestBeforeDate: '2026-12-10',
    useByDate: '2026-12-15'
  }})
  assert.equal(manual.expiryDate, '2026-12-20')
  assert.equal(manual.bestBeforeDate, '2026-12-10')
  assert.equal(manual.useByDate, '2026-12-15')
  assert.equal(effectiveExpiryDate(manual), '2026-12-15')
  assert.equal(dateAsDate('2026-11-01').toISOString(), '2026-11-01T00:00:00.000Z')
})

test('compares interpreted dates and holds mismatches or ambiguous OCR text for review', () => {
  const manual = {manufacturingDate: '2026-11-10', expiryDate: '2026-12-20', bestBeforeDate: '', useByDate: ''}
  const label = {
    manufacturingDate: '2026-11-10',
    expiryDate: '2026-12-10',
    dateEvidence: {
      manufacturingDate: {rawText: 'MFG 10/11/2026'},
      expiryDate: {rawText: 'EXP 10/12/2026'},
      bestBeforeDate: {rawText: 'BB 15/12/2026'}
    }
  }
  const result = dateComparison(manual, label)
  assert.equal(result.manufacturingDateStatus, 'match')
  assert.equal(result.expiryDateStatus, 'mismatch')
  assert.equal(result.bestBeforeDateStatus, 'requires_verification')
  assert.equal(result.overallStatus, 'requires_verification')
  assert.equal(hasDateMismatch(result), true)
  const confirmed = dateComparison(manual, label, true)
  assert.equal(confirmed.overallStatus, 'manually_verified')
  assert.equal(confirmed.manuallyConfirmed, true)
})

test('listing schema declares separate image and analysis fields', () => {
  for (const path of [
    'productImages.0.url',
    'productImages.0.publicId',
    'foodConditionImage.url',
    'labelImage.publicId',
    'manualDates.expiryDate',
    'labelData.extractedText',
    'aiInspection.moldDetected',
    'dateVerification.overallStatus',
    'distributionBlocked'
  ]) assert.ok(Listing.schema.path(path), `Missing Listing schema path ${path}`)
})
