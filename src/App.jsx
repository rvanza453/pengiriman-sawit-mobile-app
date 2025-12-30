import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Camera, Save, Trash2, MapPin, Share2, 
  FileJson, FileSpreadsheet, Plus, Clock, 
  Truck, User, Calendar, Navigation, Map,
  FileText, Image as ImageIcon, X, RefreshCw,
  Database, FolderOpen, MoreVertical, ChevronDown
} from 'lucide-react';
// Library Tambahan (Sama seperti Panen)
import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Geolocation } from '@capacitor/geolocation';
import { Capacitor } from '@capacitor/core';

// --- 1. SYSTEM HELPERS (CAPACITOR) ---
const ensureFolderExists = async (subFolder) => {
    try {
        await Filesystem.mkdir({
            path: `Transport Sawit/${subFolder}`,
            directory: Directory.Documents,
            recursive: true
        });
    } catch (e) { }
};

const saveImageToDisk = async (base64Data, customName) => {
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

const compressImage = (base64Str, maxWidth = 800, quality = 0.6) => {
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

const shareFile = async (dataBase64, fileName) => {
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

// --- KOMPONEN UI ---
const Card = ({ children, className = "" }) => (
  <div className={`bg-white rounded-xl shadow-sm border border-gray-100 ${className}`}>
    {children}
  </div>
);

const Button = ({ children, onClick, variant = "primary", size = "md", className = "", disabled = false }) => {
  const variants = {
    primary: "bg-blue-600 text-white hover:bg-blue-700 active:scale-95",
    secondary: "bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 active:scale-95",
    danger: "bg-red-50 text-red-600 hover:bg-red-100 border border-red-100 active:scale-95",
    success: "bg-green-600 text-white hover:bg-green-700 active:scale-95",
  };
  return (
    <button 
      onClick={onClick} disabled={disabled}
      className={`${variants[variant]} px-4 py-2 text-sm ${className} rounded-lg font-medium transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50`}
    >
      {children}
    </button>
  );
};

// --- FUNGSI BANTUAN ---
const getFormattedDate = () => new Date().toISOString().split('T')[0];
const getFormattedTime = () => new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace('.', ':');
const generateId = () => Date.now().toString();

// --- KOMPONEN UTAMA ---
function App() {
  const APP_DATA_FILE = 'transport_saved_data.json';
    
  // State Header
  const [headerData, setHeaderData] = useState({
    namaKerani: '',
    nikKerani: '',
    tanggal: getFormattedDate(),
    afdeling: '',
    nopol: '', 
    nomorKendaraan: ''
  });

  const [items, setItems] = useState([]);
  const [loadingLoc, setLoadingLoc] = useState(null); 
  const [isHeaderExpanded, setIsHeaderExpanded] = useState(true);
    
  // State untuk Export/View
  const [showSummary, setShowSummary] = useState(false);
  const [exportModal, setExportModal] = useState(null);
  const [previewImg, setPreviewImg] = useState(null);

  // State untuk Filter per Blok
  const [selectedBlok, setSelectedBlok] = useState('');

  // State untuk Dropdown Menu (Baru)
  const [activeMenu, setActiveMenu] = useState(null); // 'data' | 'export' | null
  const fileInputRef = useRef(null);

  // --- MODIFIKASI: REF UNTUK ITEM TERBARU ---
  const topItemRef = useRef(null);

  // --- 1. LOAD & SAVE DATA (FILESYSTEM) ---
  useEffect(() => {
    const loadData = async () => {
        try {
            const result = await Filesystem.readFile({
                path: APP_DATA_FILE,
                directory: Directory.Data,
                encoding: Encoding.UTF8,
            });
            const parsed = JSON.parse(result.data);
            if (parsed.header && parsed.items) {
                // Bersihkan dan migrate data lama
                const cleanedItems = parsed.items.map(item => {
                    const cleanItem = { ...item };
                    delete cleanItem.kg; // Hapus field kg lama
                    
                    // Tambahkan kgTotal jika belum ada
                    if (!cleanItem.kgTotal) {
                        const jjg = parseInt(cleanItem.jumlahJanjang) || 0;
                        const bjr = parseFloat(cleanItem.bjr) || 0;
                        const kgBrd = parseFloat(cleanItem.kgBerondolan) || 0;
                        cleanItem.kgTotal = (jjg * bjr) + kgBrd;
                    }
                    
                    return cleanItem;
                });
                
                setHeaderData(parsed.header);
                setItems(cleanedItems);
            }
        } catch (e) {
            // Fallback localStorage jika filesystem kosong
            const savedHeader = localStorage.getItem('transport_header');
            const savedItems = localStorage.getItem('transport_items');
            if (savedHeader) setHeaderData(JSON.parse(savedHeader));
            if (savedItems) {
                const parsedItems = JSON.parse(savedItems);
                // Bersihkan dan migrate data lama dari localStorage
                const cleanedItems = parsedItems.map(item => {
                    const cleanItem = { ...item };
                    delete cleanItem.kg; // Hapus field kg lama
                    
                    // Tambahkan kgTotal jika belum ada
                    if (!cleanItem.kgTotal) {
                        const jjg = parseInt(cleanItem.jumlahJanjang) || 0;
                        const bjr = parseFloat(cleanItem.bjr) || 0;
                        const kgBrd = parseFloat(cleanItem.kgBerondolan) || 0;
                        cleanItem.kgTotal = (jjg * bjr) + kgBrd;
                    }
                    
                    return cleanItem;
                });
                setItems(cleanedItems);
            }
        }
    };
    loadData();
  }, []);

  useEffect(() => {
    const saveData = async () => {
        try {
            await Filesystem.writeFile({
                path: APP_DATA_FILE,
                data: JSON.stringify({ header: headerData, items: items }),
                directory: Directory.Data,
                encoding: Encoding.UTF8,
            });
            localStorage.setItem('transport_header', JSON.stringify(headerData));
            localStorage.setItem('transport_items', JSON.stringify(items));
        } catch (e) { console.error("Auto-save error", e); }
    };
    const timeout = setTimeout(saveData, 1000);
    return () => clearTimeout(timeout);
  }, [headerData, items]);

  // --- 2. LOGIKA ITEMS & RESET ---
  const addItem = () => {
    if (!headerData.afdeling) {
      alert("Mohon isi Afdeling terlebih dahulu.");
      setIsHeaderExpanded(true);
      return;
    }
    
    // --- MODIFIKASI: AUTO FILL HANYA BLOK DAN BJR. TPH & KG BRD TIDAK AUTO ---
    const lastItem = items.length > 0 ? items[0] : {};

    const newItem = {
      id: generateId(),
      blok: lastItem.blok || '', 
      noTPH: '',           // MODIFIKASI: TPH tidak auto fill
      bjr: lastItem.bjr || '', // Auto fill BJR
      kgBerondolan: '',    // MODIFIKASI: KG Brondolan tidak auto fill
      jumlahJanjang: '', 
      waktu: getFormattedTime(),
      koordinat: '',
      foto: null,
      catatan: '',
      get kgTotal() {
        const jjg = parseInt(this.jumlahJanjang) || 0;
        const bjr = parseFloat(this.bjr) || 0;
        const kgBrd = parseFloat(this.kgBerondolan) || 0;
        return (jjg * bjr) + kgBrd;
      }
    };
    setItems([newItem, ...items]);

    // --- MODIFIKASI: AUTO SCROLL KE NOMOR TERBARU ---
    setTimeout(() => {
      if (topItemRef.current) {
        topItemRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 100);
  };

  const updateItem = (id, field, value) => {
    setItems(items.map(item => {
      if (item.id === id) {
        const updatedItem = { ...item, [field]: value };
        
        // Auto update kgTotal saat field yang mempengaruhi berubah
        if (['jumlahJanjang', 'bjr', 'kgBerondolan'].includes(field)) {
          const jjg = parseInt(updatedItem.jumlahJanjang) || 0;
          const bjr = parseFloat(updatedItem.bjr) || 0;
          const kgBrd = parseFloat(updatedItem.kgBerondolan) || 0;
          updatedItem.kgTotal = (jjg * bjr) + kgBrd;
        }
        
        return updatedItem;
      }
      return item;
    }));
  };

  const removeItem = (id) => {
    if (window.confirm('Hapus data TPH ini?')) {
      setItems(items.filter(item => item.id !== id));
    }
  };

  // --- MODIFIKASI: RESET DATA + HAPUS GAMBAR FISIK ---
  const handleResetData = async () => {
    if (window.confirm("PERINGATAN: Apakah Anda yakin ingin mereset/menghapus semua data? Gambar yang tersimpan juga akan dihapus dari memori.")) {
        
        // 1. Hapus file gambar fisik dari Internal Storage
        try {
            // Filter item yang punya foto
            const itemsWithPhotos = items.filter(item => item.foto && item.foto.length > 0);
            
            if (itemsWithPhotos.length > 0) {
                await Promise.all(itemsWithPhotos.map(async (item) => {
                    try {
                        const fileName = item.foto.split('/').pop();
                        const decodedName = decodeURIComponent(fileName); 
                        await Filesystem.deleteFile({
                            path: `Transport Sawit/Foto/${decodedName}`,
                            directory: Directory.Documents
                        });
                    } catch (err) {
                        console.error("Gagal menghapus file fisik:", item.foto, err);
                    }
                }));
            }
        } catch (globalErr) {
            console.error("Error saat proses pembersihan gambar:", globalErr);
        }

        // 2. Reset State dan LocalStorage
        setItems([]);
        setHeaderData({
            namaKerani: '',
            nikKerani: '',
            tanggal: getFormattedDate(),
            afdeling: '',
            nopol: '', 
            nomorKendaraan: ''
        });
        
        localStorage.removeItem('transport_items');
        localStorage.removeItem('transport_header');
        setActiveMenu(null);
        
        alert("Data berhasil di-reset dan memori foto telah dibersihkan.");
    }
  };

  // --- 3. FITUR DEVICE (GPS & KAMERA) ---

  const getLocation = async (id) => {
    setLoadingLoc(id);
    try {
        const perm = await Geolocation.checkPermissions();
        if(perm.location !== 'granted') {
            const req = await Geolocation.requestPermissions();
            if(req.location !== 'granted') throw new Error("Izin lokasi ditolak");
        }

        const pos = await Geolocation.getCurrentPosition({
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 0
        });

        const coords = `Lat: ${pos.coords.latitude.toFixed(6)}, Long: ${pos.coords.longitude.toFixed(6)}`;
        const accuracy = pos.coords.accuracy ? ` (±${Math.round(pos.coords.accuracy)}m)` : '';
        
        updateItem(id, 'koordinat', coords + accuracy);
    } catch (err) {
        alert(`Gagal GPS: ${err.message}. Pastikan GPS aktif di HP.`);
    } finally {
        setLoadingLoc(null);
    }
  };

  const handlePhoto = async (id, e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = async (event) => {
            const compressed = await compressImage(event.target.result);
            
            const item = items.find(i => i.id === id);
            const name = `TRP_${headerData.tanggal}_${headerData.afdeling}_${item.blok}_${item.noTPH}_${Date.now()}.jpeg`;
            
            const savedUri = await saveImageToDisk(compressed, name);
            updateItem(id, 'foto', savedUri);
        };
        reader.readAsDataURL(file);
    }
  };

  // --- 4. EXPORT DATA ---

  const getFileName = (ext) => {
      const clean = (s) => (s || '').replace(/[^a-zA-Z0-9]/g, '_');
      const filterSuffix = selectedBlok && showSummary ? `_Blok-${clean(selectedBlok)}` : '';
      return `Transport_${headerData.tanggal}_Afd-${clean(headerData.afdeling)}_${clean(headerData.nopol)}${filterSuffix}.${ext}`;
  };

  // Export JSON Lengkap (Backup)
  const prepareExportJSON = async () => {
    alert("Memproses backup data dan gambar... Mohon tunggu.");
    
    // Gunakan data yang sama dengan preview (filtered jika sedang di preview)
    let exportItems = showSummary ? [...items].reverse() : items;
    if (selectedBlok && showSummary) {
      exportItems = exportItems.filter(item => 
        item.blok.toLowerCase().includes(selectedBlok.toLowerCase())
      );
    }
    
    const processedItems = await Promise.all(exportItems.map(async (item) => {
        const newItem = { ...item };
        
        // Hitung kgTotal
        const jjg = parseInt(item.jumlahJanjang) || 0;
        const bjr = parseFloat(item.bjr) || 0;
        const kgBrd = parseFloat(item.kgBerondolan) || 0;
        newItem.kgTotal = (jjg * bjr) + kgBrd;
        
        // Hapus field kg yang lama jika ada
        delete newItem.kg;
        
        if (newItem.foto && newItem.foto.startsWith('http')) {
             try {
                 const fileName = newItem.foto.split('/').pop();
                 const fileData = await Filesystem.readFile({
                     path: `Transport Sawit/Foto/${fileName}`,
                     directory: Directory.Documents
                 });
                 newItem.foto = `data:image/jpeg;base64,${fileData.data}`;
             } catch (e) { console.error("Skip image convert", e); }
        }
        return newItem;
    }));

    const data = { 
        tipeAplikasi: "TRANSPORT_MONITORING",
        header: headerData, 
        items: processedItems,
        filter: selectedBlok ? { blok: selectedBlok } : null
    };
    
    const jsonString = JSON.stringify(data, null, 2);
    const safeBase64 = btoa(encodeURIComponent(jsonString).replace(/%([0-9A-F]{2})/g, function(match, p1) { return String.fromCharCode('0x' + p1); }));
    
    setExportModal({
        type: 'JSON Backup',
        data: safeBase64,
        filename: getFileName('json')
    });
  };

  // Import JSON (Restore Data)
  const handleImportJSON = (e) => {
    const file = e.target.files[0];
    if(!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
        try {
            const d = JSON.parse(ev.target.result);
            if(d.header && d.items) {
                if(confirm("Timpa data saat ini dengan data import? Data lama akan hilang.")) {
                    await ensureFolderExists('Foto');
                    const restoredItems = await Promise.all(d.items.map(async (item) => {
                        // Bersihkan field kg lama dan tambahkan kgTotal
                        const cleanItem = { ...item };
                        delete cleanItem.kg; // Hapus field kg lama
                        
                        // Tambahkan kgTotal jika belum ada
                        if (!cleanItem.kgTotal) {
                            const jjg = parseInt(cleanItem.jumlahJanjang) || 0;
                            const bjr = parseFloat(cleanItem.bjr) || 0;
                            const kgBrd = parseFloat(cleanItem.kgBerondolan) || 0;
                            cleanItem.kgTotal = (jjg * bjr) + kgBrd;
                        }
                        
                        if(cleanItem.foto && cleanItem.foto.startsWith('data:image')) {
                            const fName = `restored_${Date.now()}_${Math.random()}.jpeg`;
                            const base64Data = cleanItem.foto.split(',')[1]; 
                            await Filesystem.writeFile({
                                path: `Transport Sawit/Foto/${fName}`,
                                data: base64Data,
                                directory: Directory.Documents
                            });
                            const uri = await Filesystem.getUri({ directory: Directory.Documents, path: `Transport Sawit/Foto/${fName}` });
                            cleanItem.foto = Capacitor.convertFileSrc(uri.uri);
                        }
                        return cleanItem;
                    }));
                    setHeaderData(d.header);
                    setItems(restoredItems);
                    alert("Data berhasil di-restore!");
                }
            } else { alert("Format JSON tidak valid."); }
        } catch (err) { alert("Gagal import: " + err.message); }
    };
    reader.readAsText(file);
    e.target.value = null; // Reset input agar bisa pilih file sama lagi
  };

  // Export Screenshot (PDF/PNG) --- DIPERBAIKI: MASALAH SCROLL ---
  const captureElement = async (format) => {
    const el = document.getElementById('summary-print-area');
    if (!el) return;

    // Sembunyikan tombol saat capture
    const btns = document.querySelectorAll('.no-print');
    btns.forEach(b => b.style.display = 'none');

    try {
      // Tunggu sebentar agar render ulang (jika ada) selesai
      await new Promise(resolve => setTimeout(resolve, 100));

      const canvas = await html2canvas(el, {
        scale: 2, 
        useCORS: true,
        backgroundColor: '#ffffff', 
        logging: false,
        // --- PERBAIKAN DI SINI ---
        // Gunakan onclone untuk memanipulasi DOM virtual sebelum dirender
        onclone: (clonedDoc) => {
            // 1. Cari elemen wrapper tabel yang memiliki scroll (class .overflow-x-auto)
            const tableWrapper = clonedDoc.querySelector('.overflow-x-auto');
            if (tableWrapper) {
                // Paksa overflow menjadi visible agar semua kolom terlihat
                tableWrapper.style.overflow = 'visible';
                // Paksa lebar menjadi fit-content atau auto agar melebar
                tableWrapper.style.width = 'fit-content';
                tableWrapper.style.display = 'block';
            }

            // 2. Pastikan container utama id summary-print-area melebar mengikuti konten
            const summaryEl = clonedDoc.getElementById('summary-print-area');
            if (summaryEl) {
                summaryEl.style.width = 'fit-content';
                summaryEl.style.minWidth = '100%'; // Mencegah penyusutan
                summaryEl.style.height = 'auto';
            }
        }
      });

      if (format === 'pdf') {
        const imgData = canvas.toDataURL('image/jpeg', 0.9);
        
        // --- LOGIKA PDF (FIT TO A4 WIDTH) ---
        const imgWidth = 210; // Lebar A4 dalam mm
        // Hitung tinggi gambar dalam mm berdasarkan rasio canvas (sekarang lebar penuh)
        const imgHeight = (canvas.height * imgWidth) / canvas.width;

        // Buat PDF dengan ukuran custom agar memanjang ke bawah dan lebar proporsional
        const pdf = new jsPDF('p', 'mm', [imgWidth, imgHeight]);
        
        pdf.addImage(imgData, 'JPEG', 0, 0, imgWidth, imgHeight);
        
        const pdfBase64 = pdf.output('datauristring').split(',')[1];
        setExportModal({ type: 'PDF Document', data: pdfBase64, filename: getFileName('pdf') });
      } else {
        // PNG
        const base64Data = canvas.toDataURL('image/png').split(',')[1];
        setExportModal({ type: 'PNG Image', data: base64Data, filename: getFileName('png') });
      }
    } catch (err) {
      alert("Gagal capture: " + err.message);
      console.error(err);
    } finally {
      // Munculkan kembali tombol
      btns.forEach(b => b.style.display = '');
    }
  };

  // Export Excel (HTML Table)
  const prepareExportExcel = () => {
    // Gunakan data yang sama dengan preview (filtered)
    let exportItems = showSummary ? [...items].reverse() : items;
    if (selectedBlok && showSummary) {
      exportItems = exportItems.filter(item => 
        item.blok.toLowerCase().includes(selectedBlok.toLowerCase())
      );
    }
    
    const exportTotalJanjang = exportItems.reduce((sum, item) => sum + (parseInt(item.jumlahJanjang) || 0), 0);
    const exportTotalKgBrd = exportItems.reduce((sum, item) => sum + (parseFloat(item.kgBerondolan) || 0), 0);

    // --- MODIFIKASI: HITUNG TOTAL MENGGUNAKAN kgTotal ---
    const exportTotalKg = exportItems.reduce((sum, item) => {
        return sum + (parseFloat(item.kgTotal) || 0);
    }, 0);
    
    let html = `<table border="1"><thead>
        <tr><th colspan="10">LAPORAN PENGIRIMAN TBS</th></tr>
        <tr><td colspan="10">Tgl: ${headerData.tanggal} | Afd: ${headerData.afdeling} | Nopol: ${headerData.nopol}${selectedBlok ? ` | Filter: Blok ${selectedBlok}` : ''}</td></tr>
        <tr>
            <th>No</th><th>Blok</th><th>TPH</th><th>Janjang</th>
            <th>BJR</th><th>Kg Brondolan</th><th>Kg Total</th>
            <th>Koordinat</th><th>Waktu</th><th>Foto</th>
        </tr>
    </thead><tbody>`;
    exportItems.forEach((item, index) => {
        // --- MODIFIKASI: GUNAKAN kgTotal YANG SUDAH DIHITUNG ---
        const totalRowKg = parseFloat(item.kgTotal) || 0;

        html += `<tr>
            <td>${index + 1}</td>
            <td>${item.blok}</td>
            <td>${item.noTPH}</td>
            <td>${item.jumlahJanjang}</td>
            <td>${item.bjr}</td>
            <td>${item.kgBerondolan || 0}</td>
            <td>${totalRowKg.toFixed(2)}</td>
            <td>${item.koordinat}</td>
            <td>${item.waktu}</td>
            <td>${item.foto ? 'Ada' : '-'}</td>
        </tr>`;
    });
    html += `<tr><td colspan="3"><b>TOTAL</b></td><td><b>${exportTotalJanjang}</b></td><td></td><td><b>${exportTotalKgBrd.toFixed(2)}</b></td><td><b>${exportTotalKg.toFixed(2)}</b></td><td colspan="3"></td></tr>`;
    html += `</tbody></table>`;
    const safeBase64 = btoa(encodeURIComponent(html).replace(/%([0-9A-F]{2})/g, function(match, p1) { return String.fromCharCode('0x' + p1); }));
    setExportModal({ type: 'Excel File', data: safeBase64, filename: getFileName('xls') });
  };

  const totalJanjang = items.reduce((sum, item) => sum + (parseInt(item.jumlahJanjang) || 0), 0);
  
  // --- MODIFIKASI: HITUNG TOTAL KG GLOBAL MENGGUNAKAN kgTotal ---
  const totalKg = items.reduce((sum, item) => {
      return sum + (parseFloat(item.kgTotal) || 0);
  }, 0);

    // --- TAMPILAN SUMMARY (KHUSUS VIEW) ---
  if (showSummary) {
    // Balik urutan item agar ditampilkan dari inputan pertama (No 1) ke terakhir (No Besar)
    let reportItems = [...items].reverse();
    
    // Filter berdasarkan blok yang dipilih
    if (selectedBlok) {
      reportItems = reportItems.filter(item => 
        item.blok.toLowerCase().includes(selectedBlok.toLowerCase())
      );
    }
    
    // Hitung total berdasarkan data yang difilter
    const filteredTotalJanjang = reportItems.reduce((sum, item) => sum + (parseInt(item.jumlahJanjang) || 0), 0);
    const filteredTotalKgBrd = reportItems.reduce((sum, item) => sum + (parseFloat(item.kgBerondolan) || 0), 0);
    
    // --- MODIFIKASI: HITUNG TOTAL KG FILTERED MENGGUNAKAN kgTotal ---
    const filteredTotalKg = reportItems.reduce((sum, item) => {
        return sum + (parseFloat(item.kgTotal) || 0);
    }, 0);
    
    // Dapatkan daftar blok unik untuk dropdown filter
    const uniqueBloks = [...new Set(items.map(item => item.blok).filter(Boolean))].sort();

    return (
    <div className="min-h-screen bg-gray-50 pb-20 font-sans text-sm" id="summary-print-area">
        {/* Modal Export & Preview */}
        {previewImg && <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4" onClick={()=>setPreviewImg(null)}><img src={previewImg} className="max-w-full max-h-full rounded"/></div>}
        
        {/* MODAL EXPORT DI SUMMARY VIEW */}
        {exportModal && (
            <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4 no-print">
                <div className="bg-white w-full max-w-sm rounded-xl p-5 shadow-2xl">
                    <h3 className="font-bold mb-2">Simpan {exportModal.type}</h3>
                    <p className="text-xs mb-4 break-all font-mono">{exportModal.filename}</p>
                    <div className="space-y-2">
                        <Button className="w-full justify-start" onClick={()=> {shareFile(exportModal.data, exportModal.filename); setExportModal(null);}}><Share2 size={16}/> Share (WA/Email)</Button>
                        <Button className="w-full justify-start" variant="success" onClick={async ()=> {
                            try {
                                const isJson = exportModal.filename.endsWith('.json');
                                const folderName = isJson ? 'Backup' : 'Export';
                                await ensureFolderExists(folderName);
                                await Filesystem.writeFile({ 
                                    path: `Transport Sawit/${folderName}/${exportModal.filename}`, 
                                    data: exportModal.data, 
                                    directory: Directory.Documents 
                                });
                                alert(`Berhasil disimpan!\nLokasi: Internal Storage/Documents/Transport Sawit/${folderName}/${exportModal.filename}`);
                                setExportModal(null);
                            } catch (e) {
                                alert("Gagal menyimpan: " + e.message);
                            }
                        }}><Save size={16}/> Simpan ke Dokumen</Button>
                        <Button className="w-full" variant="secondary" onClick={()=>setExportModal(null)}>Batal</Button>
                    </div>
                </div>
            </div>
        )}

        <div className="bg-white p-4 pt-12 shadow mb-4 sticky top-0 z-20 no-print flex justify-between items-center">
            <h2 className="font-bold text-gray-800">Preview Laporan</h2>
            <div className="flex gap-2 items-center">

                {/* --- DROPDOWN EXPORT (Di dalam Preview) --- */}
                <div className="relative">
                    <button 
                        onClick={() => setActiveMenu(activeMenu === 'export' ? null : 'export')}
                        className="bg-blue-600 hover:bg-blue-700 text-white text-xs px-3 py-1.5 rounded font-bold transition flex items-center gap-1 shadow-sm"
                    >
                        <Share2 size={14}/> Export <ChevronDown size={12}/>
                    </button>

                    {activeMenu === 'export' && (
                        <div className="absolute top-full right-0 mt-2 w-56 bg-white rounded-lg shadow-xl border border-gray-100 z-50 py-1 text-gray-700 animate-in fade-in zoom-in-95 duration-100 text-left">
                            {/* Opsi 1: Excel */}
                            <button 
                                onClick={() => { prepareExportExcel(); setActiveMenu(null); }}
                                className="w-full text-left px-4 py-3 text-sm hover:bg-gray-50 flex items-center gap-3 border-b border-gray-100"
                            >
                                <div className="p-2 bg-green-50 rounded-full">
                                    <FileSpreadsheet size={18} className="text-green-600"/> 
                                </div>
                                <div>
                                    <div className="font-semibold text-gray-800">Excel (XLS)</div>
                                    <div className="text-[10px] text-gray-400">Data tabular</div>
                                </div>
                            </button>

                            {/* Opsi 2: PDF */}
                            <button 
                                onClick={() => { captureElement('pdf'); setActiveMenu(null); }}
                                className="w-full text-left px-4 py-3 text-sm hover:bg-gray-50 flex items-center gap-3 border-b border-gray-100"
                            >
                                <div className="p-2 bg-red-50 rounded-full">
                                    <FileText size={18} className="text-red-600"/> 
                                </div>
                                <div>
                                    <div className="font-semibold text-gray-800">PDF Document</div>
                                    <div className="text-[10px] text-gray-400">Screenshot layar</div>
                                </div>
                            </button>

                            {/* Opsi 3: PNG */}
                            <button 
                                onClick={() => { captureElement('png'); setActiveMenu(null); }}
                                className="w-full text-left px-4 py-3 text-sm hover:bg-gray-50 flex items-center gap-3 border-b border-gray-100"
                            >
                                <div className="p-2 bg-indigo-50 rounded-full">
                                    <ImageIcon size={18} className="text-indigo-600"/> 
                                </div>
                                <div>
                                    <div className="font-semibold text-gray-800">Gambar (PNG)</div>
                                    <div className="text-[10px] text-gray-400">Screenshot layar</div>
                                </div>
                            </button>

                            {/* Opsi 4: JSON */}
                            <button 
                                onClick={() => { prepareExportJSON(); setActiveMenu(null); }}
                                className="w-full text-left px-4 py-3 text-sm hover:bg-gray-50 flex items-center gap-3"
                            >
                                <div className="p-2 bg-yellow-50 rounded-full">
                                    <FileJson size={18} className="text-yellow-600"/> 
                                </div>
                                <div>
                                    <div className="font-semibold text-gray-800">JSON Data</div>
                                    <div className="text-[10px] text-gray-400">Format Backup</div>
                                </div>
                            </button>

                        </div>
                    )}
                </div>
                <button onClick={() => {setShowSummary(false); setSelectedBlok('');}} className="text-blue-600 font-bold border px-3 py-1 rounded">Kembali</button>
            </div>
        </div>

        {/* --- AREA KARTU LAPORAN --- */}
        <div className="max-w-4xl mx-auto">
            <div className="bg-white m-4 rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                
                {/* Header Laporan */}
                <div className="p-5 border-b border-gray-100 text-center bg-gray-50/50">
                    <h1 className="text-xl font-extrabold text-gray-800 tracking-tight">BUKTI PENGIRIMAN TBS</h1>
                    <div className="text-sm text-gray-500 mt-1 font-medium">
                        {headerData.tanggal} &bull; <span className="text-gray-800 font-bold">{headerData.nopol}</span>
                    </div>
                    
                    <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 mt-3 text-xs text-gray-600">
                        <div className="flex items-center gap-1 bg-white px-2 py-1 rounded border border-gray-200 shadow-sm">
                            <span className="text-gray-400 font-semibold uppercase">Afdeling</span>
                            <span className="font-bold text-gray-800">{headerData.afdeling}</span>
                        </div>
                        <div className="flex items-center gap-1 bg-white px-2 py-1 rounded border border-gray-200 shadow-sm">
                            <span className="text-gray-400 font-semibold uppercase">Unit</span>
                            <span className="font-bold text-gray-800">{headerData.nomorKendaraan}</span>
                        </div>
                        <div className="flex items-center gap-1 bg-white px-2 py-1 rounded border border-gray-200 shadow-sm">
                            <span className="text-gray-400 font-semibold uppercase">Kerani</span>
                            <span className="font-bold text-gray-800">{headerData.namaKerani}</span>
                        </div>
                    </div>
                </div>

                {/* Section Filter & Summary Kecil */}
                <div className="p-4 bg-white border-b border-gray-100 flex flex-wrap justify-between items-center gap-3">
                     {/* Filter Dropdown */}
                    <div className="flex items-center gap-2">
                        <div className="relative">
                            <select 
                                value={selectedBlok} 
                                onChange={(e) => setSelectedBlok(e.target.value)}
                                className="pl-8 pr-4 py-1.5 text-xs rounded-lg border border-gray-300 bg-white text-gray-700 font-bold shadow-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none appearance-none hover:bg-gray-50 transition"
                            >
                                <option value="">Semua Blok</option>
                                {uniqueBloks.map(blok => (
                                    <option key={blok} value={blok}>{blok}</option>
                                ))}
                            </select>
                            <MapPin className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
                            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={12} />
                        </div>
                        
                        {selectedBlok && (
                             <button 
                                onClick={() => setSelectedBlok('')}
                                className="text-xs text-red-500 hover:text-red-700 font-medium underline px-2"
                            >
                                Reset
                            </button>
                        )}
                    </div>

                    {/* Summary Singkat */}
                    <div className="text-xs font-bold text-gray-500 flex gap-4">
                        <div>Janjang: <span className="text-blue-600 text-sm">{filteredTotalJanjang}</span></div>
                        <div>Kg Total: <span className="text-blue-600 text-sm">{filteredTotalKg.toFixed(2)}</span></div>
                    </div>
                </div>

                {/* --- TABEL DATA --- */}
                <div className="overflow-x-auto">
                    {reportItems.length === 0 ? (
                        <div className="text-center py-12 text-gray-400">
                            <Truck className="w-12 h-12 mx-auto mb-2 opacity-20" />
                            <p className="font-medium">
                                {selectedBlok 
                                    ? `Tidak ada data di Blok ${selectedBlok}` 
                                    : 'Belum ada data TPH'}
                            </p>
                        </div>
                    ) : (
                    <table className="w-full text-xs text-left border-collapse min-w-[600px]">
                        <thead>
                            <tr className="bg-gray-100 text-gray-600 uppercase tracking-wider text-[10px]">
                                <th className="p-3 border-b font-bold text-center w-10">No</th>
                                <th className="p-3 border-b font-bold text-center w-16">Blok</th>
                                <th className="p-3 border-b font-bold text-center w-16">TPH</th>
                                <th className="p-3 border-b font-bold text-center w-16 bg-blue-50 text-blue-800">Jjg</th>
                                <th className="p-3 border-b font-bold text-center w-16">BJR</th>
                                <th className="p-3 border-b font-bold text-center w-16">Kg Brd</th>
                                <th className="p-3 border-b font-bold text-center w-16">Kg Total</th>
                                <th className="p-3 border-b font-bold">Koordinat</th>
                                <th className="p-3 border-b font-bold text-center w-20">Waktu</th>
                                <th className="p-3 border-b font-bold text-center w-16">Foto</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {reportItems.map((item, i) => {
                                // --- MODIFIKASI: GUNAKAN kgTotal YANG SUDAH DIHITUNG ---
                                const rowTotalKg = parseFloat(item.kgTotal) || 0;
                                
                                return (
                                <tr key={i} className="hover:bg-gray-50 transition-colors">
                                    <td className="p-2 text-center text-gray-500">{i + 1}</td>
                                    <td className="p-2 text-center font-bold text-gray-700">{item.blok}</td>
                                    <td className="p-2 text-center text-gray-600">{item.noTPH}</td>
                                    <td className="p-2 text-center font-bold text-blue-700 bg-blue-50/30 text-sm">{item.jumlahJanjang}</td>
                                    <td className="p-2 text-center text-gray-600">{item.bjr}</td>
                                    <td className="p-2 text-center text-gray-600">{item.kgBerondolan || 0}</td>
                                    <td className="p-2 text-center text-gray-600">{rowTotalKg.toFixed(2)}</td>
                                    <td className="p-2 font-mono text-[10px] text-gray-500 break-all leading-tight max-w-[150px]">
                                        {item.koordinat || '-'}
                                    </td>
                                    <td className="p-2 text-center whitespace-nowrap text-gray-500">{item.waktu}</td>
                                    <td className="p-2 text-center">
                                        {item.foto ? (
                                            <div className="flex justify-center cursor-pointer hover:opacity-80" onClick={()=>setPreviewImg(item.foto)}>
                                                <img src={item.foto} className="h-8 w-8 object-cover rounded bg-gray-100 border border-gray-200" alt="img" />
                                            </div>
                                            ) : (
                                            <span className="text-gray-300">-</span>
                                            )}
                                    </td>
                                </tr>
                            )})}
                        </tbody>
                        <tfoot>
                            <tr className="bg-gray-800 text-white font-bold text-sm">
                                <td colSpan={3} className="p-3 text-right text-xs uppercase opacity-80">Total</td>
                                <td className="p-3 text-center bg-gray-700">{filteredTotalJanjang}</td>
                                <td className="p-3 bg-gray-800"></td>
                                <td className="p-3 text-center bg-gray-700">{filteredTotalKgBrd.toFixed(2)}</td>
                                <td className="p-3 text-center bg-gray-700">{filteredTotalKg.toFixed(2)}</td>
                                <td colSpan={3} className="p-3"></td>
                            </tr>
                        </tfoot>
                    </table>
                    )}
                </div>
            </div>
            
            <div className="text-center text-[10px] text-gray-400 pb-8 no-print">
                &copy; {new Date().getFullYear()} E-Transport System.
            </div>
        </div>
    </div>
  )};

  // --- TAMPILAN UTAMA (INPUT) ---
  return (
    <div className="min-h-screen bg-slate-50 pb-24 font-sans text-slate-800" onClick={() => setActiveMenu(null)}>
      
      {/* Modal Export (Render di main) */}
      {exportModal && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4 no-print" style={{zIndex: 9999}}>
            <div className="bg-white w-full max-w-sm rounded-xl p-5 shadow-2xl">
                <h3 className="font-bold mb-2">Simpan {exportModal.type}</h3>
                <p className="text-xs mb-4 break-all font-mono">{exportModal.filename}</p>
                <div className="space-y-2">
                    <Button className="w-full justify-start" onClick={()=> {shareFile(exportModal.data, exportModal.filename); setExportModal(null);}}><Share2 size={16}/> Share (WA/Email)</Button>
                    <Button className="w-full justify-start" variant="success" onClick={async ()=> {
                        try {
                            const isJson = exportModal.filename.endsWith('.json');
                            const folderName = isJson ? 'Backup' : 'Export';
                            await ensureFolderExists(folderName);
                            await Filesystem.writeFile({ 
                                path: `Transport Sawit/${folderName}/${exportModal.filename}`, 
                                data: exportModal.data, 
                                directory: Directory.Documents 
                            });
                            alert(`Berhasil disimpan!\nLokasi: Internal Storage/Documents/Transport Sawit/${folderName}/${exportModal.filename}`);
                            setExportModal(null);
                        } catch (e) {
                            alert("Gagal menyimpan: " + e.message);
                        }
                    }}><Save size={16}/> Simpan ke Dokumen</Button>
                    <Button className="w-full" variant="secondary" onClick={()=>setExportModal(null)}>Batal</Button>
                </div>
            </div>
        </div>
      )}

      {/* Top Bar dengan Dropdown */}
      <div className="bg-blue-700 text-white p-4 pt-12 sticky top-0 z-20 shadow-md flex justify-between items-center" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2">
            <Truck className="w-6 h-6" />
            <h1 className="text-lg font-bold">E-Transport</h1>
        </div>
        
        <div className="flex gap-2 relative">

            {/* --- DROPDOWN DATA (RESTORE/IMPORT) --- */}
            <div className="relative">
                <button 
                    onClick={() => setActiveMenu(activeMenu === 'data' ? null : 'data')}
                    className="bg-white/20 hover:bg-white/30 text-white text-xs px-3 py-1.5 rounded font-bold transition flex items-center gap-1"
                >
                    <Database size={14}/> Data <ChevronDown size={12}/>
                </button>

                {activeMenu === 'data' && (
                    <div className="absolute top-full right-0 mt-2 w-56 bg-white rounded-lg shadow-xl border border-gray-100 z-50 py-1 text-gray-700 animate-in fade-in zoom-in-95 duration-100">
                        {/* 1. Simpan ke fail (Backup) */}
                        <button 
                            onClick={() => { prepareExportJSON(); setActiveMenu(null); }}
                            className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center gap-3"
                        >
                            <Save size={16} className="text-blue-600"/> 
                            <span>Simpan ke fail (Backup)</span>
                        </button>

                        {/* 2. Buka fail (Restore) */}
                        <button 
                            onClick={() => { fileInputRef.current?.click(); setActiveMenu(null); }}
                            className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center gap-3"
                        >
                            <FolderOpen size={16} className="text-orange-600"/> 
                            <span>Buka fail (Restore)</span>
                        </button>

                        <div className="h-px bg-gray-100 my-1"></div>

                        {/* 4. Reset Data */}
                        <button 
                            onClick={handleResetData}
                            className="w-full text-left px-4 py-2 text-sm hover:bg-red-50 text-red-600 flex items-center gap-3"
                        >
                            <RefreshCw size={16}/> 
                            <span>Reset data</span>
                        </button>
                    </div>
                )}
                {/* Hidden Input File untuk Restore */}
                <input 
                    type="file" 
                    accept=".json" 
                    ref={fileInputRef}
                    className="hidden" 
                    onChange={handleImportJSON}
                />
            </div>

            {/* Tombol Lihat Data */}
            <button onClick={()=>setShowSummary(true)} className="bg-green-500 hover:bg-green-600 text-white text-xs px-3 py-1.5 rounded font-bold shadow-sm transition">
                LIHAT DATA
            </button>
        </div>
      </div>

      <div className="max-w-2xl mx-auto p-4 space-y-4">
        {/* Header Input */}
        <Card className="p-4 border-l-4 border-blue-600">
          <div className="flex justify-between items-center mb-3 cursor-pointer" onClick={() => setIsHeaderExpanded(!isHeaderExpanded)}>
            <h2 className="font-bold text-gray-700 flex items-center gap-2"><Map className="w-4 h-4 text-blue-600" /> Data Header</h2>
            <div className="text-xs text-gray-400">{isHeaderExpanded ? 'Tutup' : 'Edit'}</div>
          </div>

          {isHeaderExpanded && (
            <div className="grid grid-cols-2 gap-3 animate-in slide-in-from-top-2">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-500 uppercase">Tanggal</label>
                <input type="date" value={headerData.tanggal} onChange={e => setHeaderData({...headerData, tanggal: e.target.value})} className="w-full text-sm border-gray-300 rounded p-2 border" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-500 uppercase">Afdeling</label>
                <input 
                  type="text" 
                  placeholder="I / II" 
                  value={headerData.afdeling} 
                  onChange={e => setHeaderData({...headerData, afdeling: e.target.value})} 
                  onBlur={e => setHeaderData({...headerData, afdeling: e.target.value.toUpperCase()})}
                  className="w-full text-sm border-gray-300 rounded p-2 border uppercase" 
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-500 uppercase">Nopol</label>
                <input 
                  type="text" 
                  placeholder="KB 1234 XY" 
                  value={headerData.nopol} 
                  onChange={e => setHeaderData({...headerData, nopol: e.target.value})} 
                  onBlur={e => setHeaderData({...headerData, nopol: e.target.value.toUpperCase()})}
                  className="w-full text-sm font-bold border-gray-300 rounded p-2 border bg-blue-50 text-blue-900 uppercase" 
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-500 uppercase">No. Kendaraan</label>
                <input 
                  type="text" 
                  placeholder="DT-01" 
                  value={headerData.nomorKendaraan} 
                  onChange={e => setHeaderData({...headerData, nomorKendaraan: e.target.value})} 
                  onBlur={e => setHeaderData({...headerData, nomorKendaraan: e.target.value.toUpperCase()})}
                  className="w-full text-sm font-bold border-gray-300 rounded p-2 border bg-blue-50 text-blue-900 uppercase" 
                />
              </div>
              <div className="col-span-2 space-y-1">
                <label className="text-[10px] font-bold text-gray-500 uppercase">Nama Kerani</label>
                <input type="text" value={headerData.namaKerani} onChange={e => setHeaderData({...headerData, namaKerani: e.target.value})} className="w-full text-sm border-gray-300 rounded p-2 border" placeholder="Nama Anda" />
              </div>
            </div>
          )}
          {!isHeaderExpanded && (
             <div className="text-sm text-gray-600 flex justify-between">
                <span>{headerData.afdeling || '-'} / {headerData.nopol || '-'}</span>
                <span className="font-semibold">{headerData.namaKerani || 'Tanpa Nama'}</span>
             </div>
          )}
        </Card>

        {/* Statistik */}
        <div className="grid grid-cols-2 gap-3">
            <Card className="p-3 bg-blue-600 text-white border-none">
                <div className="text-xs opacity-80">Total Janjang</div>
                <div className="text-2xl font-bold">{totalJanjang}</div>
            </Card>
            <Card className="p-3">
                <div className="text-xs text-gray-500">Total KG</div>
                <div className="text-2xl font-bold text-gray-800">{totalKg.toFixed(2)}</div>
            </Card>
        </div>

        {/* List Items */}
        <div className="space-y-3">
            {items.length === 0 && (
                <div className="text-center py-10 text-gray-400 bg-white rounded-xl border border-dashed border-gray-300">
                    <Truck className="w-12 h-12 mx-auto mb-2 opacity-20" />
                    <p>Belum ada data</p>
                </div>
            )}

            {items.map((item, index) => (
                <div key={item.id} ref={index === 0 ? topItemRef : null}>
                    <Card className="p-0 overflow-hidden border border-gray-200">
                        <div className="bg-gray-50 p-3 flex justify-between items-center border-b border-gray-100">
                            <div className="flex items-center gap-2">
                                <span className="bg-blue-100 text-blue-700 text-xs font-bold px-2 py-1 rounded">#{items.length - index}</span>
                                <div className="flex flex-col">
                                    <label className="text-[9px] font-bold text-gray-400 uppercase">Blok</label>
                                    <input 
                                                    type="text" 
                                                    value={item.blok} 
                                                    onChange={(e) => updateItem(item.id, 'blok', e.target.value)} 
                                                    onBlur={(e) => updateItem(item.id, 'blok', e.target.value.toUpperCase())}
                                                    className="bg-transparent font-bold text-gray-800 w-14 outline-none border-b border-gray-200 focus:border-blue-500 uppercase" 
                                                    placeholder="A01" 
                                    />
                                </div>
                                <div className="flex flex-col ml-2">
                                    <label className="text-[9px] font-bold text-gray-400 uppercase">No TPH</label>
                                    <input type="text" value={item.noTPH} onChange={(e) => updateItem(item.id, 'noTPH', e.target.value)} className="bg-transparent font-bold text-gray-800 w-16 outline-none border-b border-gray-200 focus:border-blue-500" placeholder="001" />
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="text-xs text-gray-500 font-mono bg-white px-2 py-1 rounded border">{item.waktu}</div>
                                <button onClick={() => removeItem(item.id)} className="text-red-300 hover:text-red-500"><Trash2 size={16} /></button>
                            </div>
                        </div>

                        {/* --- MODIFIKASI: INPUT BJR DAN KG (KG BRONDOLAN) --- */}
                        <div className="px-4 pt-3 flex gap-3">
                             <div className="flex-1">
                                <label className="text-[9px] font-bold text-gray-500 uppercase">BJR</label>
                                <input 
                                    type="number" 
                                    inputMode="numeric"
                                    placeholder="0"
                                    value={item.bjr} 
                                    onChange={(e) => updateItem(item.id, 'bjr', e.target.value)} 
                                    className="w-full text-sm border-b border-gray-200 focus:border-blue-500 outline-none py-1" 
                                />
                             </div>
                             <div className="flex-1">
                                <label className="text-[9px] font-bold text-gray-500 uppercase">KG BRD</label>
                                <input 
                                    type="number" 
                                    inputMode="numeric"
                                    placeholder="0"
                                    value={item.kgBerondolan} 
                                    onChange={(e) => updateItem(item.id, 'kgBerondolan', e.target.value)} 
                                    className="w-full text-sm border-b border-gray-200 focus:border-blue-500 outline-none py-1" 
                                />
                             </div>
                        </div>

                        <div className="p-4 grid grid-cols-12 gap-4">
                            <div className="col-span-5 flex flex-col justify-center">
                                <label className="text-[10px] font-bold text-gray-500 uppercase mb-1">Janjang</label>
                                <input type="number" inputMode="numeric" value={item.jumlahJanjang} onChange={(e) => updateItem(item.id, 'jumlahJanjang', e.target.value)} className="w-full text-3xl font-bold text-blue-600 border-b-2 border-blue-100 focus:border-blue-500 outline-none py-1" placeholder="0" />
                            </div>
                            <div className="col-span-7 space-y-3 pl-2 border-l border-gray-100">
                                <div>
                                    <div className="flex justify-between items-end mb-1">
                                        <label className="text-[10px] font-bold text-gray-500 uppercase">GPS</label>
                                        <button onClick={() => getLocation(item.id)} disabled={loadingLoc === item.id} className="text-[8px] bg-blue-50 text-blue-600 px-2 py-0.5 rounded border border-blue-100 flex items-center gap-1">
                                            {loadingLoc === item.id ? '...' : <><Navigation size={10} /> Update</>}
                                        </button>
                                    </div>
                                    <div className="text-[10px] text-gray-600 bg-gray-50 p-2 rounded font-mono break-all leading-tight">
                                        {item.koordinat || "Belum ada koordinat"}
                                    </div>
                                </div>
                                <div>
                                    <label className="text-[10px] font-bold text-gray-500 uppercase mb-1 block">Foto</label>
                                    {item.foto ? (
                                        <div className="relative group">
                                            <img src={item.foto} alt="Bukti" className="w-full h-24 object-cover rounded-lg border border-gray-200" />
                                            <button onClick={() => updateItem(item.id, 'foto', null)} className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-full"><Trash2 size={12} /></button>
                                        </div>
                                    ) : (
                                        <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50">
                                            <Camera className="w-6 h-6 text-gray-400 mb-1" />
                                            <span className="text-[10px] text-gray-400">Ambil Foto</span>
                                            <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => handlePhoto(item.id, e)} />
                                        </label>
                                    )}
                                </div>
                            </div>
                        </div>
                    </Card>
                </div>
            ))}
        </div>
      </div>

      {/* FAB */}
      <div className="fixed bottom-6 right-6 z-30">
         <button onClick={addItem} className="bg-blue-600 hover:bg-blue-700 text-white rounded-full p-4 shadow-xl shadow-blue-500/30 active:scale-95 transition-transform">
            <Plus size={32} strokeWidth={2.5} />
         </button>
      </div>
    </div>
  );
}

export default App;