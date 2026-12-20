import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_PATTERN, matches, redact, validate } from '../lib/patterns.js';

const base = 'file:///Users/someone/Library/Application%20Support/PaloAltoNetworks/GlobalProtect';

test('matches the SAML post page for any number and user', () => {
  assert.ok(matches(`${base}/_samlpost_1441.html`, [DEFAULT_PATTERN]));
  assert.ok(matches(`${base}/_samlpost_7.html`, [DEFAULT_PATTERN]));
  assert.ok(matches(`${base}/_samlpost_1441.html?x=1#y`, [DEFAULT_PATTERN]));
  assert.ok(matches(`${base.replace('someone', 'other')}/_SAMLPOST_1.HTML`, [DEFAULT_PATTERN]));
});

test('does not match other pages', () => {
  assert.ok(!matches(`${base}/_samlpost_.html`, [DEFAULT_PATTERN]));
  assert.ok(!matches(`${base}/_samlpost_12.html.txt`, [DEFAULT_PATTERN]));
  assert.ok(!matches(`${base}/other.html`, [DEFAULT_PATTERN]));
  assert.ok(!matches('file:///Users/someone/Documents/_samlpost_1.html', [DEFAULT_PATTERN]));
  assert.ok(!matches('https://example.com/PaloAltoNetworks/GlobalProtect/_samlpost_1.html', [DEFAULT_PATTERN]));
  assert.ok(!matches('', [DEFAULT_PATTERN]));
});

test('invalid patterns are ignored when matching and reported by validate', () => {
  assert.ok(validate('(') !== null);
  assert.equal(validate('^https://sso\\.example\\.com/'), null);
  assert.ok(!matches('https://a.example/', ['(']));
});

test('redact strips query and fragment', () => {
  assert.equal(redact('https://sso.example.com/login?SAMLRequest=abc#x'), 'https://sso.example.com/login');
  assert.equal(redact('file:///a/b.html'), 'file:///a/b.html');
});
