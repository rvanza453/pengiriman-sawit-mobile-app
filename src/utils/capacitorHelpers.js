/**
 * Capacitor Helper Functions
 * Fungsi-fungsi helper untuk interaksi dengan Capacitor API
 */
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Capacitor } from '@capacitor/core';

/**
 * Membuat folder di Internal Storage jika belum ada
 * @param {string} subFolder - Nama subfolder yang akan dibuat
 */
export const ensureFolderExists = async (subFolder) => {
    try {
        await Filesystem.mkdir({
            path: `Transport Sawit/${subFolder}`,
            directory: Directory.Documents,
            recursive: true
        });
    } catch (e) {
        // Folder sudah ada atau error lain (diabaikan)
    }
};

/**
 * Menyimpan gambar (base64) ke Internal Storage
 * @param {string} base64Data - Data gambar dalam format base64
 * @param {string} customName - Nama file custom (optional)
 * @returns {Promise<string>} URI gambar yang tersimpan
 */
export const saveImageToDisk = async (base64Data, customName) => {
    const fileName = customName || `img_${Date.now()}.jpeg`;
    try {
        await ensureFolderExists('Foto');
        const finalPath = `Transport Sawit/Foto/${fileName}`;
        
        await Filesystem.writeFile({
            path: finalPath,
            data: base64Data,
            directory: Directory.Documents
        });
        
        const result = await Filesystem.getUri({
            directory: Directory.Documents,
            path: finalPath
        });
        
        return Capacitor.convertFileSrc(result.uri);
    } catch (e) {
        console.error("Gagal save gambar", e);
        return base64Data; // Fallback return base64 jika gagal
    }
};

/**
 * Compress image menggunakan canvas
 * @param {string} base64Str - String base64 gambar
 * @param {number} maxWidth - Lebar maksimal (default: 800)
 * @param {number} quality - Kualitas kompresi 0-1 (default: 0.6)
 * @returns {Promise<string>} Base64 gambar yang sudah dikompres
 */
export const compressImage = (base64Str, maxWidth = 800, quality = 0.6) => {
    return new Promise((resolve) => {
        const img = new Image();
        img.src = base64Str;
        
        img.onload = () => {
            const canvas = document.createElement('canvas');
            let width = img.width;
            let height = img.height;
            
            if (width > maxWidth) {
                height *= maxWidth / width;
                width = maxWidth;
            }
            
            canvas.width = width;
            canvas.height = height;
            
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);
            
            resolve(canvas.toDataURL('image/jpeg', quality));
        };
        
        img.onerror = () => resolve(base64Str);
    });
};

/**
 * Share file menggunakan native share dialog
 * @param {string} dataBase64 - Data file dalam base64
 * @param {string} fileName - Nama file
 */
export const shareFile = async (dataBase64, fileName) => {
    try {
        await Filesystem.writeFile({
            path: fileName,
            data: dataBase64,
            directory: Directory.Cache,
        });
        
        const uriResult = await Filesystem.getUri({
            directory: Directory.Cache,
            path: fileName,
        });
        
        await Share.share({
            title: 'Export Transport',
            text: 'Laporan Pengiriman TBS',
            url: uriResult.uri,
            dialogTitle: 'Bagikan Laporan',
        });
    } catch (error) {
        alert("Gagal membagikan: " + error.message);
    }
};

/**
 * Load data dari Filesystem
 * @param {string} fileName - Nama file
 * @returns {Promise<object>} Data yang di-parse dari JSON
 */
export const loadDataFromFile = async (fileName) => {
    try {
        const result = await Filesystem.readFile({
            path: fileName,
            directory: Directory.Data,
            encoding: Encoding.UTF8,
        });
        return JSON.parse(result.data);
    } catch (e) {
        throw new Error('File tidak ditemukan atau error membaca file');
    }
};

/**
 * Save data ke Filesystem
 * @param {string} fileName - Nama file
 * @param {object} data - Data yang akan disimpan (akan di-stringify)
 */
export const saveDataToFile = async (fileName, data) => {
    try {
        await Filesystem.writeFile({
            path: fileName,
            data: JSON.stringify(data),
            directory: Directory.Data,
            encoding: Encoding.UTF8,
        });
    } catch (e) {
        console.error("Error saving data", e);
        throw e;
    }
};

