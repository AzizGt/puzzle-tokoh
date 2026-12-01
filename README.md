# Taman Tokoh

Game puzzle tokoh Muhammadiyah untuk anak TK, dengan login kelompok, progres bersama, dan dasbor admin. Frontend HTML/CSS/JavaScript; backend Cloudflare Worker + D1. Tidak ada dependensi npm.

## Menjalankan lokal

Memerlukan Node.js 22.16 atau lebih baru dengan `node:sqlite`. Jalankan `node scripts/local-admin.mjs` dengan kata sandi admin (minimal 8 karakter) melalui stdin. Perintah ini membuat atau memperbarui akun admin di database lokal sehingga langsung bisa dipakai, termasuk saat server sudah berjalan. Hash disimpan di `.dev-vars.json` yang diabaikan Git; ID admin adalah `admin`. Menjalankan ulang perintah ini mengganti kata sandi admin lokal dan mengakhiri sesi admin lama, tanpa menghapus akun kelompok atau progres.

Contoh PowerShell untuk penggunaan lokal pertama:

```powershell
'AdminLokal123!' | node scripts/local-admin.mjs
npm start
```

Jalankan `npm start`, lalu buka http://127.0.0.1:4174. SQLite lokal berada di `.local/taman.db`; terpisah dari D1 produksi. Migrasi awal diterapkan oleh server lokal saat database masih kosong. Login admin lalu buat akun kelompok melalui tombol **Buat kelompok**.

## Akun dan progres

- Admin membuat ID, nama tampilan, dan kata sandi setiap kelompok. Tidak perlu data pribadi anak.
- Anggota memakai akun kelompok yang sama untuk berbagi progres antarperangkat. Kelompok berbeda memiliki progres terpisah.
- Level 1–2 selalu 4 keping; level 3–6 selalu 9 keping. Pemain tidak memilih jumlah keping.
- Progres level disimpan sesudah jawaban benar, diverifikasi server. Tantangan terikat sesi; bintang tidak bertambah ganda saat level diulang.
- Pembaruan progres dan dasbor admin setiap 15 detik. Progres yang dibagikan adalah penyelesaian level, bukan posisi keping yang sedang disusun.
- Admin melihat enam level, bintang, percobaan jawaban lain, dan waktu aktivitas terakhir (WIB). Menu **Ganti kata sandi** tersedia.
- Kata sandi disimpan sebagai hash PBKDF2 dengan salt; sesi memakai cookie HttpOnly, SameSite=Lax, Secure pada HTTPS. Login dibatasi; API menolak akses lintas kelompok dan non-admin.
- Progres lama dalam localStorage tidak otomatis dipindah ke akun kelompok agar hasil antar kelompok tidak tercampur.

## Musik dan materi

Musik latar memakai `public/assets/bgm.mp3`, disalin langsung dari berkas yang disediakan di `musik/bgm.mp3`. Pemutar memakai HTML Audio, berulang, tanpa YouTube atau video. Musik dimulai setelah tombol masuk atau mulai bermain diketuk. Menutup pengaturan dan berpindah level tidak menghentikan musik. Volume awal 20%, bisa diubah; suara diturunkan selama petunjuk dibacakan. Logout menghentikan musik; saat pindah tab musik dijeda dan dilanjutkan ketika kembali. Pilihan volume dan jeda disimpan pada perangkat.

Foto yang levelnya terkunci ditampilkan monokrom. Setelah level dibuka, foto kembali berwarna. Tombol **Logout** tersedia pada kartu akun, layar puzzle, dan dialog kuis; logout mengakhiri sesi perangkat tersebut dan mempertahankan progres kelompok di server.

Data tokoh dan pilihan kuis berada di `public/heroes.js`; kunci tetap A, A, B, C, B, B. Enam foto dari `img/level1.png`–`img/level6.png` disalin tanpa perubahan ke `public/assets`. Foto menyatu pada satu gambar latar papan; keping terpasang tidak memiliki celah. Sumber materi tersedia di menu **Sumber & kredit**.

## Build dan penerbitan

`npm run build` menghasilkan `dist/server/index.js` dengan aset publik tertanam. `.openai/hosting.json` mempertahankan ID Site dan binding D1 `DB`. SQL schema-only berada di `drizzle/`; Sites menerapkan migrasi saat publikasi. Runtime secret `ADMIN_BOOTSTRAP_HASH` dikonfigurasi di Sites, tidak ada dalam source atau bundle. Secret hanya dipakai untuk membuat akun admin pertama saat login berhasil; perubahan kata sandi berikutnya disimpan di database.

Hosting Sites tetap memiliki kebijakan akses tersendiri. Login kelompok tidak mengubah apakah tautan Site privat atau publik.

## Pemeriksaan

- `npm run check`: sintaks frontend dan backend.
- `npm test`: integrasi autentikasi/database, isolasi kelompok, otorisasi admin, progres, musik, dan alur puzzle.
- `node scripts/build.mjs`: build tanpa paket eksternal.

Pemeriksaan berbasis kode tidak menggantikan uji visual dan pemutaran YouTube pada HP nyata.
