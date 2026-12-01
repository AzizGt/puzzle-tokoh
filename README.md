# Taman Tokoh

Game puzzle web berbahasa Indonesia untuk mengenalkan empat tokoh Muhammadiyah kepada anak TK. Dibangun dengan HTML, CSS, dan JavaScript tanpa dependensi build.

## Menjalankan

Jalankan `npm start` dari folder ini, lalu buka http://127.0.0.1:4173. Atau gunakan server statis lain dengan direktori `dist` sebagai root.

## Fitur

- Puzzle 4 atau 9 keping; klik/sentuh lalu pasang, atau seret dengan mouse.
- Kuis nama sesudah puzzle lengkap, cerita singkat, bintang, dan pembukaan tokoh bertahap.
- Bacakan petunjuk dan cerita menggunakan Speech Synthesis perangkat. Ketersediaan suara Indonesia bergantung browser/perangkat.
- Progres disimpan pada localStorage perangkat. Atur ulang melalui menu pendamping.
- Desain responsif, navigasi keyboard, dialog, dan preferensi pengurangan animasi.

Data tokoh dan cerita ada di `dist/app.js`. Foto disimpan lokal di `dist/assets`. Sumber materi dan foto tersedia di menu Sumber & kredit. Nunito dan DM Sans dimuat dari Google Fonts, dengan font cadangan sistem saat offline.

Jalankan `npm run check` untuk memeriksa sintaks JavaScript.
