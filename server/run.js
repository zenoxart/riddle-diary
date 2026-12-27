import { spawn } from 'node:child_process';

// Startet ein Programm ohne Shell und liefert Ausgabe und Rückgabewert.
export function run(cmd, args, { input, timeout = 60000, ...options } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { timeout, ...options });
    const out = [];
    child.stdout.on('data', d => out.push(d));
    child.stderr.resume();
    child.on('error', reject);
    child.on('close', code => resolve({ code, stdout: Buffer.concat(out).toString('utf8') }));
    child.stdin.on('error', () => {});
    child.stdin.end(input);
  });
}
