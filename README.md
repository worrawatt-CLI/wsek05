# 05-books-equipments-restaurants-orm

โปรเจครวม **ใบงานที่ 4** (`books`, `equipments`) และ **ใบงานที่ 5** (อ่านข้อมูลข้ามตารางด้วย Prisma ORM 7.10.1 + NestJS 12 + Zod 4 + MySQL)

## โครงสร้างตาราง (9 ตารางใน `books_db_week04`)
- **Week 4:** `books` (10 แถว), `equipments` (10 แถว)
- **Week 5:** `regions` (5), `provinces` (77), `districts` (599), `food_types` (26), `restaurants` (13,032 + `instagram`, `line`, `tiktok`, `youtube`), `restaurant_food_types` (27,515), `michelin_awards` (84 จาก 29 ร้าน)

## Migrations (`prisma/migrations/`)
1. `20261214000001_create_initial_tables`
2. `20261214000002_add_unique_codes_and_stock`
3. `20261221031308_add_restaurant_tables`

## Seed Scripts
- `npm run seed:books-equipments` → `prisma/seed.ts` (idempotent `upsert` ใน `$transaction`)
- `npm run seed:restaurants` → `prisma/seed-restaurants.ts` (Zod validation + Serializable transaction + idempotent Michelin dedupe ใช้ `prisma/restaurants.json` ซึ่งมาจาก `restaurants 1.json` ที่มี `michelinAwards` ครบในไฟล์เดียว)
- `npm run seed:contacts` → `prisma/seed-contacts.ts` (ทำความสะอาด `""`/`"-"` และใช้ `updateMany` อัปเดต 314 ร้าน ไม่สร้างแถวใหม่: IG 188 / LINE 133 / TikTok 56 / YouTube 3)

## API Endpoints (`/v1`)
| Method & Path | รายละเอียด |
|---|---|
| `GET /v1/books`, `/v1/equipments` | CRUD/รายการจาก Week 4 |
| `GET /v1/restaurants` | กรอง `page`, `limit`, `province`, `foodType` (`some`), `q` (`startsWith`), `michelinOnly` (`some: {}`), `hasInstagram` (`not: null`) |
| `GET /v1/restaurants/michelin` | ข้อ 6.4 — 29 ร้านพร้อมรางวัลมิชลิน (ประกาศเหนือ `:id`) |
| `GET /v1/restaurants/search-raw?q=` | ตอนที่ 3.2 — `$queryRaw` แบบ `BINARY` (แยกตัวพิมพ์) |
| `GET /v1/restaurants/search-orm?q=` | ตอนที่ 3.2 — Prisma `contains` (`utf8mb4_unicode_ci` ไม่แยกตัวพิมพ์) |
| `GET /v1/restaurants/:id` | ตอนที่ 1.5 — ข้อมูลร้านพร้อม `district`, `province`, `region`, `foodTypes`, `michelinAwards`, ช่องทางติดต่อ |
| `GET /v1/regions/:name/restaurants` | ข้อ 6.2 — กรองผ่านความสัมพันธ์ 3 ชั้น + `foodType` |
| `GET /v1/provinces/summary` | ข้อ 6.3 — สรุปจำนวนร้าน 77 จังหวัด เรียงจากมากไปน้อย |

## คำสั่งตรวจสอบ
```powershell
npx prisma validate --config ./prisma7.config.ts
npx prisma generate --config ./prisma7.config.ts
npm run lint
npm test
npm run build
npm run start:dev
```

## ไฟล์ทดสอบ
- `restaurants.http` และ `books.http`
- Bruno Collection: `~\Documents\05-books-equipments-restaurants-orm-bruno`
# wsek05
