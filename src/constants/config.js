/**
 * Application Configuration Constants
 * Konstanta-konstanta konfigurasi aplikasi
 */

// File name untuk data storage
export const APP_DATA_FILE = 'transport_saved_data.json';

// Folder storage paths
export const STORAGE_PATHS = {
    FOTO: 'Transport Sawit/Foto',
    BACKUP: 'Transport Sawit/Backup',
    EXPORT: 'Transport Sawit/Export',
};

// Image compression settings
export const IMAGE_SETTINGS = {
    MAX_WIDTH: 800,
    QUALITY: 0.6,
};

// Initial header data state
export const INITIAL_HEADER_DATA = {
    namaKerani: '',
    nikKerani: '',
    tanggal: '',
    afdeling: '',
    nopol: '', 
    nomorKendaraan: ''
};

// App metadata
export const APP_METADATA = {
    NAME: 'E-Transport System',
    TYPE: 'TRANSPORT_MONITORING',
    VERSION: '1.0.0',
};

