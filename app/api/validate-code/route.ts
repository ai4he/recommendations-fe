import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'completion_codes.json');

function readStore() {
  if (!fs.existsSync(DATA_FILE)) return {};
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(raw || '{}');
  } catch {
    return {} as Record<string, unknown>;
  }
}

function writeStore(store: Record<string, unknown>) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2));
}

export async function POST(req: NextRequest) {
  try {
    const { code } = await req.json();
    const store = readStore();
    if (!code || !store[code]) {
      return NextResponse.json({ valid: false }, { status: 404 });
    }

    if (store[code].used) {
      return NextResponse.json({ valid: false, used: true }, { status: 410 });
    }

    // mark as used
    store[code].used = true;
    store[code].usedAt = new Date().toISOString();
    writeStore(store);

    return NextResponse.json({ valid: true });
  } catch (err) {
    console.error('Failed to validate code', err);
    return NextResponse.json({ error: 'failed to validate code' }, { status: 500 });
  }
}
