/*
 * auth.js — password check (方案 A: front-end only "mood lock").
 * No plaintext password is stored anywhere on the site: only SHA-256(normalized + SALT).
 * Rules: trim leading/trailing whitespace, ignore letter case.
 */
(function (root) {
  'use strict';

  var SALT = 'xiaoyu-merry-christmas';
  // SHA-256(normalized password + SALT). Only the digest is stored -- never the plaintext.
  var PASSWORD_HASH = 'e1beca012f3d4c3f883d58b24c8acdb69b160d7a754d22e243e4793cd7558a23';
  var STORAGE_KEY = 'xy_unlocked';

  function normalizePassword(input) {
    if (typeof input !== 'string') { return ''; }
    return input.replace(/^[\s\uFEFF\u00A0\u3000]+|[\s\uFEFF\u00A0\u3000]+$/g, '').toLowerCase();
  }

  function hashNormalized(normalized) {
    return root.Sha256.hashHex(normalized + SALT);
  }

  function verifyPassword(input) {
    var norm = normalizePassword(input);
    if (!norm) { return false; }
    return hashNormalized(norm) === PASSWORD_HASH;
  }

  var api = {
    SALT: SALT,
    STORAGE_KEY: STORAGE_KEY,
    normalizePassword: normalizePassword,
    verifyPassword: verifyPassword,
    // exposed for tests only
    _hashNormalized: hashNormalized
  };

  if (root) { root.XyAuth = api; }
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
