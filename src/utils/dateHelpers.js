/**
 * Date Helper Functions
 * Fungsi-fungsi helper untuk formatting tanggal dan waktu
 */

/**
 * Get formatted date (YYYY-MM-DD)
 * @returns {string} Tanggal dalam format YYYY-MM-DD
 */
export const getFormattedDate = () => {
    return new Date().toISOString().split('T')[0];
};

/**
 * Get formatted time (HH:MM)
 * @returns {string} Waktu dalam format HH:MM
 */
export const getFormattedTime = () => {
    return new Date()
        .toLocaleTimeString('id-ID', { 
            hour: '2-digit', 
            minute: '2-digit' 
        })
        .replace('.', ':');
};

/**
 * Generate unique ID based on timestamp
 * @returns {string} Unique ID
 */
export const generateId = () => {
    return Date.now().toString();
};

