# Taman Tokoh

Game puzzle web berbahasa Indonesia untuk mengenalkan enam tokoh Muhammadiyah kepada anak TK. Dibangun dengan HTML, CSS, dan JavaScript tanpa dependensi build.

## Menjalankan

Jalankan `npm start` dari folder ini, lalu buka http://127.0.0.1:4173. Atau gunakan server statis lain dengan direktori `dist` sebagai root.

## Fitur

- Puzzle 4 atau 9 keping; klik/sentuh lalu pasang, atau seret dengan mouse.
- Kuis nama sesudah puzzle lengkap, cerita singkat, bintang, dan pembukaan tokoh bertahap.
- Bacakan petunjuk dan cerita menggunakan Speech Synthesis perangkat. Ketersediaan suara Indonesia bergantung browser/perangkat.
- Progres disimpan pada localStorage perangkat. Atur ulang melalui menu pendamping.
- Tampilan berfokus HP: navigasi bawah berlabel, tombol sentuh besar, papan dan keping dalam tampilan ringkas. Desktop juga didukung.
- Navigasi keyboard, dialog, dan preferensi pengurangan animasi.
- Enam tokoh: KH Ahmad Dahlan, Siti Walidah, Ki Bagus Hadikusumo, AR Fachruddin, Kasman Singodimedjo, dan Fakhruddin.
- Kunci kuis berturut-turut A, A, B, C, B, B; pilihan tetap mengikuti QuestionBox.
- Progres versi lama untuk tiga tokoh pertama dipertahankan; progres Mas Mansur tidak dialihkan ke AR Fachruddin.

Data enam tokoh, cerita, pilihan A/B/C, dan kunci jawaban sesuai QuestionBox ada di `dist/heroes.js`. Logika permainan ada di `dist/app.js`. Enam foto referensi dari `img/level1.png` sampai `img/level6.png` disalin tanpa perubahan ke `dist/assets`. Papan dan keping memakai rasio persegi sesuai foto sumber. Sumber materi dan foto tersedia di menu Sumber & kredit. Nunito dan DM Sans dimuat dari Google Fonts, dengan font cadangan sistem saat offline.

Jalankan `npm run check` untuk memeriksa sintaks JavaScript.

Jalankan `node verify.cjs` untuk memeriksa keenam kuis, pembukaan level, migrasi progres, serta puzzle 4/9 keping.
