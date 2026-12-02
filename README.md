# 🍽️ Food Ordering Web Application (ครัวตามสั่งออนไลน์)

เว็บแอปพลิเคชันสั่งอาหารตามสั่งออนไลน์ พัฒนาด้วย **Next.js (App Router)** เชื่อมต่อ **MySQL** ตามโจทย์ Mini Project: *"Food Ordering Web Application"*

## ผู้ใช้งาน 2 ฝั่ง

### A. Customer App (`/`, `/track`)
1. ดูรายการอาหารพร้อมรูปภาพและราคา
2. กรองอาหารตามหมวดหมู่และค้นหาเมนู
3. เพิ่มอาหารลง Shopping Cart
4. เพิ่ม ลด หรือลบรายการในตะกร้า (พร้อมใส่หมายเหตุพิเศษ)
5. ดูยอดรวมแบบเรียลไทม์
6. กรอกชื่อลูกค้า
7. ยืนยันคำสั่งซื้อ
8. รับหมายเลขออเดอร์ (`ORD-XXXX`)
9. ติดตามสถานะออเดอร์ของตนเองแบบอัปเดตอัตโนมัติ

### B. Vendor Dashboard (`/vendor`)
1. ดูรายการออเดอร์ทั้งหมด
2. ดูหมายเลขออเดอร์และชื่อลูกค้า
3. ดูรายการอาหาร จำนวน และยอดรวม
4. แสดงออเดอร์ตามสถานะ (Filter Tabs & Search)
5. เปลี่ยนสถานะตามลำดับ:
   - `Pending` → `Preparing`
   - `Preparing` → `Ready`
   - `Ready` → `Completed`
   *(บังคับเปลี่ยนตามลำดับทั้งฝั่ง UI และ Backend API ห้ามข้ามขั้นตอนหรือย้อนสถานะ)*
6. แสดงจำนวนออเดอร์แต่ละสถานะ

## โครงสร้างตาราง MySQL (รหัส 3 ตัวท้าย: `029`)
- `category_029_tb` — หมวดหมู่อาหาร
- `food_029_tb` — รายการอาหาร ราคา และรูปภาพ
- `order_029_tb` — ข้อมูลคำสั่งซื้อ ชื่อลูกค้า ยอดรวม และสถานะออเดอร์
- `order_item_029_tb` — รายการอาหารในแต่ละออเดอร์

## การติดตั้งและรันบนเครื่อง
```bash
npm install
node scripts/init-db.mjs
npm run dev
```

## การ Deploy บน Vercel
1. Push โค้ดขึ้น GitHub และ Import โปรเจกต์เข้าสู่ Vercel
2. เพิ่ม Environment Variables (อ้างอิงจาก `.env.example`):
   - `DB_HOST`
   - `DB_PORT`
   - `DB_USER`
   - `DB_PASSWORD`
   - `DB_NAME`
   - `STUDENT_ID_SUFFIX` (`029`)
3. กด **Deploy**
