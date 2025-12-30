# 📂 Project Structure Documentation

Dokumentasi lengkap struktur folder dan file dalam project ini.

## 🗂️ Root Directory

```
pengiriman-mobile-app/
├── 📁 android/              # Android native project (Capacitor)
├── 📁 public/              # Static assets untuk web
├── 📁 src/                 # Source code aplikasi (MAIN)
├── 📄 .editorconfig        # Editor configuration
├── 📄 .gitignore          # Git ignore rules
├── 📄 capacitor.config.json # Capacitor configuration
├── 📄 CHANGELOG.md        # Version history & changes
├── 📄 CONTRIBUTING.md     # Development guidelines
├── 📄 eslint.config.js    # ESLint configuration
├── 📄 index.html          # HTML entry point
├── 📄 package.json        # NPM dependencies & scripts
├── 📄 package-lock.json   # NPM lock file
├── 📄 postcss.config.js   # PostCSS configuration
├── 📄 PROJECT_STRUCTURE.md # This file
├── 📄 README.md           # Main documentation
├── 📄 tailwind.config.js  # Tailwind CSS configuration
└── 📄 vite.config.js      # Vite build configuration
```

## 📱 Source Code Structure (`src/`)

```
src/
├── 📁 components/          # React Components
│   └── 📁 ui/             # Reusable UI Components
│       ├── Button.jsx     # Button component dengan variants
│       ├── Card.jsx       # Card wrapper component
│       └── index.js       # Central export untuk UI components
│
├── 📁 utils/              # Utility Functions (Pure Functions)
│   ├── capacitorHelpers.js # Capacitor API helpers (File, Share, etc)
│   ├── dateHelpers.js      # Date & time formatting helpers
│   └── exportHelpers.js    # Export functionality (PDF, Excel, etc)
│
├── 📁 constants/          # Application Constants
│   └── config.js          # App configuration & constants
│
├── 📁 styles/             # Additional styles (if needed)
│
├── 📁 assets/             # Static assets (images, icons, etc)
│
├── 📄 App.jsx             # Main application component
├── 📄 App.css             # App-specific styles
├── 📄 main.jsx            # Application entry point
└── 📄 index.css           # Global styles (Tailwind imports)
```

## 🤖 Android Directory (`android/`)

Generated dan dikelola oleh Capacitor:

```
android/
├── 📁 app/                     # Main Android app
│   ├── 📁 src/
│   │   └── 📁 main/
│   │       ├── AndroidManifest.xml  # App manifest
│   │       ├── 📁 java/            # Java/Kotlin source
│   │       ├── 📁 res/             # Android resources
│   │       └── 📁 assets/          # Web build output (dari dist/)
│   └── build.gradle           # App-level Gradle config
│
├── 📁 capacitor-cordova-android-plugins/  # Cordova plugins wrapper
├── build.gradle              # Project-level Gradle config
├── gradle.properties         # Gradle properties
├── local.properties          # Local SDK paths
└── settings.gradle           # Gradle settings
```

## 📄 File Descriptions

### Configuration Files

| File | Purpose |
|------|---------|
| `.editorconfig` | Konsistensi code style antar editor |
| `.gitignore` | File/folder yang di-ignore oleh Git |
| `capacitor.config.json` | Konfigurasi Capacitor (App ID, name, web dir) |
| `eslint.config.js` | Aturan linting untuk JavaScript |
| `postcss.config.js` | Konfigurasi PostCSS (untuk Tailwind) |
| `tailwind.config.js` | Konfigurasi Tailwind CSS |
| `vite.config.js` | Konfigurasi Vite build tool |
| `package.json` | Dependencies & NPM scripts |

### Documentation Files

| File | Purpose |
|------|---------|
| `README.md` | Main documentation (setup, features, usage) |
| `CONTRIBUTING.md` | Guidelines untuk development |
| `CHANGELOG.md` | Version history dan perubahan |
| `PROJECT_STRUCTURE.md` | Dokumentasi struktur project (this file) |

### Source Code Files

| File/Folder | Purpose |
|-------------|---------|
| `src/main.jsx` | Entry point aplikasi, mount React ke DOM |
| `src/App.jsx` | Main component aplikasi |
| `src/index.css` | Global styles, Tailwind imports |
| `src/App.css` | App-specific styles |
| `src/components/ui/` | Reusable UI components |
| `src/utils/` | Helper functions & utilities |
| `src/constants/` | App configuration & constants |

## 🗄️ Data Storage Locations

Saat aplikasi berjalan, data disimpan di:

### Internal App Data
- **Path**: `Android/data/com.pengirimanSawit.app/files/Data/`
- **File**: `transport_saved_data.json`
- **Content**: Header data + Items array

### Documents (User Accessible)
- **Photos**: `Documents/Transport Sawit/Foto/`
- **Exports**: `Documents/Transport Sawit/Export/`
- **Backups**: `Documents/Transport Sawit/Backup/`

### Cache (Temporary)
- **Path**: `Cache/`
- **Usage**: Temporary files untuk sharing

## 🚫 Files NOT to Commit (in `.gitignore`)

### Build Outputs
- `dist/` - Web build output
- `android/app/build/` - Android build artifacts
- `android/build/` - Gradle build cache

### Dependencies
- `node_modules/` - NPM packages

### Sensitive Files
- `*.keystore`, `*.jks` - Android signing keys
- `KeyPengiriman*` - Project keystore files
- `.env*` - Environment variables
- `android/local.properties` - Local SDK paths

### IDE/OS Files
- `.vscode/`, `.idea/` - IDE settings
- `.DS_Store` - macOS metadata
- `Thumbs.db` - Windows metadata

## 📦 Build Outputs

### Web Build
```
npm run build
→ dist/
  ├── index.html
  ├── vite.svg
  └── assets/
      ├── index-[hash].js
      ├── index-[hash].css
      └── ...
```

### Android Build
```
npm run android:build
→ android/app/build/outputs/
  ├── apk/
  │   ├── debug/
  │   │   └── app-debug.apk
  │   └── release/
  │       └── app-release.apk
  └── bundle/
      └── release/
          └── app-release.aab
```

## 🔄 Development Workflow

```mermaid
graph LR
    A[Edit src/] --> B[npm run build]
    B --> C[npx cap sync]
    C --> D[npx cap open android]
    D --> E[Test in Android Studio]
```

## 📚 Dependencies Overview

### Production Dependencies
- **React 19** - UI Framework
- **Capacitor 7** - Native bridge
- **jsPDF** - PDF generation
- **html2canvas** - Screenshot capture
- **lucide-react** - Icons

### Development Dependencies
- **Vite 7** - Build tool & dev server
- **Tailwind CSS 3** - Utility-first CSS
- **ESLint** - Code linting
- **PostCSS** - CSS processing

## 🎯 Key Directories for Development

Saat development, Anda akan sering bekerja di:

1. **`src/App.jsx`** - Main application logic
2. **`src/components/`** - Saat membuat component baru
3. **`src/utils/`** - Saat menambah helper functions
4. **`src/constants/config.js`** - Saat mengubah konfigurasi

## 🔒 Security Notes

⚠️ **PENTING**:
- File `KeyPengirimanSawit` (keystore) ada di root tapi sudah di-ignore
- **JANGAN HAPUS** keystore, tapi **JANGAN COMMIT** ke Git
- Backup keystore di tempat aman (bukan di repository)

---

**Last Updated**: Desember 2025  
**Maintained by**: Tim IT

