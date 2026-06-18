#!/usr/bin/env node
/**
 * Records the current session transcript into ./docs/history/ on every
 * assistant Stop and on SessionEnd. Reads the Claude Code hook JSON from stdin
 * ({ session_id, transcript_path, cwd, hook_event_name }) and copies the
 * transcript JSONL locally. Fully local — no network, no external services.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

function readStdin() {
  try {
    return readFileSync(0, 'utf8');
  } catch {
    return '';
  }
}

function main() {
  let data = {};
  try {
    const raw = readStdin();
    data = raw ? JSON.parse(raw) : {};
  } catch {
    data = {};
  }

  const projectDir = process.env.CLAUDE_PROJECT_DIR || data.cwd || process.cwd();
  const historyDir = join(projectDir, 'docs', 'history');
  mkdirSync(historyDir, { recursive: true });

  const sessionId = String(data.session_id || 'unknown-session').replace(/[^a-zA-Z0-9_-]/g, '');
  const event = data.hook_event_name || 'unknown';
  const transcriptPath = data.transcript_path;

  if (transcriptPath && existsSync(transcriptPath)) {
    try {
      copyFileSync(transcriptPath, join(historyDir, `session-${sessionId}.jsonl`));
    } catch {
      /* best-effort: never block the session on a copy failure */
    }
  }

  // Maintain a lightweight human-readable index (one line per session).
  const indexPath = join(historyDir, 'INDEX.md');
  try {
    const header = '# Session history\n\nAuto-recorded transcripts (one JSONL per session). Local only.\n\n';
    let body = existsSync(indexPath) ? readFileSync(indexPath, 'utf8') : header;
    const stamp = new Date().toISOString();
    if (body.includes(`session-${sessionId}.jsonl`)) {
      body = body.replace(
        new RegExp(`^- session-${sessionId}\\.jsonl.*$`, 'm'),
        `- session-${sessionId}.jsonl — updated ${stamp} (${event})`,
      );
    } else {
      body += `- session-${sessionId}.jsonl — updated ${stamp} (${event})\n`;
    }
    writeFileSync(indexPath, body);
  } catch {
    /* ignore index errors */
  }
}

main();
