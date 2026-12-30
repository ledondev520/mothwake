(function (root) {
  'use strict';

  function isAllowedRuntimeResource(resourceName, pageHref) {
    if (!resourceName) return true;
    let resource;
    let page;
    try {
      page = new URL(pageHref || (root && root.location && root.location.href) || 'file:///mothwake/index.html');
      resource = new URL(resourceName, page.href);
    } catch {
      return false;
    }
    if (resource.protocol === 'file:' || resource.protocol === 'data:') return true;
    if (resource.protocol === 'http:' || resource.protocol === 'https:') {
      return resource.origin === page.origin;
    }
    return false;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {isAllowedRuntimeResource};
  }
  if (!root || !root.location) return;
  if (new URLSearchParams(root.location.search).get('qa') !== '1') return;

  const errors = [];
  const failures = [];
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const fail = message => failures.push(String(message));
  const check = (condition, message) => { if (!condition) fail(message); };
  const reportError = event => {
    const value = event?.error?.stack || event?.message || event?.reason || event;
    errors.push(String(value));
  };
  root.addEventListener('error', reportError);
  root.addEventListener('unhandledrejection', reportError);

  async function waitFor(selector, timeout = 1800) {
    const started = performance.now();
    while (performance.now() - started < timeout) {
      const node = document.querySelector(selector);
      if (node) return node;
      await wait(25);
    }
    return null;
  }

  async function run() {
    try {
      const status = document.querySelector('#status');
      const play = await waitFor('button[data-action="go"]');
      check(status, 'status node missing');
      check(play, 'home play control missing');
      check(document.querySelector('canvas'), 'canvas missing');
      check(document.querySelector('button[data-action="map"]'), 'garden control missing');
      check(document.querySelector('button[data-action="wild"]'), 'endless control missing');

      const resources = performance.getEntriesByType('resource').map(entry => entry.name);
      check(resources.every(name => isAllowedRuntimeResource(name, root.location.href)),
        'non-local resource observed: ' + resources.join(','));

      play.click();
      await wait(100);
      check(status?.textContent.includes('First Light'), 'play did not enter First Light');
      const tile = await waitFor('button[data-action^="tile"]');
      check(tile, 'flower control missing after play');
      tile?.click();
      await wait(900);
      check(status?.textContent.includes('First Light'), 'game status lost after first tap');

      document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
      await wait(100);
      check(status?.textContent.includes('pause'), 'Escape did not pause the game');

      const payload = {
        ok: errors.length === 0 && failures.length === 0,
        errors,
        failures,
        resources,
        status: status?.textContent || ''
      };
      const node = document.createElement('pre');
      node.id = 'qa-results';
      node.textContent = JSON.stringify(payload);
      document.body.appendChild(node);
    } catch (error) {
      const node = document.createElement('pre');
      node.id = 'qa-results';
      node.textContent = JSON.stringify({ok: false, errors: [String(error)], failures});
      document.body.appendChild(node);
    }
  }
  setTimeout(run, 120);
})(typeof window === 'undefined' ? null : window);
