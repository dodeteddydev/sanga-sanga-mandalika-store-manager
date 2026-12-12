# Sanga Sanga Mandalika Store Manager

Aplikasi pengelolaan usaha dengan login, pelanggan, produk, stok, penjualan,
pencatatan uang pemilik, ringkasan penjualan, dan API produk publik.

## Struktur kode

Project menggunakan npm workspaces dengan pembagian berdasarkan fitur bisnis:

```text
apps/
  web/src/
    App.tsx              # Sesi, navigasi, dan koordinasi pemuatan data
    app/                 # Komponen navigasi aplikasi
    features/            # auth, customers, products, sales, cash, dashboard
    shared/              # API client, toast, pagination, format, dan pencarian
    styles/              # Gaya dasar, layout, komponen, dan responsif
  api/src/
    app.ts               # Konfigurasi Express, keamanan, dan pendaftaran route
    features/            # auth, customers, products, sales, cash, dashboard
    shared/              # Validasi dan error yang digunakan beberapa fitur
    *.test.ts            # Tes yang dijalankan oleh npm test
```

Di frontend, halaman dan hook fitur berada dalam folder yang sama. Hook dipanggil
di `App.tsx` agar filter dan halaman yang dipilih tetap tersimpan saat berpindah
menu. Komponen yang digunakan lintas fitur berada di `shared/`. Di API, setiap
fitur memisahkan tanggung jawab:

- `routes.ts` mendaftarkan endpoint dan middleware.
- `controller.ts` menangani request, respons, dan pemeriksaan sesi.
- `validation.ts` memeriksa serta menormalkan input.
- `service.ts` menjalankan aturan bisnis dan query melalui Prisma.
- `types.ts` menyimpan tipe fitur jika diperlukan.

Pada fitur `cash`, file `balance-controller.ts`, `balance-validation.ts`, dan
`balance-service.ts` menangani saldo awal, pembelian barang, dan biaya
operasional; pencatatan pengambilan dan pinjaman pemilik tetap berada di
`controller.ts`, `validation.ts`, dan `service.ts`.

Database dan pemeriksaan sesi diteruskan dari `app.ts`; sesi autentikasi juga
memiliki helper di `features/auth/session.ts`. Endpoint publik produk berada di
fitur `products`. Model database tetap berada di `api/prisma/schema.prisma`.
File dalam `api/src/generated/prisma/` dihasilkan Prisma dan tidak diedit manual.

## Kebutuhan

- Node.js 22.18+ dalam versi 22, atau Node.js 24+, dan npm.
- MySQL yang dapat diakses secara privat.

## Menjalankan secara lokal

1. Jalankan `npm install`.
2. Buat database MySQL kosong, lalu salin `apps/api/.env.example` menjadi
   `apps/api/.env`. Isi `DATABASE_URL` dengan kredensial database Anda.
   Jangan membagikan atau menyimpan `.env` di Git.
3. Jalankan migrasi yang sudah tersedia untuk membuat tabel:
   `npm exec -w @sanga/api -- prisma migrate deploy`.
4. Jalankan `npm run create-user -w @sanga/api` untuk membuat akun. Ulangi untuk
   setiap pengguna; kata sandi dimasukkan melalui prompt tersembunyi.
   Untuk testing, seeder tersedia khusus pada database uji terpisah.
5. Jalankan `npm run dev:api` dan `npm run dev:web` pada dua terminal terpisah.
   Buka `http://127.0.0.1:5173`.

## Migrasi database

Untuk menerapkan migrasi yang sudah ada pada database lain, pastikan
`DATABASE_URL` menunjuk ke database yang benar dan buat cadangan terlebih dahulu.
Jalankan `npm exec -w @sanga/api -- prisma migrate deploy`. Perintah ini tidak
meminta nama atau membuat migrasi baru.

Saat mengembangkan perubahan pada `schema.prisma`, gunakan database pengembangan
terpisah dan jalankan `npm run db:migrate -w @sanga/api`. Perintah ini memakai
`prisma migrate dev`: Prisma dapat meminta nama untuk migrasi baru dan
membutuhkan shadow database. Jangan gunakan perintah ini pada database usaha;
terutama, jangan menyetujui reset database yang berisi data usaha.
Periksa status dengan `npm exec -w @sanga/api -- prisma migrate status`.

## Migrasi pengguna toko

Untuk mengganti akun dummy `admin`, `ayah`, dan `ibu` dengan akun `dodeteddy`,
`dodekmarley`, dan `gekpuput`, pastikan `DATABASE_URL` menunjuk ke database yang
benar dan buat cadangan terlebih dahulu. Jalankan:

```sh
npm run migrate:store-users -w @sanga/api
```

Perintah menampilkan jumlah data yang akan dihapus dan meminta konfirmasi.
Penjualan, catatan uang keluar, dan pelunasan terkait akun dummy dihapus permanen;
stok tidak dikembalikan dan produk serta pelanggan tetap ada. Akun tujuan yang
sudah ada diperbarui dan sesi loginnya diakhiri. Masukkan dan ulangi kata sandi
masing-masing akun pada prompt tersembunyi. Migrasi ini menerima minimal 8
karakter untuk mendukung akun yang diminta; gunakan kata sandi unik minimal 12
karakter jika memungkinkan. Jangan jalankan ulang seeder dummy setelahnya.
Jika akun dummy masih terkait dengan saldo awal, pembelian barang, atau biaya
operasional, penghapusan akun dapat gagal karena referensi database. Periksa
data tersebut sebelum menjalankan migrasi; jangan hapus data usaha untuk
memaksakan migrasi.

## Testing aplikasi dengan data dummy

Seeder ini membuat akun `admin`, `ayah`, dan `ibu`. Semua akun memakai kata sandi
`TokoSanga123!`. Data uji mencakup pembeli reguler, reseller, produk, stok,
penjualan lunas/sebagian/berhutang, pengambilan uang, pinjaman, dan pelunasan
sebagian. Jalankan seeder hanya pada database pengembangan atau database uji,
bukan database yang berisi data usaha. Seeder dapat menimpa kata sandi akun
`admin`, `ayah`, dan `ibu`, serta mengubah produk dan pelanggan dengan SKU atau
nomor telepon yang sama. Setelah memastikan `DATABASE_URL` menunjuk ke database
uji terpisah, jalankan `npm run db:seed -w @sanga/api`.

Gunakan `npm run build` untuk membangun dan memeriksa tipe. Tes integrasi
mencakup autentikasi, produk, penjualan, keuangan, dan saldo. Siapkan database
uji kosong dan terpisah dari database usaha, lalu terapkan migrasi dan jalankan
tes dengan URL database uji:

```sh
DATABASE_URL="mysql://..." npm exec -w @sanga/api -- prisma migrate deploy
TEST_DATABASE_URL="mysql://..." npm test
```

Kedua URL tersebut harus menunjuk ke database uji yang sama. Tes membuat dan
menghapus data uji; jangan gunakan database usaha. Tanpa `TEST_DATABASE_URL`,
tes integrasi dilewati.

## Harga beli produk

Isi harga beli dan harga jual per barang pada menu Produk. Markup ditampilkan
sebagai persentase terhadap harga beli; harga beli nol tidak memiliki persentase
markup. Harga beli saat penjualan dicatat tersimpan bersama item penjualan, sehingga
perubahan harga beli produk berikutnya tidak mengubah biaya transaksi lama.
Harga beli produk dan item penjualan lama yang belum dicatat tetap tidak diketahui;
memperbarui harga beli produk tidak mengisi riwayat secara otomatis.
Riwayat penjualan dapat dicari berdasarkan invoice atau pembeli dan difilter
berdasarkan rentang tanggal; tiap halaman memuat maksimal 20 penjualan. Ringkasan
penjualan harian dan piutang dihitung oleh database.

Untuk mengunduh penjualan, pilih tanggal awal dan akhir di menu Penjualan lalu
klik **Unduh Excel**. File menggunakan tanggal dan pencarian yang sedang diisi,
termasuk tanggal awal dan akhir serta semua halaman hasil, meskipun filter belum
diterapkan pada tabel. Tanggal mengikuti zona waktu server. File `.xlsx`
berisi sheet ringkasan penjualan dan detail produk; apabila tidak ada hasil,
file tetap berisi judul kolom.

Daftar pembeli, produk, transaksi keuangan, dan riwayat pelunasan dimuat maksimal
20 data per halaman. Saat mencatat penjualan, cari pembeli atau produk di kotak
pilihan dan gulir daftar untuk memuat halaman berikutnya. Menu memuat data ketika
dibuka; total keuangan dihitung dari
seluruh transaksi di database, bukan hanya dari halaman yang terlihat.
Endpoint produk publik yang sudah ada belum memiliki pagination.

Dashboard membandingkan dua rentang tanggal (secara awal bulan ini dan bulan
sebelumnya). Total penjualan mencakup transaksi yang belum dibayar. Laba kotor
adalah total setelah diskon dikurangi harga beli item saat penjualan; transaksi
tanpa harga beli lengkap tidak dimasukkan ke laba dan ditandai sebagai belum
lengkap. Laba kotor bukan laba bersih dan tidak mencakup biaya operasional,
pengambilan, atau pinjaman pemilik. Tanggal menggunakan zona waktu server.

## Saldo usaha dan pembelian barang

Di menu Keuangan, isi saldo awal sebagai uang tunai dan rekening gabungan yang
tersedia **sebelum transaksi pada tanggal mulai**. Transaksi pada tanggal itu
ikut dihitung; jangan masukkan saldo akhir hari bersama transaksi hari yang
sama karena akan terhitung ganda. Mengubah saldo awal atau tanggal akan
menghitung ulang saldo. Pengeluaran tetap bisa dicatat jika saldo menjadi negatif.

Saldo dihitung dari saldo awal ditambah jumlah pembayaran yang diterima saat
penjualan dan pengembalian pinjaman pemilik, dikurangi pembelian barang, biaya
operasional, pengambilan, serta pinjaman pemilik. Piutang yang belum dibayar
tidak menambah saldo. Aplikasi belum menyediakan pencatatan pembayaran piutang
penjualan setelah transaksi dibuat. Transaksi sebelum tanggal mulai dan yang
bertanggal setelah hari ini tidak dihitung. Tanggal menggunakan zona waktu server.

Catat pembelian barang yang telah dibayar melalui menu Keuangan: stok bertambah
dan saldo berkurang dalam transaksi yang sama. Harga beli produk diperbarui
mengikuti pembelian dengan tanggal terbaru; harga beli pada penjualan lama tetap
tidak berubah. Jangan mencatat ulang pembelian yang sudah termasuk stok saat ini.
Biaya operasional dicatat terpisah dan tidak memengaruhi stok. Stok awal yang
dimasukkan saat membuat produk tidak otomatis mengurangi saldo.

## Catatan deployment

Konfigurasi di atas hanya untuk pengembangan lokal. Untuk produksi, atur
`NODE_ENV=production` dan `APP_ORIGIN` ke origin HTTPS aplikasi pengelolaan.
API mendengarkan pada localhost; gunakan reverse proxy agar frontend dan `/api`
tersedia pada origin yang sama. Jangan membuka MySQL ke internet. Lindungi aplikasi
dengan kontrol akses tambahan, siapkan backup terpisah, dan uji pemulihannya.
Deployment ke server rumah dan integrasi Astro belum dikonfigurasi.

Pembatas percobaan login saat ini menggunakan penyimpanan proses dan alamat
koneksi langsung. Di belakang reverse proxy, pengguna dapat berbagi batas yang
sama; konfigurasi proxy tepercaya dan pembatasan terpusat perlu disiapkan sebelum
deployment publik.
