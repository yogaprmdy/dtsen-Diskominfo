import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from 'react-router-dom';
import apiClient from "../api/apiClient"; 
import { getCurrentUser } from "../utils/auth"; // Import user utility

// Fungsi helper untuk memformat timestamp (di luar komponen)
const formatTimestamp = (timestamp) => {
    if (!timestamp) return 'N/A';
    
    // Coba buat objek Date
    const dateObject = new Date(timestamp);
    
    // Periksa validitas Date object
    if (isNaN(dateObject.getTime())) {
        return 'N/A';
    }

    // Format tanggal
    return dateObject.toLocaleDateString('id-ID', {
        day: '2-digit', 
        month: 'short', 
        year: 'numeric'
    }).replace(/\./g, ''); 
};

// Menerima prop isUserContext (meskipun di sini konteksnya sudah jelas user)
export default function CekTahapanDokumen({ isUserContext = true }) { 
  const navigate = useNavigate();
  const user = getCurrentUser(); // Ambil user info
  
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [filterNomor, setFilterNomor] = useState("");
  const [filterPermintaan, setFilterPermintaan] = useState("");

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      
      // Safety check
      if (!user) {
          setError("Anda harus login untuk melihat data.");
          setLoading(false);
          return;
      }

      // Endpoint "/request/requests" (mengembalikan semua data)
      const response = await apiClient.get("/request/requests"); 
      
      // =========================== ✅ MODIFIKASI KRITIS ===========================
      // Hapus filter lokal untuk user. Sekarang user melihat semua permohonan.
      const allRequests = response.data.data;
      // ===========================================================================

      const formattedData = allRequests.map(item => { // Ganti userFilteredData menjadi allRequests
          
          const created_timestamp = item.created_at || item.tanggal_pengajuan;
          const updated_timestamp = item.updated_at || item.created_at || item.tanggal_pengajuan;
          
          const tanggalDibuat = formatTimestamp(created_timestamp);
          const terakhirUpdate = formatTimestamp(updated_timestamp);
          
          return {
              id: item.id,
              nomor: item.nomor_permohonan,
              permintaan: item.requested_datasets?.map(d => d.tema_data).join(', ') || item.tema_data || "N/A",
              tanggalDibuat: tanggalDibuat,
              terakhirUpdate: terakhirUpdate,
              role: user?.role 
          };
      });

      setData(formattedData);
      setError(null);
    } catch (err) {
      console.error("Error fetching documents:", err.response || err);
      setError("Gagal memuat data tahapan. Pastikan backend berjalan dan Anda login.");
      setData([]);
    } finally {
      setLoading(false);
    }
  }, []); // ✅ Dependensi tetap kosong untuk menghindari flickering

  useEffect(() => {
    fetchData();
  }, [fetchData]); 

  const filteredData = data.filter(
    (item) =>
      item.nomor.toLowerCase().includes(filterNomor.toLowerCase()) &&
      item.permintaan.toLowerCase().includes(filterPermintaan.toLowerCase())
  );

  // ✅ NAVIGASI: Arahkan ke rute detail user
  const handleDetailClick = (requestId) => {
    navigate(`/user/detail-tahapan?requestId=${requestId}`);
  };

  // --- Render Status ---
  if (loading) {
    return (
      <div className="cek-tahapan-container" style={{ textAlign: 'center', padding: '50px' }}>
        <h2>Memuat Data Tahapan Dokumen...</h2>
      </div>
    );
  }
  if (error) {
    return (
      <div className="cek-tahapan-container" style={{ textAlign: 'center', padding: '50px', color: 'red' }}>
        <h2>Error: {error}</h2>
      </div>
    );
  }
  
  const headerTitle = "Tabel Informasi Cek Tahapan Dokumen Anda";
  
  // --- Render Tabel ---
  return (
    <div className="cek-tahapan-container">
      <h2>Cek Tahapan Dokumen</h2>

      <div className="table-section">
        <div className="table-header">
          <div>
            <h3>{headerTitle}</h3>
            <p>Berisi informasi riwayat tahapan dokumen ({filteredData.length} data ditemukan)</p>
          </div>

          <div className="filter-bar">
            {/* Filter tanggal hanya mockup di frontend */}
            <input type="date" />
            <span>s/d</span>
            <input type="date" />
            <button className="btn-cari">Cari</button>
          </div>
        </div>

        <table className="tahapan-table">
          <thead>
            <tr>
              <th>
                NOMOR PERMOHONAN
                <input
                  type="text"
                  placeholder="-- filter nomor permohonan --"
                  value={filterNomor}
                  onChange={(e) => setFilterNomor(e.target.value)}
                />
              </th>
              <th>
                PERMINTAAN DATA
                <input
                  type="text"
                  placeholder="-- filter permintaan data --"
                  value={filterPermintaan}
                  onChange={(e) => setFilterPermintaan(e.target.value)}
                />
              </th>
              <th>TANGGAL DIBUAT</th>
              <th>TERAKHIR UPDATE</th>
              <th>AKSI</th>
            </tr>
          </thead>
          <tbody>
            {filteredData.length > 0 ? (
                filteredData.map((item) => (
                    <tr key={item.id}>
                      <td>{item.nomor}</td>
                      <td>{item.permintaan}</td>
                      <td>{item.tanggalDibuat}</td>
                      <td>{item.terakhirUpdate}</td>
                      <td>
                        <button 
                            className="btn-detail" 
                            onClick={() => handleDetailClick(item.id)}
                        >
                            ℹ Detail Info
                        </button>
                      </td>
                    </tr>
                ))
            ) : (
                <tr>
                    <td colSpan="5" style={{ textAlign: 'center' }}>Tidak ada data yang cocok dengan filter.</td>
                </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
