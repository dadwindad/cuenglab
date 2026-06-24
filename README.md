# Lab Material Management System

ระบบจัดการวัสดุอุปกรณ์สำหรับห้องปฏิบัติการ (Lab Material Management) โดยมีการแยกโครงสร้างออกเป็น **Frontend** และ **Backend** ตามสถาปัตยกรรม Microservices-lite

## โครงสร้างโปรเจกต์ (Project Structure)

โปรเจกต์ถูกแบบออกเป็น 2 ส่วนหลักดังนี้:

- `frontend/` : รับผิดชอบส่วนหน้าของแอปพลิเคชัน (UI/หน้าจอผู้ใช้งาน)
- `backend/` : รับผิดชอบส่วน API และการประมวลผลข้อมูล (Business Logic และ Database)
- `docker-compose.yml` : ไฟล์ตั้งค่าสำหรับรันทั้งสอง Services ในรูปแบบ Container

---

## การติดตั้งและใช้งาน (Installation & Setup)

โปรเจกต์นี้รองรับการใช้งาน 2 รูปแบบ คือ **รันผ่าน Docker** (แนะนำ) และ **รันแบบ Manual บนเครื่อง**

### วิธีที่ 1: การติดตั้งผู้ใช้ Docker (แนะนำ)

วิธีนี้เหมาะสำหรับการนำไปใช้งานจริง (Production) หรือทดสอบระบบแบบรวดเร็ว โดยไม่จำเป็นต้องลง Node.js ในเครื่อง

1. ตรวจสอบให้แน่ใจว่าติดตั้ง **Docker** และ **Docker Compose** ในเครื่องแล้ว
2. สร้างไฟล์ `.env` สำหรับแต่ละฝั่ง (คุณสามารถคัดลอกไฟล์จาก `.env.example` ได้)  
   *ถ้าไม่มีการตั้งค่าพิเศษ สามารถปล่อยว่างหรือใช้ค่าเดิมไว้ก่อนได้*
   ```bash
   cp frontend/.env.example frontend/.env
   cp backend/.env.example backend/.env
   ```
3. รันคำสั่งด้านล่างนี้ที่โฟลเดอร์นอกสุดของโปรเจกต์:
   ```bash
   docker-compose up -d --build
   ```
4. รอจนกว่าระบบตั้งค่าเสร็จสิ้น สามารถเข้าใช้งานได้ที่:
   - **Frontend:** http://localhost:3500
   - **Backend API:** http://localhost:3500/cuenglab/api (เป็นการยิงผ่าน Frontend Proxy)

> **หมายเหตุฐานข้อมูล (Database):** ข้อมูลของระบบจะถูกจัดเก็บโดยอัตโนมัติในโฟลเดอร์ `backend/data/` เพื่อป้องกันข้อมูลสูญหายเมื่อปิด/เปิด Container ใหม่

---

### วิธีที่ 2: การติดตั้งแบบ Manual (สำหรับนักพัฒนา)

หากต้องการรันเพื่อแก้ไขโค้ด ควรมารันแยกแต่ละฝั่งด้วย Node.js

#### 🔧 การตั้งค่าส่วนของ Backend (API & Database)

1. เข้าไปยังโฟลเดอร์ `backend/`
   ```bash
   cd backend
   ```
2. ติดตั้ง Dependencies:
   ```bash
   npm install
   ```
3. สร้างไฟล์ `.env` (คัดลอก .env.example)
4. เริ่มระบบการทำงาน:
   - **โหมดพัฒนา (Development):** `npm run dev` (พอร์ต 3001)
   - **โหมด Production:** `npm run build && npm start`

**📌 การเชื่อมต่อฐานข้อมูล (Database Connection)**
- ระบบนี้ใช้ **SQLite** (`better-sqlite3`) เป็นฐานข้อมูลเริ่มต้น ดังนั้นคุณ **ไม่ต้องมีการเชื่อมต่อ หรือติดตั้ง MySQL, PostgreSQL แต่อย่างใด**
- เมื่อระบบ Backend ถูกรันขึ้นมาครั้งแรก ระบบจะ**สร้างไฟล์ฐานข้อมูลอัตโนมัติ**อยู่ที่พาท `backend/data/inventory.db`
- **Default Database Schema กับ Admin เริ่มต้น** ถูกรวมไว้ในฝั่ง Backend แล้ว:
  - **Username:** `ADMIN`
  - **Password:** `admin123`

#### 🎨 การตั้งค่าส่วนของ Frontend (UI)

1. เปิด Terminal ใหม่ และเข้าไปยังโฟลเดอร์ `frontend/`
   ```bash
   cd frontend
   ```
2. ติดตั้ง Dependencies:
   ```bash
   npm install
   ```
3. สร้างไฟล์ `.env` (คัดลอก .env.example)
4. เริ่มระบบการทำงาน:
   - **โหมดพัฒนา (Development):** `npm run dev` (พอร์ต 3000)
   - **โหมด Production:** `npm run build && npm start`

---

## ข้อมูลเพิ่มเติม

- ระบบถูกตั้งค่าเส้นทางตั้งต้น (Base Path) ของ Frontend ไว้ที่ **`/cuenglab`** และของ Backend ชี้ไปที่ **`/cuenglab/api`** ภายในไฟล์ `next.config.ts` ของแต่ละโปรเจกต์ การเรียกใช้งาน/เชื่อมต่อ API จะต้องใส่ Base Path นำหน้าเสมอ
- **การเชื่อมต่อ Frontend ไปยัง Backend**: หากรันด้วย Docker จะเป็นการสื่อสารผ่านวง Network ภายใน (`lab_network`) เข้าไปที่ `http://backend:3001/cuenglab/api` โดยไม่ได้เปิดเผยพอร์ตของ Backend สู่ภายนอกเพื่อหลีกเลี่ยงพอร์ตชน ผู้ใช้งานภายนอกจะสามารถเรียก API ได้โดยผ่านหน้าบ้านที่ `http://localhost:3500/cuenglab/api` แทน ส่วนการรันแบบ Manual บนเครื่องโดยตรงจะยังคงชี้ไปที่พอร์ต `http://localhost:3001` ตามปกติครับ

