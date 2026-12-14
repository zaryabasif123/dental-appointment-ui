import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isValidEmail, isValidDate, isValidTime, isPast } from '../src/utils/validators.js'

test('accepts normal emails and rejects broken ones', () => {
  assert.equal(isValidEmail('amy@example.com'), true)
  assert.equal(isValidEmail('amy@'), false)
  assert.equal(isValidEmail('not an email'), false)
})

test('dates must look like YYYY-MM-DD and be real', () => {
  assert.equal(isValidDate('2026-12-31'), true)
  assert.equal(isValidDate('31-12-2026'), false)
  assert.equal(isValidDate('2026-13-45'), false)
})

test('times must look like HH:mm', () => {
  assert.equal(isValidTime('09:30'), true)
  assert.equal(isValidTime('24:00'), false)
  assert.equal(isValidTime('9:30'), false)
})

test('spots slots that are already in the past', () => {
  assert.equal(isPast('2000-01-01', '09:00'), true)
  assert.equal(isPast('2999-01-01', '09:00'), false)
})