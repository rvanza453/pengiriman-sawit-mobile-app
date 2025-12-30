# 📱 E-Transport System - Pengiriman Sawit Mobile App

Aplikasi mobile berbasis React + Capacitor untuk monitoring dan pelaporan pengiriman TBS (Tandan Buah Segar) sawit.

## 📋 Deskripsi Aplikasi

Aplikasi ini digunakan untuk mencatat dan melaporkan pengiriman TBS sawit dari kebun ke pabrik. Fitur utama:

- ✅ Input data pengiriman per TPH (Tempat Pengumpulan Hasil)
- 📸 Capture foto sebagai bukti pengiriman
- 📍 GPS tracking koordinat lokasi
- 📊 Summary laporan dengan filter per blok
- 💾 Auto-save data lokal (offline-ready)
- 📤 Export ke berbagai format: PDF, Excel, PNG, JSON
- 🔄 Backup & Restore data

## 🛠️ Tech Stack

- **Frontend Framework**: React 19.2.0
- **Build Tool**: Vite 7.2.4
- **Mobile Framework**: Capacitor 7.4.4
- **Styling**: Tailwind CSS 3.4.1
- **Export Libraries**: 
  - jsPDF (PDF generation)
  - html2canvas (Screenshot)
- **Target Platform**: Android (iOS ready)

## 📁 Struktur Project

```
pengiriman-mobile-app/
├── android/                    # Android native project
│   ├── app/
│   │   ├── src/
│   │   └── build.gradle
│   └── capacitor-cordova-android-plugins/
├── src/                        # Source code
│   ├── components/            # React components
│   │   └── ui/               # UI components (Button, Card)
│   ├── utils/                # Utility functions
│   │   ├── capacitorHelpers.js   # Capacitor API helpers
│   │   ├── dateHelpers.js       # Date formatting helpers
│   │   └── exportHelpers.js     # Export functionality
│   ├── constants/            # App constants & config
│   │   └── config.js
│   ├── styles/              # Additional styles (if needed)
│   ├── App.jsx              # Main application component
│   ├── App.css              # App styles
│   ├── main.jsx             # Application entry point
│   └── index.css            # Global styles (Tailwind)
├── public/                   # Public assets
├── capacitor.config.json    # Capacitor configuration
├── vite.config.js           # Vite configuration
├── tailwind.config.js       # Tailwind configuration
├── postcss.config.js        # PostCSS configuration
├── eslint.config.js         # ESLint configuration
├── package.json             # Dependencies
└── README.md                # Documentation (this file)
```

## 🚀 Setup & Installation

### Prerequisites

- Node.js >= 16.x
- npm >= 8.x
- Android Studio (untuk development Android)
- JDK 17 (untuk build Android)

### Installation Steps

1. **Clone repository dan install dependencies**
   ```bash
   npm install
   ```

2. **Install Capacitor dependencies**
   ```bash
   npm install @capacitor/core @capacitor/android @capacitor/cli
   ```

3. **Sync Capacitor**
   ```bash
   npx cap sync
   ```

## 💻 Development

### Web Development Mode

```bash
npm run dev
```

Aplikasi akan berjalan di `http://localhost:5173`

### Build untuk Production

```bash
npm run build
```

Output build akan ada di folder `dist/`

### Sync ke Android

Setelah build, sync ke Android project:

```bash
npx cap sync android
```

### Build APK/AAB

1. Buka Android Studio:
   ```bash
   npx cap open android
   ```

2. Di Android Studio:
   - Untuk Debug APK: `Build > Build Bundle(s) / APK(s) > Build APK(s)`
   - Untuk Release AAB: `Build > Generate Signed Bundle / APK`

### Lokasi Output Build

- Debug APK: `android/app/build/outputs/apk/debug/`
- Release APK/AAB: `android/app/build/outputs/apk/release/` atau `bundle/release/`

## 📱 Fitur Aplikasi

### 1. Input Data Header
- Tanggal pengiriman
- Afdeling
- Nomor Polisi (Nopol)
- Nomor Kendaraan
- Nama Kerani
- NIK Kerani

### 2. Input Data TPH (Per Item)
- Blok
- Nomor TPH
- Jumlah Janjang
- BJR (Berat Janjang Rata-rata)
- Kg Brondolan
- **Kg Total** (auto-calculate: `(Janjang × BJR) + Kg Brondolan`)
- Koordinat GPS
- Foto bukti pengiriman
- Waktu input (auto)

### 3. Summary & Laporan
- View laporan dengan urutan input (No 1 = Input pertama)
- Filter per Blok
- Total Janjang & Total KG
- Preview sebelum export

### 4. Export & Backup
- **Excel (XLS)**: Format tabel untuk analisis
- **PDF**: Dokumen laporan formal
- **PNG**: Screenshot laporan
- **JSON**: Backup lengkap (termasuk foto dalam base64)

### 5. Data Management
- Auto-save lokal (Capacitor Filesystem)
- Fallback ke localStorage
- Import/Restore dari backup JSON
- Reset data & hapus foto

## 📂 Storage Locations

Data disimpan di:
- **App Data**: `Internal Storage/Android/data/com.pengirimanSawit.app/files/Data/`
- **Foto**: `Internal Storage/Documents/Transport Sawit/Foto/`
- **Export**: `Internal Storage/Documents/Transport Sawit/Export/`
- **Backup**: `Internal Storage/Documents/Transport Sawit/Backup/`

## 🔧 Configuration

### Capacitor Configuration

File: `capacitor.config.json`

```json
{
  "appId": "com.pengirimanSawit.app",
  "appName": "Pengiriman Sawit Mobile",
  "webDir": "dist"
}
```

### App Configuration

File: `src/constants/config.js`

Anda bisa mengubah:
- Nama file data storage
- Folder paths
- Image compression settings
- App metadata

## 🐛 Troubleshooting

### 1. Build Error "Android SDK not found"
- Pastikan Android Studio sudah terinstall
- Set `ANDROID_HOME` environment variable

### 2. GPS tidak bekerja
- Pastikan permission GPS sudah diizinkan
- Cek apakah GPS device aktif

### 3. Foto tidak tersimpan
- Pastikan permission WRITE_EXTERNAL_STORAGE granted
- Cek storage space device

### 4. Error saat export PDF
- Clear cache browser/app
- Coba export format lain (Excel/PNG)

## 📝 Development Notes

### Code Organization

1. **Components** (`src/components/`): Komponen React yang reusable
2. **Utils** (`src/utils/`): Pure functions untuk logic & helpers
3. **Constants** (`src/constants/`): Konfigurasi & konstanta app

### Best Practices

- Gunakan komponen dari `src/components/ui/` untuk konsistensi UI
- Semua interaksi dengan Capacitor API ada di `src/utils/capacitorHelpers.js`
- Export functionality ada di `src/utils/exportHelpers.js`
- Jangan hardcode nilai, gunakan constants dari `src/constants/config.js`

### Git Workflow

File yang **TIDAK** boleh di-commit:
- `node_modules/`
- `dist/`
- `android/app/build/`
- `android/build/`
- File keystore (`.keystore`, `.jks`, `KeyPengiriman*`)
- `.env` files

Sudah dikonfigurasi di `.gitignore`

## 🔐 Security Notes

⚠️ **PENTING**: 
- File keystore (`KeyPengirimanSawit` atau `.jks`) **JANGAN PERNAH** di-commit ke repository
- Simpan keystore di tempat yang aman
- Backup keystore password
- Jika keystore hilang, tidak bisa update app di Play Store

## 📞 Support & Contact

Untuk pertanyaan atau issue, hubungi:
- Developer: [Revanza]
- Email: [rvanza453@gmail.com]

## 📄 License

EPD Saraswanti

---

**Version**: 1.0.0  
**Last Updated**: Desember 2025  
**Maintained by**: Revanza Staff Saraswanti
