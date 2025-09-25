import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'completion_codes.json');

function ensureDataFile() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, JSON.stringify({}));
}

function readStore() {
  ensureDataFile();
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(raw || '{}');
  } catch {
    return {} as Record<string, unknown>;
  }
}

function writeStore(store: Record<string, unknown>) {
  ensureDataFile();
  fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2));
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const sessionId = body?.sessionId || null;

    // create a reasonably random code
    const raw = crypto.randomBytes(6).toString('hex').toUpperCase();
    const code = `S1-${raw}`;

    const store = readStore();
    store[code] = {
      code,
      sessionId,
      used: false,
      createdAt: new Date().toISOString(),
    };
    writeStore(store);

    return NextResponse.json({ code });
  } catch (err) {
    console.error('Failed to generate code', err);
    return NextResponse.json({ error: 'failed to generate code' }, { status: 500 });
  }
}
