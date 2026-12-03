// expo-sqlite 56.0.5 writes a four-byte response length through a Uint8Array.
// TypedArray.set converts it to one byte, truncating SQLite results over 255 bytes.
const fs = require('node:fs');
const path = require('node:path');
const manifest = require.resolve('expo-sqlite/package.json');
if (require(manifest).version === '56.0.5') {
  const file = path.join(path.dirname(manifest), 'web', 'WorkerChannel.ts');
  const source = fs.readFileSync(file, 'utf8');
  const before = 'resultArray.set(new Uint32Array([length]), 0);';
  const after = 'new Uint32Array(resultBuffer, 0, 1)[0] = length;';
  if (source.includes(before)) fs.writeFileSync(file, source.replace(before, after));
  else if (!source.includes(after)) throw new Error('Unexpected expo-sqlite worker source. Review the web length fix.');
}
