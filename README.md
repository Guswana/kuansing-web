# Kuansing Web

**Integrated Web Application Platform — BPS Kabupaten Kuantan Singingi**

Kuansing Web merupakan platform pengembangan dan integrasi aplikasi berbasis web yang dirancang untuk mendukung kebutuhan digitalisasi, pengelolaan informasi, serta penyediaan layanan aplikasi di lingkungan Badan Pusat Statistik (BPS) Kabupaten Kuantan Singingi.

Proyek ini dikembangkan dengan pendekatan modular menggunakan Next.js sebagai frontend, Laravel sebagai backend API, dan MySQL sebagai sistem basis data. Arsitektur tersebut memungkinkan setiap aplikasi dikembangkan dan dikelola secara terpisah, tetapi tetap berada dalam satu ekosistem platform.

---

## 1. Project Overview

Kuansing Web dikembangkan sebagai platform terpusat untuk mengintegrasikan berbagai aplikasi web yang digunakan dalam mendukung kegiatan operasional dan pelayanan statistik di BPS Kabupaten Kuantan Singingi.

Pengembangan platform ini terinspirasi dari konsep integrasi aplikasi web BPS, seperti portal aplikasi BPS Provinsi Riau.

Dengan pendekatan ini, berbagai aplikasi dapat dikembangkan sebagai modul yang saling terintegrasi tanpa harus membangun sistem yang sepenuhnya terpisah.

### Project Objectives

Tujuan pengembangan Kuansing Web adalah:

- Menyediakan platform terpusat untuk mengakses berbagai aplikasi web BPS Kabupaten Kuantan Singingi.
- Mengintegrasikan berbagai aplikasi dalam satu ekosistem sistem informasi.
- Mempermudah pengembangan, pemeliharaan, dan pengelolaan aplikasi.
- Menerapkan arsitektur modular agar penambahan fitur dan aplikasi baru dapat dilakukan secara bertahap.
- Menyediakan sistem autentikasi dan pengelolaan hak akses pengguna.
- Mengoptimalkan pemanfaatan infrastruktur hosting yang tersedia.

---

## 2. System Architecture

Kuansing Web menggunakan arsitektur **Modular Monolith dengan pendekatan Monorepo**.

Frontend dan backend dikembangkan sebagai dua aplikasi terpisah dalam satu repository GitHub.

### Architecture Overview

```text
                    USER
                      |
                      v
             NEXT.JS FRONTEND
              (User Interface)
                      |
                      | HTTP / REST API
                      | /api/v1/
                      v
               LARAVEL BACKEND
              (Application Logic)
                      |
                      v
                   MYSQL
                  DATABASE
```

### Architecture Components

| Component | Technology | Responsibility |
|---|---|---|
| Frontend | Next.js | User interface dan interaksi pengguna |
| Backend | Laravel | Business logic dan REST API |
| Database | MySQL | Penyimpanan data aplikasi |
| API | REST API | Komunikasi frontend dan backend |
| Authentication | Laravel Sanctum | Autentikasi API |
| Authorization | Laravel Policies / RBAC | Pengelolaan hak akses |

### Architecture Principles

1. **Separation of Concerns**  
   Frontend dan backend memiliki tanggung jawab masing-masing.

2. **Modular Development**  
   Fitur dikembangkan berdasarkan modul agar mudah dikelola dan diperluas.

3. **API-First Approach**  
   Komunikasi antara frontend dan backend dilakukan melalui REST API dengan prefix `/api/v1/`.

4. **Scalability**  
   Struktur aplikasi dirancang agar dapat dikembangkan sesuai kebutuhan organisasi.

---

## 3. Technology Stack

### Frontend

- Next.js
- React
- TypeScript
- Tailwind CSS
- Node.js
- npm

### Backend

- Laravel
- PHP
- Composer
- Laravel Sanctum
- Laravel Migrations

### Database

- MySQL

### Development Tools

- Visual Studio Code
- Git
- GitHub
- Postman / API Client

*Catatan: Versi spesifik setiap dependensi mengikuti konfigurasi aktual pada masing-masing proyek.*

---

## 4. Project Structure

Repository ini menggunakan struktur direktori berikut:

```text
kuansing-web/
│
├── frontend/                # Next.js Application
│   ├── public/              # Static assets
│   ├── src/
│   │   ├── app/             # App Router
│   │   ├── components/      # Reusable components
│   │   ├── features/        # Feature-based modules
│   │   ├── hooks/           # Custom React hooks
│   │   ├── lib/             # Utilities and configurations
│   │   └── types/           # TypeScript definitions
│   │
│   ├── package.json
│   └── next.config.ts
│
├── backend/                 # Laravel Application
│   ├── app/
│   │   ├── Http/
│   │   │   ├── Controllers/
│   │   │   ├── Middleware/
│   │   │   └── Requests/
│   │   ├── Models/
│   │   └── Policies/
│   │
│   ├── bootstrap/
│   ├── config/
│   ├── database/
│   │   ├── migrations/
│   │   ├── seeders/
│   │   └── factories/
│   │
│   ├── routes/
│   ├── storage/
│   ├── tests/
│   ├── .env.example
│   └── composer.json
│
├── database-docs/           # Database documentation
│
├── .gitignore
└── README.md
```

Keterangan:

- `frontend/`: Menyimpan seluruh kode aplikasi Next.js.
- `backend/`: Menyimpan seluruh kode aplikasi Laravel.
- `database-docs/`: Menyimpan dokumentasi skema, relasi, dan rancangan database.
- `README.md`: Dokumentasi utama proyek.

---

## 5. Prerequisites

Pastikan perangkat pengembangan telah memiliki perangkat lunak berikut.

| Software | Requirement |
|---|---|
| Node.js | Compatible with installed Next.js version |
| npm | Included with Node.js |
| PHP | 8.1 or compatible with Laravel version |
| Composer | 2.x |
| MySQL | Compatible version |
| Git | Latest stable version |

PHP extensions yang diperlukan Laravel harus diaktifkan, termasuk:

- OpenSSL
- PDO
- PDO MySQL
- Mbstring
- Tokenizer
- XML
- Ctype
- JSON
- BCMath
- Fileinfo

---

## 6. Installation Guide

### 6.1. Clone Repository

Clone repository dari GitHub:

```bash
git clone https://github.com/Guswana/kuansing-web.git

cd kuansing-web
```

### 6.2. Install Frontend Dependencies

Masuk ke direktori frontend:

```bash
cd frontend
```

Install seluruh dependensi:

```bash
npm install
```

### 6.3. Install Backend Dependencies

Buka terminal baru, kemudian masuk ke direktori backend:

```bash
cd backend
```

Install dependensi Laravel:

```bash
composer install
```

Salin file konfigurasi environment:

```bash
cp .env.example .env
```

Untuk Windows Command Prompt, gunakan:

```cmd
copy .env.example .env
```

Generate application key:

```bash
php artisan key:generate
```

---

## 7. Environment Configuration

### 7.1. Frontend Environment

Konfigurasi frontend disimpan pada:

```text
frontend/.env.local
```

Contoh konfigurasi:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000/api/v1
```

Sesuaikan URL API dengan alamat backend yang digunakan.

### 7.2. Backend Environment

Konfigurasi backend disimpan pada:

```text
backend/.env
```

Contoh konfigurasi database:

```env
APP_NAME="Kuansing Web"
APP_ENV=local
APP_DEBUG=true
APP_URL=http://127.0.0.1:8000

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=kuansing_web
DB_USERNAME=root
DB_PASSWORD=
```

Sesuaikan konfigurasi database dengan lingkungan pengembangan masing-masing.

---

## 8. Running the Application

Frontend dan backend dijalankan secara terpisah.

### 8.1. Start Laravel Backend

Masuk ke direktori backend:

```bash
cd backend
```

Jalankan server Laravel:

```bash
php artisan serve
```

Secara default, backend dapat diakses melalui:

```text
http://127.0.0.1:8000
```

### 8.2. Start Next.js Frontend

Masuk ke direktori frontend:

```bash
cd frontend
```

Jalankan development server:

```bash
npm run dev
```

Secara default, frontend dapat diakses melalui:

```text
http://localhost:3000
```

Untuk mengakses frontend melalui jaringan lokal kantor:

```bash
npm run dev -- --hostname 0.0.0.0
```

Aplikasi kemudian dapat diakses menggunakan alamat IP komputer pengembang, misalnya:

```text
http://10.114.1.10:3000
```

Pastikan firewall Windows mengizinkan koneksi pada port yang digunakan.

---

## 9. API Documentation

Backend Laravel menyediakan REST API yang digunakan frontend untuk mengakses data dan menjalankan proses bisnis aplikasi.

API menggunakan prefix:

```text
/api/v1/
```

Contoh endpoint:

```text
GET     /api/v1/...
POST    /api/v1/...
PUT     /api/v1/...
PATCH   /api/v1/...
DELETE  /api/v1/...
```

Daftar endpoint dan dokumentasi request/response akan dikembangkan seiring implementasi fitur.

---

## 10. Development Guidelines

Untuk menjaga konsistensi pengembangan, proyek ini menerapkan beberapa pedoman.

### Frontend

- Gunakan TypeScript untuk pengembangan komponen.
- Terapkan pendekatan feature-based architecture.
- Pisahkan reusable components dari implementasi fitur.
- Pisahkan konfigurasi API dari komponen UI.
- Gunakan struktur komponen yang konsisten dan mudah dipelihara.

### Backend

- Ikuti konvensi struktur Laravel.
- Gunakan Form Request untuk validasi input.
- Gunakan Eloquent ORM untuk pengelolaan data.
- Gunakan API Resources untuk standardisasi response API.
- Terapkan middleware, Policies, dan mekanisme authorization sesuai kebutuhan.
- Gunakan migration untuk pengelolaan perubahan struktur database.

### Version Control

Gunakan Git untuk mengelola perubahan kode.

Contoh:

```bash
git add .
git commit -m "feat: add new application module"
git push origin main
```

---

## 11. Deployment

Deployment dirancang dengan mempertimbangkan keterbatasan lingkungan hosting cPanel.

Rencana arsitektur deployment:

```text
              PUBLIC INTERNET
                     |
                     v
              WEB HOSTING
                     |
          +----------+----------+
          |                     |
          v                     v
     NEXT.JS FRONTEND      LARAVEL BACKEND
      Static Export          PHP Application
          |                     |
          +----------+----------+
                     |
                     v
                  MYSQL
                 DATABASE
```

### Frontend Deployment

Frontend direncanakan menggunakan fitur static export Next.js.

Konfigurasi pada `next.config.ts`:

```typescript
const nextConfig = {
  output: "export",
};

export default nextConfig;
```

Build aplikasi:

```bash
npm run build
```

Hasil static export akan tersedia pada direktori:

```text
frontend/out/
```

Konten hasil build dapat ditempatkan pada document root frontend di hosting.

### Backend Deployment

Laravel dijalankan menggunakan PHP pada server hosting.

Beberapa hal yang perlu diperhatikan:

- Direktori public Laravel menjadi document root aplikasi.
- File `.env` tidak boleh dapat diakses secara publik.
- Pastikan permission direktori `storage/` dan `bootstrap/cache/` sesuai.
- Konfigurasi database produksi harus disesuaikan dengan hosting.
- Aktifkan konfigurasi keamanan untuk lingkungan production.

**Important:** Jangan menempatkan seluruh direktori proyek Laravel di dalam `public_html`. Hanya direktori `public/` yang boleh menjadi document root aplikasi Laravel.

---

## 12. Security Considerations

Keamanan aplikasi menjadi salah satu aspek penting dalam pengembangan Kuansing Web.

Beberapa prinsip yang diterapkan:

- Simpan konfigurasi sensitif pada environment variables.
- Jangan mengunggah file `.env` ke repository publik.
- Terapkan autentikasi dan otorisasi pada backend.
- Validasi setiap input yang diterima API.
- Batasi akses endpoint berdasarkan hak akses pengguna.
- Gunakan HTTPS pada lingkungan production.
- Terapkan proteksi terhadap akses tidak sah dan penyalahgunaan API.

---

## 13. Future Development

Pengembangan Kuansing Web dilakukan secara bertahap.

Beberapa rencana pengembangan meliputi:

- Pengembangan dashboard utama aplikasi.
- Implementasi autentikasi dan manajemen pengguna.
- Implementasi role-based access control.
- Pengembangan sistem manajemen aplikasi.
- Integrasi berbagai aplikasi internal BPS Kabupaten Kuantan Singingi.
- Pengembangan dashboard statistik dan visualisasi data.
- Implementasi dokumentasi API.
- Pengembangan sistem monitoring dan pengelolaan aplikasi.

---

## 14. Repository

**GitHub Repository:**

https://github.com/Guswana/kuansing-web

---

## 15. License

This project is developed for internal use and digital application development within BPS Kabupaten Kuantan Singingi.

Further licensing and distribution policies are subject to institutional requirements.