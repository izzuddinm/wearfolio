# WEARFOLIO — Modern Apparel Store & Super Admin Portal

Proyek portofolio e-commerce fashion minimalis full-stack menggunakan **1 bahasa (TypeScript)** dengan **Next.js App Router**, **Tailwind CSS**, **Prisma ORM**, dan **Supabase (PostgreSQL)**.

## Fitur Utama

### Website Public (Customer)
- **Katalog Produk (`/`):** Pencarian produk, filter kategori (`Kaos`, `Kemeja`, `Hoodie`, `Outerwear`), pilih ukuran (`S–XL`), dan tombol `+ Keranjang`.
- **Detail Produk (`/products/[slug]`):** Foto produk, deskripsi, stok, pilihan ukuran, jumlah, dan beli sekarang.
- **Keranjang Belanja (Slide-over Drawer):** Simpan otomatis di browser, ubah jumlah, hapus item, hitung total otomatis.
- **Checkout & Pembayaran QRIS (`/checkout`):** Guest checkout tanpa login → otomatis membuat **Kode Order** unik → tampilkan gambar **QRIS** & tombol **"Kirim Bukti Bayar via WhatsApp"** (pesan WA otomatis terisi detail pesanan).
- **Lacak Pesanan & Resi (`/track`):** Masukkan Kode Order untuk melihat progres (`Menunggu Bayar` → `Diproses` → `Dikirim` → `Selesai`), nama kurir, dan **Nomor Resi** + tombol salin resi.

### Admin Portal (`/admin`)
- **Login Super Admin (`/admin/login`):** Terproteksi JWT HttpOnly Cookie melalui Next.js 16 `proxy.ts`.
- **CRUD Produk:** Tambah, edit, hapus produk, upload foto produk / tempel URL gambar, atur harga, stok, ukuran, dan status Aktif/Draft.
- **Manajemen Pesanan & Update Resi:** Ubah status pesanan, input nama ekspedisi & nomor resi yang langsung tampil di `/track` customer.
- **Pengaturan QRIS & WhatsApp:** Ganti gambar QRIS, nama merchant, dan nomor WhatsApp Admin langsung dari panel.

---

## Cara Setup Database Supabase

1. Buat project gratis di [Supabase](https://supabase.com).
2. Buka **Project Settings → Database → Connect → ORMs → Prisma**.
3. Salin `DATABASE_URL` (Transaction Pooler, port `6543`) dan `DIRECT_URL` (Direct Connection, port `5432`) ke file `.env`:

```env
DATABASE_URL="postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres"
JWT_SECRET="ganti-dengan-secret-acak-panjang"
```

4. Push skema tabel dan isi data contoh + akun Super Admin:

```bash
npm run db:push
npm run db:seed
```

5. Jalankan aplikasi secara lokal:

```bash
npm run dev
```

## Akun Default Super Admin
- **URL Admin:** `http://localhost:3000/admin`
- **Email:** `admin@wearfolio.id`
- **Password:** `admin123`
- **Contoh Kode Order untuk tes `/track`:** `WF-20261204-001`

## Cara Deploy ke Vercel
1. Push repository ini ke GitHub.
2. Buka [Vercel](https://vercel.com) → **Add New Project** → pilih repo `wearfolio`.
3. Tambahkan Environment Variables: `DATABASE_URL`, `DIRECT_URL`, dan `JWT_SECRET`.
4. Klik **Deploy**.
