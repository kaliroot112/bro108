/* Mini CTF — 4 stages. Nothing here reveals an answer: stages 1-3 are salted SHA-256 hashes,
   stage 4 is a transform you have to reverse, and the flag is AES-GCM encrypted with a key
   derived (PBKDF2) from all four answers. */
const D = {"hint1":"MUcPrJWGZKOvnGRjLHqIqTDloUynHG09","hex2":"110950165f461d48105110420c015c","A3":"1469808","h1":"4e9a5f4a3feba4538d865e9b27e40bc84df8586deae45da00523c8fe7b3976ed","h2":"5b14a329ced9342c53abf695e0a1cb460e7b36bf68834c419a4fbeeac2794e71","h3":"d4acf96e537528a0dcfff3b4179afd88ee69f9284995541f9938fdb19b0d73ce","arr4":[187,89,139,240,160,67,216,27,68,90,84,19,233],"iv":"C/KJRbn+iT3MRliy","ct":"viOkrwrdBNBBcXAYtJHJt1n5tMj+gS0QnqFtzzR8opBPTxhA9/LXdzU9o7DGPUyt0cdKQIuZ/fKWL0fU7I9l31lggn+LfhRJjNqic1JgALjMod5is5+xCNgpiJBPw2R3rP62jWsnJbujoFPttWppmc25WiR6a1eo0YoiwuV5n84959SmrODmtAEL0+ZEpbk="};

const enc = new TextEncoder();
const norm = (x) => String(x).trim().toLowerCase();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export const HEX2 = D.hex2;
export const POW_PREFIX = 'badro108-ctf-3:';
export const solved = {};

const H = { 1: D.h1, 2: D.h2, 3: D.h3 };
function lic(s) {
  const o = [];
  for (let i = 0; i < s.length; i++) {
    let v = ((s.charCodeAt(i) ^ (i * 7 + 13)) + (i << 2)) & 255;
    o.push(((v << 3) | (v >> 5)) & 255);
  }
  return o;
}

export async function submit(stage, answer) {
  const a = norm(answer);
  if (!a || a.length > 64) return false;
  let ok = false;
  if (stage >= 1 && stage <= 3) ok = (await sha('ctf:' + stage + ':' + a)) === H[stage];
  else if (stage === 4) { const r = lic(a); ok = r.length === D.arr4.length && r.every((v, i) => v === D.arr4[i]); }
  if (ok) solved[stage] = a;
  return ok;
}

export async function decrypt() {
  if (![1, 2, 3, 4].every((s) => solved[s])) return null;
  const pw = [1, 2, 3, 4].map((s) => solved[s]).join('|');
  const km = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: enc.encode('badro108-ctf'), iterations: 200000, hash: 'SHA-256' },
    km, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  try {
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(D.iv) }, key, b64(D.ct));
    return new TextDecoder().decode(pt);
  } catch { return null; }
}

export const HINTS = {
  1: ['Not everything lives in the shell. Researchers are told where to look for a contact file.', 'Fetch /.well-known/security.txt and read every line.', 'The X-Debug value is three layers deep: ROT13, then Base64, then Base64 again.'],
  2: ['A backup file in the filesystem holds a hex blob.', 'It is XOR-encrypted with a repeating key.', 'The key is the operator handle you can read on this very site.'],
  3: ['Run "pow" in this terminal for the challenge.', 'Find the SMALLEST integer n such that sha256("<challenge>"+n) starts with five zeros (00000).', 'Do not do it by hand. The browser console has crypto.subtle; Node has crypto.'],
  4: ['A license check ships inside this site\'s own JavaScript bundle.', 'It maps each character through XOR with (index*7+13), adds (index<<2), masks to a byte, then rotates the byte left by 3 bits.', 'Invert every step. The result is a 13-character lowercase leet phrase.'],
};
