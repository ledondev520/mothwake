'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {isAllowedRuntimeResource} = require('../src/browser_qa.js');

test('file pages allow file, data and same-page relative resources', () => {
  const page = 'file:///tmp/mothwake/index.html?qa=1';
  assert.equal(isAllowedRuntimeResource('file:///tmp/mothwake/src/main.js', page), true);
  assert.equal(isAllowedRuntimeResource('data:text/javascript,void 0', page), true);
  assert.equal(isAllowedRuntimeResource('src/main.js', page), true);
});

test('file pages reject remote resources', () => {
  const page = 'file:///tmp/mothwake/index.html?qa=1';
  assert.equal(isAllowedRuntimeResource('https://cdn.example.test/main.js', page), false);
  assert.equal(isAllowedRuntimeResource('http://127.0.0.1:8000/main.js', page), false);
});

test('https pages allow current-origin resources', () => {
  const page = 'https://withkeya.com/play/mothwake/index.html?qa=1';
  assert.equal(isAllowedRuntimeResource('https://withkeya.com/play/mothwake/src/main.js', page), true);
  assert.equal(isAllowedRuntimeResource('/play/mothwake/src/main.js', page), true);
  assert.equal(isAllowedRuntimeResource('data:text/javascript,void 0', page), true);
});

test('https pages reject cross-origin and downgrade resources', () => {
  const page = 'https://withkeya.com/play/mothwake/index.html?qa=1';
  assert.equal(isAllowedRuntimeResource('https://cdn.example.test/main.js', page), false);
  assert.equal(isAllowedRuntimeResource('http://withkeya.com/play/mothwake/src/main.js', page), false);
  assert.equal(isAllowedRuntimeResource('wss://withkeya.com/play/mothwake/socket', page), false);
});

test('http pages allow their own origin only', () => {
  const page = 'http://127.0.0.1:8000/index.html?qa=1';
  assert.equal(isAllowedRuntimeResource('http://127.0.0.1:8000/src/main.js', page), true);
  assert.equal(isAllowedRuntimeResource('http://localhost:8000/src/main.js', page), false);
});

test('unsupported protocols fail closed', () => {
  const page = 'https://withkeya.com/play/mothwake/index.html?qa=1';
  assert.equal(isAllowedRuntimeResource('ws://withkeya.com/socket', page), false);
  assert.equal(isAllowedRuntimeResource('blob:https://withkeya.com/id', page), false);
  assert.equal(isAllowedRuntimeResource('javascript:alert(1)', page), false);
});

test('empty resource names are harmless', () => {
  const page = 'https://withkeya.com/play/mothwake/index.html?qa=1';
  assert.equal(isAllowedRuntimeResource('', page), true);
  assert.equal(isAllowedRuntimeResource(null, page), true);
});

test('malformed resource names fail closed', () => {
  const page = 'https://withkeya.com/play/mothwake/index.html?qa=1';
  assert.equal(isAllowedRuntimeResource('https://[bad', page), false);
  assert.equal(isAllowedRuntimeResource('https://', page), false);
});
