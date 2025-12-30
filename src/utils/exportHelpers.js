/**
 * Export Helper Functions
 * Fungsi-fungsi untuk export data ke berbagai format
 */
import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Capacitor } from '@capacitor/core';

/**
 * Generate nama file untuk export
 * @param {string} ext - Extension file (json, xls, pdf, png)
 * @param {object} headerData - Data header
 * @param {string} selectedBlok - Blok yang difilter (optional)
 * @returns {string} Nama file
 */
export const getFileName = (ext, headerData, selectedBlok = '') => {
    const clean = (s) => (s || '').replace(/[^a-zA-Z0-9]/g, '_');
    const filterSuffix = selectedBlok ? `_Blok-${clean(selectedBlok)}` : '';
    return `Transport_${headerData.tanggal}_Afd-${clean(headerData.afdeling)}_${clean(headerData.nopol)}${filterSuffix}.${ext}`;
};

/**
 * Prepare data untuk export JSON
 * @param {object} headerData - Data header
 * @param {array} items - Array items
 * @param {string} selectedBlok - Blok yang difilter (optional)
 * @param {boolean} showSummary - Apakah sedang di summary view
 * @returns {Promise<object>} Object dengan data dan filename untuk export
 */
export const prepareExportJSON = async (headerData, items, selectedBlok = '', showSummary = false) => {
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
        
        // Convert foto URI ke base64 untuk backup
        if (newItem.foto && newItem.foto.startsWith('http')) {
            try {
                const fileName = newItem.foto.split('/').pop();
                const fileData = await Filesystem.readFile({
                    path: `Transport Sawit/Foto/${fileName}`,
                    directory: Directory.Documents
                });
                newItem.foto = `data:image/jpeg;base64,${fileData.data}`;
            } catch (e) { 
                console.error("Skip image convert", e); 
            }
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
    const safeBase64 = btoa(
        encodeURIComponent(jsonString).replace(/%([0-9A-F]{2})/g, 
            function(match, p1) { 
                return String.fromCharCode('0x' + p1); 
            }
        )
    );
    
    return {
        type: 'JSON Backup',
        data: safeBase64,
        filename: getFileName('json', headerData, selectedBlok)
    };
};

/**
 * Prepare data untuk export Excel (HTML Table)
 * @param {object} headerData - Data header
 * @param {array} items - Array items
 * @param {string} selectedBlok - Blok yang difilter (optional)
 * @param {boolean} showSummary - Apakah sedang di summary view
 * @returns {object} Object dengan data dan filename untuk export
 */
export const prepareExportExcel = (headerData, items, selectedBlok = '', showSummary = false) => {
    // Gunakan data yang sama dengan preview (filtered)
    let exportItems = showSummary ? [...items].reverse() : items;
    
    if (selectedBlok && showSummary) {
        exportItems = exportItems.filter(item => 
            item.blok.toLowerCase().includes(selectedBlok.toLowerCase())
        );
    }
    
    const exportTotalJanjang = exportItems.reduce((sum, item) => 
        sum + (parseInt(item.jumlahJanjang) || 0), 0
    );
    
    const exportTotalKgBrd = exportItems.reduce((sum, item) => 
        sum + (parseFloat(item.kgBerondolan) || 0), 0
    );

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
    
    const safeBase64 = btoa(
        encodeURIComponent(html).replace(/%([0-9A-F]{2})/g, 
            function(match, p1) { 
                return String.fromCharCode('0x' + p1); 
            }
        )
    );
    
    return {
        type: 'Excel File',
        data: safeBase64,
        filename: getFileName('xls', headerData, selectedBlok)
    };
};

/**
 * Capture element as PDF or PNG
 * @param {string} format - 'pdf' atau 'png'
 * @param {string} elementId - ID elemen yang akan di-capture
 * @param {object} headerData - Data header untuk filename
 * @param {string} selectedBlok - Blok yang difilter (optional)
 * @returns {Promise<object>} Object dengan data dan filename untuk export
 */
export const captureElement = async (format, elementId, headerData, selectedBlok = '') => {
    const el = document.getElementById(elementId);
    if (!el) throw new Error('Element tidak ditemukan');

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
            onclone: (clonedDoc) => {
                // Paksa overflow visible agar semua kolom terlihat
                const tableWrapper = clonedDoc.querySelector('.overflow-x-auto');
                if (tableWrapper) {
                    tableWrapper.style.overflow = 'visible';
                    tableWrapper.style.width = 'fit-content';
                    tableWrapper.style.display = 'block';
                }

                const summaryEl = clonedDoc.getElementById(elementId);
                if (summaryEl) {
                    summaryEl.style.width = 'fit-content';
                    summaryEl.style.minWidth = '100%';
                    summaryEl.style.height = 'auto';
                }
            }
        });

        if (format === 'pdf') {
            const imgData = canvas.toDataURL('image/jpeg', 0.9);
            
            const imgWidth = 210; // Lebar A4 dalam mm
            const imgHeight = (canvas.height * imgWidth) / canvas.width;

            const pdf = new jsPDF('p', 'mm', [imgWidth, imgHeight]);
            pdf.addImage(imgData, 'JPEG', 0, 0, imgWidth, imgHeight);
            
            const pdfBase64 = pdf.output('datauristring').split(',')[1];
            
            return {
                type: 'PDF Document',
                data: pdfBase64,
                filename: getFileName('pdf', headerData, selectedBlok)
            };
        } else {
            // PNG
            const base64Data = canvas.toDataURL('image/png').split(',')[1];
            
            return {
                type: 'PNG Image',
                data: base64Data,
                filename: getFileName('png', headerData, selectedBlok)
            };
        }
    } finally {
        // Munculkan kembali tombol
        btns.forEach(b => b.style.display = '');
    }
};

