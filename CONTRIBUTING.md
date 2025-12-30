# Contributing Guidelines

## 🎯 Development Workflow

### 1. Setup Development Environment

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

### 2. Making Changes

- Buat branch baru untuk setiap fitur/fix
- Gunakan naming convention: `feature/nama-fitur` atau `fix/nama-bug`
- Pastikan code berjalan tanpa error sebelum commit

### 3. Code Style

- Gunakan ESLint untuk linting: `npm run lint`
- Format code dengan konsisten (gunakan EditorConfig)
- Tambahkan komentar untuk logic yang kompleks

### 4. Commit Guidelines

Format commit message:
```
<type>: <subject>

<body> (optional)
```

Types:
- `feat`: Fitur baru
- `fix`: Bug fix
- `docs`: Perubahan dokumentasi
- `style`: Formatting, missing semi colons, etc
- `refactor`: Refactoring code
- `test`: Menambah testing
- `chore`: Maintenance

Contoh:
```
feat: tambah filter blok di summary view

Menambahkan dropdown filter untuk memfilter data berdasarkan blok
di halaman summary laporan.
```

## 📝 Code Organization Rules

### Components

- Satu component per file
- Gunakan PascalCase untuk nama file component
- Export default untuk component utama
- Tambahkan JSDoc comment untuk props yang kompleks

### Utils

- Pure functions saja (no side effects)
- Export named functions
- Tambahkan JSDoc comment
- Include error handling

### Constants

- Gunakan UPPER_SNAKE_CASE untuk constants
- Group related constants dalam object
- Export named exports

## 🧪 Testing

Sebelum commit:
1. Test di development mode: `npm run dev`
2. Test build production: `npm run build`
3. Test di Android device/emulator
4. Check linter: `npm run lint`

## 📱 Mobile Development

### Testing di Android

1. Build & sync:
   ```bash
   npm run build
   npx cap sync android
   ```

2. Test di emulator/device:
   ```bash
   npx cap open android
   ```

3. Check console logs:
   ```bash
   npx cap run android -l
   ```

## 🐛 Bug Reports

Saat melaporkan bug, sertakan:
- Deskripsi bug
- Steps to reproduce
- Expected behavior
- Actual behavior
- Screenshots (jika perlu)
- Device info (model, Android version)

## 💡 Feature Requests

Saat mengajukan fitur baru:
- Deskripsi fitur
- Use case / problem yang dipecahkan
- Mockup/wireframe (jika ada)
- Priority (High/Medium/Low)

## 🔒 Security

- Jangan commit credentials, API keys, atau keystore
- Gunakan `.env` untuk sensitive data
- Report security issues secara private

## ✅ Pull Request Checklist

Sebelum submit PR:
- [ ] Code sudah di-test
- [ ] Tidak ada linter errors
- [ ] Build berhasil tanpa error
- [ ] Dokumentasi sudah di-update (jika perlu)
- [ ] Commit messages mengikuti convention
- [ ] Branch sudah up-to-date dengan main

## 📞 Questions?

Jika ada pertanyaan tentang development:
- Buka issue di repository
- Hubungi tech lead
- Check dokumentasi di README.md

---

Thank you for contributing! 🙏

