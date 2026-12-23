import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '../src/generated/prisma/client.js';

type ContactRow = {
  tatPlaceId: string;
  instagram: string | null;
  line: string | null;
  tiktok: string | null;
  youtube: string | null;
};

// ทำความสะอาดช่องว่างหน้า-หลัง และแปลง "" หรือ "-" เป็น null เพื่อให้ได้ยอดตรงตามเกณฑ์ 188/133/56/3 (รวม 314 ร้าน)
const clean = (v: string | null | undefined): string | null => {
  if (v == null) return null;
  const s = v.trim();
  return s === '' || s === '-' ? null : s;
};

const url = process.env.DATABASE_URL;
if (!url) throw new Error('ต้องกำหนด DATABASE_URL');
const parsed = new URL(url);
const isLocal =
  parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost';

const prisma = new PrismaClient({
  adapter: new PrismaMariaDb({
    host: parsed.hostname,
    port: parsed.port ? Number(parsed.port) : 3306,
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database: parsed.pathname.replace(/^\//, ''),
    allowPublicKeyRetrieval:
      parsed.searchParams.get('allowPublicKeyRetrieval') === 'true' || isLocal,
  }),
});

try {
  const file = new URL('./restaurants-contacts.json', import.meta.url);
  const rows: ContactRow[] = JSON.parse(await readFile(file, 'utf8'));
  let updated = 0;

  for (const r of rows) {
    const instagram = clean(r.instagram);
    const line = clean(r.line);
    const tiktok = clean(r.tiktok);
    const youtube = clean(r.youtube);
    if (!instagram && !line && !tiktok && !youtube) continue;

    const res = await prisma.restaurant.updateMany({
      where: { tatPlaceId: r.tatPlaceId },
      data: { instagram, line, tiktok, youtube },
    });
    updated += res.count;
  }

  console.log('อัปเดตช่องทางติดต่อสำเร็จ', updated, 'ร้าน (ไม่สร้างแถวใหม่)');
} finally {
  await prisma.$disconnect();
}
