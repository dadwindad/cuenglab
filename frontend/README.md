# Frontend — Lab Material Management UI

Next.js 15 + React 19 + Tailwind CSS v4 + shadcn/ui — รันที่พอร์ต **3000** (dev)

## Setup

```bash
npm install
cp .env.example .env   # แก้ไขค่าตามต้องการ
npm run dev            # http://localhost:3000/cuenglab
```

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `API_URL` | `http://localhost:3001/cuenglab/api` | URL ของ Backend API |

> เมื่อรันผ่าน Docker จะตั้งค่าเป็น `http://backend:3001/cuenglab/api` อัตโนมัติ

## Base Path

`/cuenglab` (กำหนดใน `next.config.ts`) — เข้าใช้งานที่ `http://localhost:3000/cuenglab`

## หน้าจอหลัก

| Path | หน้า |
|---|---|
| `/cuenglab/login` | เข้าสู่ระบบ |
| `/cuenglab/dashboard` | ภาพรวมสต็อก |
| `/cuenglab/dashboard/materials` | จัดการวัสดุ |
| `/cuenglab/dashboard/receive` | รับวัสดุเข้า |
| `/cuenglab/dashboard/withdraw` | เบิกวัสดุออก |
| `/cuenglab/dashboard/projects` | จัดการโครงการ |
| `/cuenglab/dashboard/users` | จัดการผู้ใช้งาน (Admin) |
| `/cuenglab/dashboard/logs` | บันทึกกิจกรรม |

## Scripts

| Command | Action |
|---|---|
| `npm run dev` | Dev mode พอร์ต 3000 |
| `npm run build` | Build สำหรับ production |
| `npm start` | รัน production build |
| `npm run lint` | ESLint |

## i18n

ไฟล์ภาษาอยู่ที่ `lib/i18n/locales/` — `th.json` และ `en.json`  
ใช้ `LanguageContext` (`lib/i18n/LanguageContext.tsx`) สำหรับสลับภาษา
