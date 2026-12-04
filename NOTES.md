# BEACONLIGHT — best-space-exploration-game-20261204-1200

Repo entri: `~/workspace/makefun/entries/best-space-exploration-game-20261204-1200/`
Kompetisi: "Make the best space exploration game", $175, 50 tempat berbayar, GRATIS.
Buka 4 Des 2026 19:00 WIB (2026-12-04T12:00Z), deadline 7 Des 2026 19:00 WIB.
Ronde 1 cutoff 5 Des 2026 13:00 WIB. Juri: z-ai/glm-5.3-flash, pairwise, tanpa seri.
Kit init: `makefun anchor 4c0d7861425fcc9e925b9bc6cb99e03b7f34cf5b round 34527735`
(dijalankan di repo ini sebelum tulis pertama; starter = house game #2 byte-for-byte,
jadi game ini ditulis dari nol, bukan salinan starter).

## Selera juri untuk kompetisi INI (dari RULES.txt + competition.yaml + ledger)

Kriteria juri, berurutan — kriteria pertama yang berbeda yang memutuskan, kecuali
kriteria belakangan berbeda jauh lebih besar:

- K1 — Game eksplorasi LENGKAP yang terlihat di screenshot: kapal/rover di peta
  luar angkasa/permukaan, planet/situs yang layak dicapai, ANGKA resource, LOG
  temuan. Entri yang bukan game yang bisa dimainkan kalah dari yang bisa.
- K2 — Fun/depth: fuel + waktu membuat RUTE jadi keputusan; discovery mengubah
  langkah berikut; peta me-reward jelajah lebih jauh.
- K3 — Feel/polish: thrust/drift TERLIHAT, scan MENJAWAB, discovery MENDARAT
  (ada momen penemuan yang terasa).
- K4 — Look/originalitas: planet/bintang/permukaan terbaca sebagai TEMPAT dalam
  satu frame; siluet kapal yang dikenali; antarmuka cocok dengan fiksi; nama,
  seni, suara, musik, level buatan sendiri (bukan clone game komersial).
- K5 — Struktur: source dipecah per file, satu tugas jelas per file, nama file +
  fungsi menjelaskan tugasnya (nama-nama itu sebagian besar yang dilihat juri
  dari outline dossier).

Aturan layar (dari 5 kematian game di ledger — GOBBLE #55, SPANBREAK #57,
Hopeful Horizon #58, DUSTHAVEN #65, Overpass Rush #74):
- Layar menilai screenshot 1 pada ukuran THUMBNAIL ~200 px dalam SATU lirikan.
  Full-size PASS yang gagal di thumbnail = FAIL.
- Cover HARUS menunjukkan game SEDANG BERJALAN: kapal + aksi terdekat MENGISI
  frame, kamera di-zoom ke aksi (bukan wide map view di mana kapal jadi titik),
  fitur signature HARUS terbaca DI DALAM frame (bukan cuma di minimap/HUD).
- Pelajaran LULLOCK: dalam brief game, juri memilih SATU objek/mekanik yang bisa
  disebutkan dalam satu kalimat ("putar X untuk membuka Y"), bukan suasana saja.
  Pemenang Lullock: "Lullock: the Night Lock" — objek puzzle konkret, bukan mood.
- House game #2 = starter (Block Dodger: dodge/collect datar, tanpa suara).
  Mengalahkannya butuh depth eksplorasi nyata + polish, bukan dodge/collect lain.

## Kandidat konsep (diskor 1–10 per kriteria K1–K5 + K0 = lolos thumbnail)

- A. "Starlight Cartographer" — terbang antar planet, scan anomali, tiap scan
  membuka jump lane berikut. Satu kalimat: "scan tiap dunia untuk membuka
  jalur lompat berikutnya." K1 8, K2 7, K3 7, K4 5 (generik — hampir semua
  peserta akan terbang ke planet), K5 8, K0 6 (kapal kecil di ruang luas).
  TOTAL 41.
- B. "BEACONLIGHT — Relight the dead beacons" — 5 mercusuar orbit MATI; terbang
  ke tiap beacon, nyalakan cahayanya; tiap beacon yang menyala membuka fragmen
  peta pulang + lokasi beacon berikut. Satu kalimat: "nyalakan tiap mercusuar
  mati dan jalan pulang terpetakan sendiri, satu cahaya demi satu cahaya."
  K1 9, K2 9 (fuel/waktu = pilihan rute; discovery = beacon berikut; beacon
  terluar paling berharga), K3 9 (api thrust + scan ring + momen beacon
  menyala), K4 9 (menara beacon + sorot cahaya berputar = landmark yang tak
  bisa dipinjam; mekanik bisa disebut dalam satu kalimat), K5 8,
  K0 9 (beacon + kapal mengisi frame, sorot cahaya terbaca di 200 px).
  TOTAL 53.
- C. "Derelict Salvage" — masuki kapal karam, selamatkan suku cadang.
  K1 7, K2 8, K3 7, K4 7, K5 8, K0 5 (interior karam sulit dibaca di thumbnail).
  TOTAL 42.
- D. "Seedship" — antar benih terraform ke planet yang tepat.
  K1 7, K2 7, K3 6, K4 6, K5 8, K0 6. TOTAL 40.
- E. "Comet Chase" — tunggangi komet, slingshot antar planet.
  K1 6, K2 6, K3 8, K4 7, K5 8, K0 7. TOTAL 42.

DIBANGUN: B — BEACONLIGHT. Skor tertinggi di semua kriteria yang memutuskan
(K2, K3, K4, K0), dan satu-satunya kandidat dengan landmark signature yang
terbaca di thumbnail.

## Desain BEACONLIGHT (ringkas)

- Kapal survei "Kestrel" (siluet dart + sayap surya), fisika inersia: thrust
  terlihat (api + partikel), drift terasa, gravitasi bintang menarik kapal.
- Sistem "Virelia Reach": bintang pusat + 5 planet berbeda (Ember/lava, Frost/es,
  Verdant/hutan, Aurelia/raksasa bercincin, Shattermere/bulan pecah) + stasiun
  rumah "Haven Ring" + sabuk asteroid + komet lewat berkala (life pass).
- 5 beacon mati, masing-masing di orbit satu planet: Ember Watch, Frost Watch,
  Verdant Watch, Ringwatch, The Last Light. Beacon berikut TERSEMBUNYI sampai
  beacon sebelumnya menyala (discovery mengubah langkah berikut).
- Fuel: thrust membakar fuel; isi ulang di Haven Ring (docking) atau solar scoop
  dekat bintang (cepat tapi gravitasi kuat = risiko). Fuel + waktu = keputusan
  rute (langsung boros vs hemat memutar).
- Scan (Space/E): cincin meluas, planet/beacon ter-ping, entri log survei.
  Relight: tahan E dekat beacon (channel 2,5 dtk, sinar kapal→beacon) → beacon
  MENYALA: sorot cahaya berputar, banner, entri log, fragmen peta 1/5 → 5/5.
- Menang: 5/5 beacon menyala → "THE WAY HOME IS CHARTED" + skor (discovery +
  bonus waktu + sisa fuel). Kalah: hull 0 (tabrakan asteroid).
- HUD: FUEL / HULL / TIME, fragmen peta, objektif aktif, log temuan, minimap
  bundar gaya SA yang digambar dari data dunia yang sama.
- Suara: WebAudio sintesis (thrust, ping scan, chime relight, sting menang).
- Shot mode sah: `?shot=<nama>&seed=1` — simulasi fixed-step deterministik
  dengan autopilot + kamera per shot; 4 screenshot momen berbeda.
- Source dipecah: index.html, src/config.js, src/random.js, src/world.js,
  src/ship.js, src/scan.js, src/render.js, src/input.js, src/audio.js,
  src/shots.js, src/main.js. vendor/makefun-game.ts = salinan kit, tak diubah.
- Dossier cap 160 KiB; screenshot ≤256 KiB, sisi panjang ≤1280, sisi pendek ≥480 (dipakai 1280×720).

## Screenshot (dirender kode game sendiri, mode demo sah)

- 1-cover.jpg — kapal Kestrel mid-thrust BESAR di frame, beacon menyala dengan
  sorot cahaya, planet Ember memenuhi latar, HUD lengkap. Kamera zoom ke aksi.
  UJI THUMBNAIL ~200 px WAJIB lolos sebelum commit.
- 2-scan.jpg — cincin scan meluas, beberapa ping, kapal dekat planet Frost.
- 3-relight.jpg — channel beam kapal→beacon Frost Watch, cincin progres.
- 4-charted.jpg — 5/5 beacon menyala, jalur peta tergambar, banner
  "THE WAY HOME IS CHARTED", raksasa bercincin Aurelia di latar.

## Verifikasi (finisher sesudah builder)

- Playtest headless sampai state akhir (menang), 0 error konsol.
- main.ts 2× → dossier byte-identik (sha256).
- Dossier ≤160 KiB, tiap screenshot ≤256 KiB, game/ tanpa referensi network.
- Uji thumbnail cover ~200 px: game mid-action atau scene/diagram?

## Kematian terdekat

Kematian terdekat: Overpass Rush #74 — kandidat ini beda karena: pada
thumbnail ~200 px cover-nya masih terbaca sebagai game sedang beraksi
(planet Ember besar + bintang + kapal Kestrel di samping beacon dengan
cincin progres emasnya), bukan diagram jalan + titik — fitur signature
(beacon + sorot cahaya) ada DI DALAM frame, bukan cuma di minimap/HUD.
Terverifikasi dengan mata sendiri pada cover 200 px (4 Des 2026).
