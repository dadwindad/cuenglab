# Design Redesign Plan — cuenglab

เป้าหมาย: UI ทันสมัย ใช้งานง่ายทั้ง mobile และ PC  
แนวทาง: **Mobile-first**, ลด visual noise, เพิ่ม clarity และ feedback

---

## 1. Design Tokens (ใช้ทั่วระบบ)

### สีหลัก — เปลี่ยนจาก slate-only → Indigo accent

```css
--primary:       indigo-600   (#4f46e5)   /* ปุ่มหลัก, active nav */
--primary-light: indigo-50    (#eef2ff)   /* hover bg, selected card */
--surface:       white                    /* card background */
--surface-muted: slate-50    (#f8fafc)   /* page background */
--border:        slate-200   (#e2e8f0)
--text-primary:  slate-900   (#0f172a)
--text-muted:    slate-500   (#64748b)
--success:       emerald-500 (#10b981)
--danger:        red-500     (#ef4444)
--warning:       amber-500   (#f59e0b)
```

### Typography

| ชั้น | Class | ใช้กับ |
|---|---|---|
| Display | `text-2xl font-bold` | หัวข้อหน้า |
| Title | `text-lg font-semibold` | card title, dialog title |
| Body | `text-sm` | ข้อความทั่วไป |
| Caption | `text-xs text-muted` | barcode, timestamp, metadata |

### Shadow / Radius

```
card:   shadow-sm  rounded-xl   (ปัจจุบัน rounded-lg — ขยับขึ้น)
button: shadow-none rounded-lg
input:  rounded-lg
modal:  shadow-xl  rounded-2xl
```

---

## 2. Layout & Navigation

### Sidebar (desktop)

**ปัจจุบัน**: ขาวล้วน border-r ธรรมดา  
**ใหม่**:
- พื้นหลัง `slate-900` (dark sidebar) หรือ `indigo-950`
- Logo + ชื่อระบบใหญ่ขึ้น มี subtitle เล็ก ๆ
- Nav item: icon + label, selected = `bg-indigo-600 text-white rounded-lg` คลุมทั้งแถว
- Hover: `bg-white/10`
- ด้านล่าง: avatar + ชื่อผู้ใช้ + ปุ่ม logout แยก section

```
┌─────────────────┐
│  🔬 Lab Inventory │  ← logo area
│  ห้องปฏิบัติการ   │
├─────────────────┤
│ ▪ Dashboard      │  ← inactive
│ █ วัสดุ          │  ← active (indigo bg)
│ ▪ โครงการ        │
│ ▪ รับเข้า        │
│ ▪ เบิกจ่าย       │
├─────────────────┤  ← spacer
│ ▪ ผู้ใช้งาน      │  admin only, muted
│ ▪ บันทึก         │
├─────────────────┤
│ 👤 อาจารย์ก      │  ← user card
│ ADMIN  [ออก]    │
└─────────────────┘
```

### Mobile Header

**ปัจจุบัน**: fixed top bar สูง 64px, ชื่อระบบ + hamburger  
**ใหม่**:
- ลด height เป็น 56px
- ซ้าย: hamburger + ชื่อหน้าปัจจุบัน (dynamic จาก route)
- ขวา: language toggle + avatar icon (เปิด dropdown logout)
- Bottom safe area padding สำหรับ iOS

### Mobile Drawer

- ใช้ Sheet เดิมได้ แต่ปรับ style ให้ตรงกับ sidebar dark theme
- Width: 280px (จาก 256px)
- Overlay: `bg-black/50`

---

## 3. หน้า Dashboard (Home)

### KPI Cards

**ปัจจุบัน**: 3 card เรียบ ๆ ตัวเลขใหญ่  
**ใหม่**: เพิ่ม trend indicator และ icon colorful

```
┌─────────────────────┐
│ 📦  วัสดุทั้งหมด      │
│  128  รายการ        │
│  ↑ 3 รายการใหม่     │  ← trend (7 วัน)
└─────────────────────┘
```

- Icon: วงกลมสี พื้นหลัง `indigo-100` icon `indigo-600`
- ตัวเลข: `text-3xl font-bold`
- Trend text: `text-xs text-emerald-600` หรือ `text-red-500`
- Border-left accent 4px ตามประเภท (indigo / red / emerald)

### Tables (ต่ำสุด 2 ตาราง)

- เพิ่ม `max-h` + scroll ในตาราง เพื่อไม่ให้ยาวเกิน
- Row hover: `bg-slate-50`
- Low stock badge: เพิ่ม pulse animation บน dot เล็ก
- Mobile: ซ่อน column ที่ไม่จำเป็น (min_stock, timestamp)

---

## 4. หน้า Materials

### Header Bar

```
วัสดุ (128)                    [+ ลงทะเบียน]
🔍 [___ค้นหา___________]  [≡ ⊞] [2 3 4]
```

- Search: เต็มความกว้างบน mobile, `max-w-sm` บน desktop
- View toggle + column selector: รวมกันขวา align

### Table View (desktop)

- Sticky header
- Barcode column: font-mono, `text-xs text-muted`
- Stock column: เปลี่ยนสีตามสถานะ (red < min, green ≥ min)
- Actions: ย้ายเป็น icon group ขวาสุด, hover ถึงจะเห็น opacity

### Card View (mobile-first)

**ปัจจุบัน**: ข้อมูลค่อนข้างแน่น  
**ใหม่**:

```
┌──────────────────────────────┐ ← border-l-4 green/red
│ ชื่อวัสดุ (font-semibold)      │
│ #9077319  ·  หมวดหมู่         │ ← caption row
├──────────────────────────────┤
│  คงเหลือ        สถานที่        │
│  24 ชิ้น  🟢    ชั้น A-3      │
├──────────────────────────────┤
│ [✏️ แก้ไข]        [🗑 ลบ]     │
└──────────────────────────────┘
```

### Form Dialog

- Dialog width: `max-w-md` (จาก default sm)
- Input ทุกช่อง: เพิ่ม placeholder ตัวอย่าง
- Barcode field: icon scan ติดขวา input (ปัจจุบันเป็นปุ่มแยก — ดีอยู่แล้ว)
- Error state: border-red + helper text ใต้ input
- ปุ่ม Save: เต็มแถว, indigo, มี loading spinner

---

## 5. หน้า Receive / Withdraw

**ปัจจุบัน**: Card เดียว max-w-2xl, ดีบน desktop แต่บน mobile scroll เยอะ  
**ใหม่**:

### Layout

- Mobile: stack ทุก section แนวตั้ง
- Desktop: คงไว้ max-w-2xl กึ่งกลาง

### Material Selector

Card view: ปรับ card ให้ใหญ่ขึ้นนิดนึง (touch target ≥ 44px)
- Selected state: `ring-2 ring-indigo-500 bg-indigo-50`
- Stock indicator: progress bar เล็กใต้ชื่อ (current/max visual)

### Material Info Box (Withdraw)

```
┌─────────────────────────────┐
│ 📦 กระดาษ A4                │
│ ────────────────────────────│
│ คงเหลือ: 24 ริม   📍 ชั้น B │
│ ████████░░░░  60% ของขั้นต่ำ │  ← progress
└─────────────────────────────┘
```

### File Upload (Receive)

- ซ่อน `<input type="file">` จริง
- แสดง drag-drop zone สวยงาม:
  ```
  ┌─────────────────────────────┐ border-dashed
  │  📎  แนบใบเสร็จ (ไม่บังคับ)  │
  │  JPG, PNG, PDF ≤ 5MB        │
  └─────────────────────────────┘
  ```
- เมื่อเลือกไฟล์แล้ว: แสดงชื่อไฟล์ + ปุ่ม X ยกเลิก

---

## 6. หน้า Projects

### Card View

```
┌──────────────────────────────┐
│ ชื่อโครงการ (font-semibold)   │
│ แหล่งทุน · ระยะเวลา          │  ← caption
├──────────────────────────────┤
│  งบประมาณ    ยอดคงเหลือ      │
│  ฿50,000    ฿32,400 🟢      │
│  ████████░░  65% used        │  ← budget bar
├──────────────────────────────┤
│ [✏️ แก้ไข]        [🗑 ลบ]     │
└──────────────────────────────┘
```

- Budget progress bar: สีเขียว → เหลือง (< 30%) → แดง (< 10%)

---

## 7. หน้า Users

### Card View

```
┌──────────────────────────────┐
│ 👤  [avatar circle]           │
│     ชื่อ-สกุล                │
│     @username  ·  ADMIN 🔵   │
│     วันที่สร้าง               │
├──────────────────────────────┤
│ [✏️ แก้ไข]        [🗑 ลบ]     │
└──────────────────────────────┘
```

- Avatar: ตัวอักษรแรก initials บน circle (`bg-indigo-100 text-indigo-700`)
- Role badge: ADMIN = indigo, USER = slate

---

## 8. หน้า Logs

**ปัจจุบัน**: Card แบบ divide-y เรียบ  
**ใหม่**: Timeline style

```
│  เส้น timeline แนวตั้ง
●  14:32  เข้าสู่ระบบ              ← dot บน timeline
│  อาจารย์ก  ·  192.168.1.1
│
●  14:30  เบิกจ่าย: กระดาษ A4 5 ริม
│  นักศึกษา ข  ·  192.168.1.5
```

- Dot สี = action type (login=blue, withdraw=orange, receive=green, delete=red)
- เวลาซ้าย, action+user ขวา

---

## 9. Global UX Improvements

### Loading States

ทุกหน้าที่ fetch data เพิ่ม skeleton:

```tsx
// แทนที่ loading state ว่างเปล่า
<div className="space-y-3">
  {[...Array(5)].map(i => (
    <div key={i} className="h-14 bg-slate-100 rounded-xl animate-pulse" />
  ))}
</div>
```

### Empty States

```
┌─────────────────────────────┐
│                             │
│    [icon ใหญ่ muted]        │
│    ยังไม่มีวัสดุ            │
│    [+ เพิ่มวัสดุแรก]        │
│                             │
└─────────────────────────────┘
```

### Toast Notifications

- ย้ายเป็น bottom-center บน mobile (ปัจจุบัน top-right)
- ใช้ icon ✅ / ❌ นำหน้า message

### Form Validation

- Inline error ใต้ input: `text-xs text-red-500`
- Input border: `border-red-400 focus:ring-red-400` เมื่อ error
- Required indicator: `*` สีแดงหลัง label (แทน HTML required อย่างเดียว)

### Micro-interactions

- ปุ่มกด: `active:scale-95 transition-transform`
- Card hover: `hover:shadow-md transition-shadow`
- Badge: กะพริบ dot สำหรับ low-stock alert

---

## 10. ลำดับงาน (Priority)

| ลำดับ | งาน | ผลลัพธ์ |
|---|---|---|
| 1 | Design tokens + global CSS | ฐาน color/spacing ใหม่ |
| 2 | Sidebar redesign (dark theme) | Navigation ดีขึ้นทั้ง desktop+mobile |
| 3 | Card components (Materials, Projects, Users) | Mobile UX ดีขึ้นชัดเจน |
| 4 | Dashboard KPI cards | First impression ดีขึ้น |
| 5 | Receive/Withdraw flow + file upload | Workflow หลักดีขึ้น |
| 6 | Loading skeletons + empty states | Polish |
| 7 | Logs timeline | Nice-to-have |
| 8 | Form validation + toast position | Quality-of-life |
