import { submit, decrypt, solved, HINTS, HEX2, POW_PREFIX } from './ctf.js';
import { setLang, getLang } from './i18n.js';

const FS = {
  'about.txt': 'Kali Root (@badro108) — pentester & security researcher. Algeria.\nWeb, API, network, infrastructure.',
  'links.txt': 'HTB:        https://profile.hackthebox.com/profile/019f42d6-8422-70ad-906f-56c1c4319525\nHackerOne:  https://hackerone.com/bro108?type=user',
  'contact.txt': 'reach me on HackerOne: https://hackerone.com/bro108',
  '.ctf': 'welcome, operator.\nfour stages. one flag. type "ctf" for the rules and "hint <n>" if you are stuck.\nstage 1 is not in this shell — look where researchers are told to look.',
  'etc/motd': 'unauthorised access is logged. (it is not. but behave.)',
  'var/backups/README': 'rotated keys — the operator handle is the key.',
  'var/backups/shadow.hex': HEX2,
};
const norm = (p) => p.replace(/^(\.\/|\/)+/, '').replace(/\/+$/, '');

export function initTerminal(api) {
  const panel = document.getElementById('term-panel');
  const out = document.getElementById('tp-out');
  const input = document.getElementById('tp-in');
  const openBtn = document.getElementById('open-term');
  const closeBtn = document.getElementById('tp-close');
  const hist = []; let hi = 0;
  let busy = false;

  const print = (t = '', cls = '') => {
    String(t).split('\n').forEach((line) => {
      const d = document.createElement('div');
      d.textContent = line === '' ? ' ' : line;
      if (cls) d.className = cls;
      out.appendChild(d);
    });
    while (out.children.length > 400) out.firstChild.remove();
    out.scrollTop = out.scrollHeight;
  };

  const open = () => {
    panel.hidden = false;
    document.body.classList.add('term-open');
    if (!out.children.length) {
      print('kali@badro108 — type "help". backtick toggles this window.', 'dim');
      print('');
    }
    setTimeout(() => input.focus(), 0);
  };
  const close = () => { panel.hidden = true; document.body.classList.remove('term-open'); };
  const toggle = () => (panel.hidden ? open() : close());

  openBtn.addEventListener('click', toggle);
  closeBtn.addEventListener('click', close);
  addEventListener('keydown', (e) => {
    if (e.key === '`' && document.activeElement !== input) { e.preventDefault(); toggle(); }
    else if (e.key === 'Escape' && !panel.hidden) close();
  });

  const ls = (arg = '', all = false) => {
    const base = norm(arg);
    const names = new Set();
    Object.keys(FS).forEach((k) => {
      if (base && !k.startsWith(base + '/')) return;
      const rest = base ? k.slice(base.length + 1) : k;
      const first = rest.split('/')[0];
      const isDir = rest.includes('/');
      if (first.startsWith('.') && !all) return;
      names.add(isDir ? first + '/' : first);
    });
    return names.size ? [...names].sort().join('  ') : `ls: cannot access '${arg}': No such file or directory`;
  };

  const progress = () => [1, 2, 3, 4].map((s) => `[${solved[s] ? '✓' : ' '}] stage ${s}`).join('   ');

  async function run(line) {
    const [cmd, ...args] = line.trim().split(/\s+/);
    switch (cmd) {
      case '': return;
      case 'help':
        return print(
          'commands:\n  whoami · id · uname · date · echo\n  ls [-a] [path] · cat <file>\n  contact · links · lang [en|ar]\n  status · matrix · clear · exit\n  ctf · hint <1-4> · pow · submit <1-4> <answer> · decrypt',
          'dim');
      case 'whoami': return print('badro108');
      case 'id': return print('uid=1337(badro108) gid=1337(red) groups=1337(red),0(root-in-spirit)');
      case 'uname': return print('Linux shadow-grid 6.6.0-kali #1 SMP x86_64 GNU/Linux');
      case 'date': return print(new Date().toString());
      case 'echo': return print(args.join(' '));
      case 'ls': {
        const all = args.includes('-a') || args.includes('-la') || args.includes('-al');
        const path = args.find((a) => !a.startsWith('-')) || '';
        return print(ls(path, all));
      }
      case 'cat': {
        if (!args[0]) return print('cat: missing file operand', 'bad');
        const f = FS[norm(args[0])];
        return f === undefined ? print(`cat: ${args[0]}: No such file or directory`, 'bad') : print(f);
      }
      case 'contact': return print(FS['contact.txt']);
      case 'links': return print(FS['links.txt']);
      case 'lang': {
        const l = args[0] || (getLang() === 'en' ? 'ar' : 'en');
        const ok = setLang(l);
        return print(ok ? `language → ${l}` : 'usage: lang [en|ar]', ok ? '' : 'bad');
      }
      case 'status': {
        const s = api.stats();
        return print(`attack surface: ${s.total}   patched: ${s.patched}   exploitable: ${s.vuln}`);
      }
      case 'matrix': return print(`code rain: ${api.toggleRain() ? 'on' : 'off'}`);
      case 'clear': out.textContent = ''; return;
      case 'exit': return close();
      case 'sudo': return print('badro108 is not in the sudoers file. This incident will be reported.', 'bad');
      case 'rm': return print('nice try.', 'bad');
      case 'ctf':
        return print(
          'MINI CTF — 4 stages, 1 encrypted flag.\n' +
          '  stage 1  recon     (outside the shell)\n  stage 2  crypto    (inside the shell)\n  stage 3  work      (type "pow")\n  stage 4  reverse   (the client bundle)\n' +
          'submit answers with: submit <n> <answer>\nall four answers unlock the flag: decrypt\n\n' + progress());
      case 'hint': {
        const n = +args[0];
        if (!HINTS[n]) return print('usage: hint <1-4>', 'bad');
        HINTS[n].forEach((h, i) => print(`  hint ${n}.${i + 1}: ${h}`, 'dim'));
        return;
      }
      case 'pow':
        return print(
          `challenge: "${POW_PREFIX}<n>"\nfind the smallest integer n >= 0 so that sha256("${POW_PREFIX}"+n) starts with 00000\nsubmit it as stage 3.`);
      case 'submit': {
        const st = +args[0], ans = args.slice(1).join(' ');
        if (!(st >= 1 && st <= 4) || !ans) return print('usage: submit <1-4> <answer>', 'bad');
        if (solved[st]) return print(`stage ${st} already solved.`, 'dim');
        busy = true; print('checking…', 'dim');
        const ok = await submit(st, ans);
        await new Promise((r) => setTimeout(r, 700)); // slow down guessing
        busy = false;
        print(ok ? `[+] stage ${st} solved.` : '[-] wrong.', ok ? 'ok' : 'bad');
        if (ok) { api.log(`[+] ctf stage ${st} solved`, ''); print(progress(), 'dim'); }
        if (ok && [1, 2, 3, 4].every((s) => solved[s])) print('all stages cleared — run: decrypt', 'ok');
        return;
      }
      case 'decrypt': {
        if (![1, 2, 3, 4].every((s) => solved[s])) return print('locked. solve all four stages first.\n' + progress(), 'bad');
        busy = true; print('deriving key (PBKDF2 · 200000 rounds)…', 'dim');
        const flag = await decrypt();
        busy = false;
        if (!flag) return print('decryption failed.', 'bad');
        print('');
        print(flag, 'ok');
        api.log('[!!] FLAG CAPTURED', 'bad');
        api.celebrate();
        return;
      }
      default: return print(`${cmd}: command not found`, 'bad');
    }
  }

  input.addEventListener('keydown', async (e) => {
    if (e.key === 'Enter') {
      if (busy) return;
      const v = input.value.slice(0, 200);
      input.value = '';
      if (v.trim()) { hist.push(v); hi = hist.length; }
      print('$ ' + v, 'cmd');
      try { await run(v); } catch { print('error.', 'bad'); busy = false; }
    } else if (e.key === 'ArrowUp') {
      if (hi > 0) input.value = hist[--hi]; e.preventDefault();
    } else if (e.key === 'ArrowDown') {
      input.value = hi < hist.length - 1 ? hist[++hi] : ((hi = hist.length), ''); e.preventDefault();
    }
  });
}
