import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from 'react-router-dom';
import apiClient from "../api/apiClient"; 

// Fungsi helper untuk memformat timestamp
const formatTimestamp = (timestamp) => {
    if (!timestamp) return 'N/A';
    
    const dateObject = new Date(timestamp);
    
    if (isNaN(dateObject.getTime())) {
        return 'N/A';
    }

    return dateObject.toLocaleDateString('id-ID', {
        day: '2-digit', 
        month: 'short', 
        year: 'numeric'
    }).replace(/\./g, ''); 
};

// Fungsi helper untuk status badge
const getStatusClass = (status) => {
    const lowerStatus = status.toLowerCase();
    if (lowerStatus.includes('selesai')) return 'selesai';
    if (lowerStatus.includes('menyiapkan') || lowerStatus.includes('dikirim')) return 'menunggu';
    return 'proses';
};


export default function VerifikasiTahapanList() { 
  const navigate = useNavigate();
  
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [filterNomor, setFilterNomor] = useState("");
  const [filterPermintaan, setFilterPermintaan] = useState("");

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      // Mengambil semua requests (Admin diizinkan)
      const response = await apiClient.get("/request/requests"); 
      
      const formattedData = response.data.data.map(item => {
          
          const created_timestamp = item.created_at || item.tanggal_pengajuan;
          const updated_timestamp = item.updated_at || item.created_at || item.tanggal_pengajuan;
          
          const tanggalDibuat = formatTimestamp(created_timestamp);
          const terakhirUpdate = formatTimestamp(updated_timestamp);
          
          return {
              id: item.id,
              nomor: item.nomor_permohonan,
              // Gunakan status utama Request untuk indikasi Tahap Terkini
              status: item.status.replace(/_/g, " ").toUpperCase(), 
              permintaan: item.requested_datasets?.map(d => d.tema_data).join(', ') || item.tema_data || "N/A",
              tanggalDibuat: tanggalDibuat,
              terakhirUpdate: terakhirUpdate,
          };
      });

      setData(formattedData);
      setError(null);
    } catch (err) {
      console.error("Error fetching requests for verifikasi list:", err.response || err);
      setError("Gagal memuat daftar permohonan. Pastikan backend berjalan dan Anda login sebagai Admin.");
      setData([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]); 

  const filteredData = data.filter(
    (item) =>
      item.nomor.toLowerCase().includes(filterNomor.toLowerCase()) &&
      item.permintaan.toLowerCase().includes(filterPermintaan.toLowerCase())
  );

  // ✅ FUNGSI AKSI: Menggunakan useCallback untuk stabilitas (dan logging untuk debug)
  const handleAksiClick = useCallback((requestId) => {
    const targetPath = `/admin/verifikasi-tahapan?requestId=${requestId}`;
    console.log("Navigating to:", targetPath); // Tambahkan log untuk konfirmasi
    navigate(targetPath);
  }, [navigate]);

  // --- Render Status ---
  if (loading) {
    return (
      <div className="cek-tahapan-container" style={{ textAlign: 'center', padding: '50px' }}>
        <h2>Memuat Daftar Permohonan...</h2>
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
  
  // --- Render Tabel ---
  return (
    <div className="cek-tahapan-container">
      <h2>Daftar Permohonan untuk Aksi Verifikasi Tahapan</h2> 

      <div className="table-section">
        <div className="table-header">
          <div>
            <h3>Tabel Informasi Permohonan ({filteredData.length} data ditemukan)</h3>
            <p>Klik 'Aksi' untuk mengubah status tahapan spesifik.</p>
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
              <th>TAHAP TERKINI</th> 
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
                      <td>
                        <span className={`status-badge ${getStatusClass(item.status)}`}>
                            {item.status}
                        </span>
                      </td> 
                      <td>{item.tanggalDibuat}</td>
                      <td>{item.terakhirUpdate}</td>
                      <td>
                        <button 
                            className="btn-detail" 
                            // Pastikan memanggil fungsi useCallback
                            onClick={() => handleAksiClick(item.id)} 
                            style={{backgroundColor: '#ff8c00'}} 
                        >
                            ⚙ Aksi
                        </button>
                      </td>
                    </tr>
                ))
            ) : (
                <tr>
                    <td colSpan="6" style={{ textAlign: 'center' }}>Tidak ada data permohonan yang cocok dengan filter.</td>
                </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
