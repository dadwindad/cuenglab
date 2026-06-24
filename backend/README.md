# Backend — Lab Material Management API

Next.js 15 Route Handlers + SQLite — รันที่พอร์ต **3001** (dev)

## Setup

```bash
npm install
cp .env.example .env   # แก้ไขค่าตามต้องการ
npm run dev            # http://localhost:3001
```

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `JWT_SECRET` | `super-secret-key-for-lab-inventory` | JWT signing secret — **เปลี่ยนใน production** |
| `GEMINI_API_KEY` | — | Gemini AI API key (optional) |

## Database

- ไฟล์: `data/inventory.db` (สร้างอัตโนมัติเมื่อรันครั้งแรก)
- Schema และ default admin seed อยู่ใน `lib/db.ts`
- Default admin: `ADMIN` / `admin123`

## API Base Path

`/cuenglab/api` (กำหนดใน `next.config.ts`)

## Scripts

| Command | Action |
|---|---|
| `npm run dev` | Dev mode พอร์ต 3001 |
| `npm run build` | Build สำหรับ production |
| `npm start` | รัน production build พอร์ต 3001 |
| `npm run lint` | ESLint |

## Role System

| Role | role_digit | สิทธิ์ |
|---|---|---|
| `ADMIN` | `0` | เข้าถึงได้ทุก endpoint รวมถึง write operations |
| `USER` | อื่นๆ | อ่านข้อมูลได้, เบิกวัสดุได้, ไม่สามารถแก้ไข/ลบได้ |
