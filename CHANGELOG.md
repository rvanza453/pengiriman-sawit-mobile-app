# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2025-12-30

### 🎉 Initial Release

#### Added
- Input form untuk data header (Tanggal, Afdeling, Nopol, Nama Kerani, dll)
- Input data TPH dengan fitur:
  - Input Blok, No TPH, Jumlah Janjang
  - Input BJR (Berat Janjang Rata-rata)
  - Input Kg Brondolan
  - Auto-calculate Kg Total: `(Janjang × BJR) + Kg Brondolan`
  - GPS tracking koordinat lokasi
  - Camera capture untuk foto bukti
  - Timestamp otomatis
- Summary view dengan fitur:
  - Filter per Blok
  - Total Janjang & Kg
  - Preview foto
- Export functionality:
  - Export ke Excel (XLS) format
  - Export ke PDF document
  - Export ke PNG image
  - Export ke JSON (backup lengkap dengan foto base64)
- Data management:
  - Auto-save ke local storage (Capacitor Filesystem)
  - Fallback ke localStorage
  - Import/Restore dari backup JSON
  - Reset data dengan cleanup foto fisik
- UI/UX:
  - Modern design dengan Tailwind CSS
  - Responsive layout
  - Loading states
  - Error handling

#### Technical
- React 19.2.0
- Vite 7.2.4
- Capacitor 7.4.4
- Tailwind CSS 3.4.1
- Support untuk Android platform

### 📁 Project Structure
- Organized source code structure:
  - `src/components/` - React components
  - `src/utils/` - Utility functions
  - `src/constants/` - App configuration
  - `src/styles/` - Additional styles
- Proper `.gitignore` configuration
- Comprehensive documentation (README.md)

---

## Future Plans

### [1.1.0] - Planned
- [ ] iOS support
- [ ] Offline sync with server
- [ ] User authentication
- [ ] Multi-user support
- [ ] Advanced reporting features

### [1.2.0] - Planned
- [ ] Dashboard analytics
- [ ] Historical data comparison
- [ ] CSV export support
- [ ] Print functionality

---

**Note**: This changelog will be updated with each release.

