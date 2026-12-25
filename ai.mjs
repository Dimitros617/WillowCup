// Texty od AI přes Claude Code nainstalovaný a přihlášený na tomto počítači.
// Appka sama žádné přihlašovací údaje nečte, jen spustí program `claude`.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';

const ARGS = ['-p', '--safe-mode', '--tools', '', '--strict-mcp-config', '--no-session-persistence', '--output-format', 'json', '--model', 'haiku'];

export function findClaude(env = process.env) {
  const name = process.platform === 'win32' ? 'claude.exe' : 'claude';
  return [path.join(homedir(), '.local', 'bin'), ...(env.PATH || env.Path || '').split(path.delimiter)]
    .filter(Boolean).map(d => path.join(d, name)).find(f => existsSync(f)) || null;
}

let cwd = null, running = false;

// cmd = [program, ...parametry před ARGS], kvůli testům.
export async function askClaude({ system, user }, { cmd, timeout = 25000 } = {}) {
  if (typeof system !== 'string' || typeof user !== 'string' || system.length + user.length > 12000) throw new Error('neplatný dotaz');
  if (!cmd) { const exe = findClaude(); if (!exe) throw new Error('Claude Code není na tomto počítači nainstalovaný'); cmd = [exe]; }
  if (running) throw new Error('předchozí text se ještě píše');
  running = true;
  try {
    // Prázdná složka, ať Claude Code nenačítá nic z projektu.
    cwd ??= mkdtempSync(path.join(tmpdir(), 'willowcup-ai-'));
    return await new Promise((resolve, reject) => {
      // Bez API klíče z prostředí: účtovat se smí jen přihlášení uživatele.
      const { ANTHROPIC_API_KEY, ANTHROPIC_AUTH_TOKEN, ...env } = process.env;
      const p = spawn(cmd[0], [...cmd.slice(1), ...ARGS, '--system-prompt', system], { cwd, env, windowsHide: true });
      let out = '';
      const timer = setTimeout(() => { p.kill(); reject(new Error('Claude neodpověděl včas')); }, timeout);
      p.stdout.setEncoding('utf8'); p.stdout.on('data', d => { out += d; });
      p.stderr.resume();
      p.stdin.on('error', () => {}); p.stdin.end(user);
      p.on('error', e => { clearTimeout(timer); reject(e); });
      p.on('close', () => {
        clearTimeout(timer);
        let r; try { r = JSON.parse(out); } catch (e) { reject(new Error('Claude vrátil nečitelnou odpověď')); return; }
        if (r.is_error || !r.result) reject(new Error(r.result || 'Claude nevrátil text')); else resolve(String(r.result));
      });
    });
  } finally { running = false; }
}
