// Loads the data files and js/core.js in Node, as the page does, for the tests and build scripts in this folder.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

// Load the data files and core.js as the page does, with a stand-in for the browser's storage and address.
export function load(saved = {}) {
  const store = { ...saved };
  const storage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  const location = { search: '', hash: '', hostname: 'localhost', pathname: '/', href: 'http://localhost/' };
  const window = { SLES: { data: {} }, localStorage: storage, sessionStorage: storage, location, matchMedia: () => ({ matches: false }) };
  const ctx = vm.createContext({ window, location, navigator: {}, URL, Date, JSON, Math, console, encodeURIComponent, decodeURIComponent, setTimeout, history: { replaceState() {} }, document: { title: '' } });
  for (const f of ['data/guide.js', 'data/subjects.js', 'data/jobs.js', 'data/home.js', 'data/entry.js', 'data/pathways.js', 'js/core.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
  return { C: window.SLES.core, D: window.SLES.data, store };
}
