import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom"; // ✅ BARIS PERBAIKAN KRITIS
import apiClient from "../api/apiClient"; // Import API Client

// Define formatTimestamp 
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

// --- Komponen Modal untuk Detail Permohonan ---
const PermohonanDetailModal = ({ data, onClose }) => {
    if (!data) return null;

    const datasetGroups = data.requested_datasets || [];
    const documents = data.documents || [];

    // Tentukan Nama Pemohon dan Instansi utama untuk ditampilkan
    const pemohonNama = data.user?.nama || "N/A";
    const pemohonInstansi = data.user?.instansi || data.nama_instansi || "N/A";
    const pemohonJabatan = data.user?.jabatan || "N/A";
    
    // ✅ FUNGSI MODIFIKASI NAMA: handleViewDocument (Untuk Buka Tab Baru)
    const handleViewDocument = async (docId, fileName, fileType) => { 
        try {
            const response = await apiClient.get(`/request/documents/${docId}/file`);
            const { file_data, file_type: apiFileType } = response.data.data;

            if (!file_data) {
                alert("Gagal melihat dokumen: Konten file kosong.");
                return;
            }

            const mimeType = apiFileType || fileType || 'application/octet-stream'; 
            
            // Konversi Base64 menjadi Blob
            const base64String = file_data.includes('base64,') ? file_data.split('base64,')[1] : file_data;
            
            const byteCharacters = atob(base64String);
            const byteNumbers = new Array(byteCharacters.length);
            for (let i = 0; i < byteCharacters.length; i++) {
                byteNumbers[i] = byteCharacters.charCodeAt(i);
            }
            const byteArray = new Uint8Array(byteNumbers);
            const blob = new Blob([byteArray], { type: mimeType });

            // Buat URL objek dan buka di tab baru
            const url = URL.createObjectURL(blob);
            window.open(url, '_blank');
            
        } catch (err) {
            console.error("Error viewing document:", err.response || err);
            alert(`Gagal melihat dokumen: ${err.response?.data?.message || 'Server error.'}`);
        }
    };
    
    // Style tombol untuk konsistensi
    const viewButtonStyle = { 
        backgroundColor: '#007bff', // Warna biru untuk tombol "Lihat"
        color: 'white',
        border: 'none',
        padding: '4px 8px',
        borderRadius: '4px',
        cursor: 'pointer',
        marginLeft: '10px',
        fontSize: '12px',
        fontWeight: 'bold'
    };


    return (
        <div className="modal-overlay" style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, 
            backgroundColor: 'rgba(0, 0, 0, 0.5)', display: 'flex', 
            justifyContent: 'center', alignItems: 'center', zIndex: 1000
        }} onClick={onClose}>
            <div className="modal" style={{
                background: 'white', padding: '30px', borderRadius: '10px', 
                width: '700px', maxWidth: '90%', maxHeight: '90vh', 
                overflowY: 'auto', boxShadow: '0 5px 15px rgba(0, 0, 0, 0.3)'
            }} onClick={e => e.stopPropagation()}>
                <h3 style={{ borderBottom: '2px solid #eee', paddingBottom: '10px', marginBottom: '15px', color: '#0a2647' }}>
                    Detail Permohonan: {data.nomor_permohonan}
                </h3>
                
                {/* Bagian 1: Info Utama */}
                <h4 style={{ color: '#007b9e', marginTop: '10px' }}>Informasi Utama</h4>
                <p><strong>Nomor Permohonan:</strong> {data.nomor_permohonan}</p>
                <p><strong>Status Terakhir:</strong> <span style={{ textTransform: 'uppercase', fontWeight: 'bold' }}>{data.status}</span></p>
                <p><strong>Tanggal Pengajuan:</strong> {formatTimestamp(data.tanggal_pengajuan || data.created_at)}</p>
                <p><strong>Tema Data Ringkas:</strong> {data.tema_data}</p>
                <p><strong>Total Hari Kerja:</strong> {data.total_hari_kerja || 0} hari</p>
                <p>
                    <strong>Versi Dataset Total:</strong> 
                    <span style={{ fontWeight: 'bold', color: data.requested_datasets?.some(ds => ds.dataset_version) ? '#28a745' : '#dc3545' }}>
                        {data.requested_datasets?.some(ds => ds.dataset_version) ? "Ditetapkan" : "Belum Ditetapkan"}
                    </span>
                </p>

                <h4 style={{ color: '#007b9e', marginTop: '20px' }}>Data Pemohon</h4>
                <p><strong>Nama Pemohon:</strong> {pemohonNama}</p>
                <p><strong>Instansi:</strong> {pemohonInstansi}</p>
                <p><strong>Unit Kerja:</strong> {data.unit_kerja || '-'}</p>
                <p><strong>Jabatan:</strong> {pemohonJabatan}</p>
                <p><strong>Email:</strong> {data.user?.email || '-'}</p>
                <p><strong>No. HP:</strong> {data.user?.no_hp || '-'}</p>

                {/* Bagian 2: Dataset yang Diminta */}
                <h4 style={{ color: '#007b9e', marginTop: '20px' }}>Dataset yang Diminta ({datasetGroups.length})</h4>
                {datasetGroups.length > 0 ? datasetGroups.map((dataset, i) => (
                    <div key={i} style={{ border: '1px solid #ddd', padding: '15px', borderRadius: '5px', marginBottom: '15px' }}>
                        <p><strong>Tema:</strong> {dataset.tema_data}</p>
                        <p><strong>Format File:</strong> {dataset.format_file}</p>
                        <p><strong>Versi Dataset:</strong> 
                            <span style={{ fontWeight: 'bold', color: dataset.dataset_version ? '#28a745' : '#dc3545' }}>
                                {dataset.dataset_version || "Belum Ditetapkan"}
                            </span>
                        </p>
                        <p style={{ marginTop: '5px' }}><strong>Variabel Dipilih ({dataset.selected_variables?.length || 0}):</strong></p>
                        <ul style={{ paddingLeft: '20px', fontSize: '14px', listStyleType: 'disc' }}>
                            {dataset.selected_variables?.map((v, j) => (
                                <li key={j}>{v.variable_name}</li>
                            ))}
                        </ul>
                    </div>
                )) : <p>Tidak ada dataset yang diminta.</p>}

                {/* Bagian 3: Dokumen */}
                <h4 style={{ color: '#007b9e', marginTop: '20px' }}>Dokumen Terunggah ({documents.length})</h4>
                <ul style={{ paddingLeft: '20px', fontSize: '14px', listStyleType: 'disc' }}>
                    {documents.length > 0 ? documents.map((doc, i) => (
                        <li key={doc.id} style={{ display: 'flex', alignItems: 'center', marginBottom: '5px' }}>
                            <span style={{ flexGrow: 1 }}>
                                **{doc.jenis_dokumen.replace(/_/g, ' ').toUpperCase()}**: {doc.nama_dokumen}
                                {doc.keterangan && ` (Ket: ${doc.keterangan})`}
                            </span>
                            
                            {/* ✅ TOMBOL LIHAT DOKUMEN (memanggil fungsi View) */}
                            <button
                                onClick={() => handleViewDocument(doc.id, doc.nama_dokumen, doc.file_type)}
                                style={viewButtonStyle}
                            >
                                👁️ Lihat File
                            </button>
                        </li>
                    )) : <li>Tidak ada dokumen terunggah.</li>}
                </ul>
                
                <div style={{ textAlign: 'right', marginTop: '20px' }}>
                    <button onClick={onClose} style={{ 
                        backgroundColor: '#0a2647', color: 'white', border: 'none', 
                        padding: '10px 20px', borderRadius: '6px', cursor: 'pointer' 
                    }}>
                        Tutup
                    </button>
                </div>
            </div>
        </div>
    );
};


// --- Komponen Utama Permohonan Akses Data (User/Dashboard) ---

export default function PermohonanAksesData() {
  const navigate = useNavigate(); // <-- Baris 176

  // Ubah inisialisasi state dari data dummy ke array kosong
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // State baru untuk modal
  const [selectedRequestDetail, setSelectedRequestDetail] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);


  const [filters, setFilters] = useState({
    nomor: "",
    instansi: "",
    permintaan: "",
    pemohon: "",
    jabatan: "",
    tanggal: "",
  });

  // Fungsi untuk mengambil data dari backend
  const fetchRequests = useCallback(async () => {
    try {
      setLoading(true);
      // Panggil endpoint admin untuk mendapatkan semua permohonan
      const response = await apiClient.get("/request/requests"); 
      
      // Memetakan data dari backend agar sesuai dengan struktur tabel frontend
        const formattedData = response.data.data.map(item => {
          
          // Logika untuk Tanggal Permohonan
          let tanggalPermohonan = 'N/A';
          const dateValue = item.created_at || item.tanggal_pengajuan; 
          
          if (dateValue) {
              const dateObject = new Date(dateValue);
              
              // Pastikan Date Object valid sebelum diformat
              if (!isNaN(dateObject.getTime())) { 
                  tanggalPermohonan = dateObject.toLocaleDateString('id-ID', {
                      day: '2-digit', 
                      month: 'short', 
                      year: 'numeric'
                  }).replace(/\./g, ''); 
              }
          }


          return {
              id: item.id,
              nomor: item.nomor_permohonan,
              instansi: item.user?.instansi || item.nama_instansi,
              permintaan: item.requested_datasets?.map(d => d.tema_data).join(', ') || item.tema_data || "-",
              pemohon: item.user?.nama || "N/A", 
              jabatan: item.user?.jabatan || "N/A", 
              
              tanggal: tanggalPermohonan, 
          };
      });

      setData(formattedData);
      setError(null);
    } catch (err) {
      console.error("Error fetching request data:", err.response || err);
      setError("Gagal memuat data permohonan. (Akses ditolak atau server error)");
      setData([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]); // Run only once on mount


  // Fungsi baru untuk menangani klik tombol Detail Info
  const handleDetailClick = async (requestId) => {
    try {
        // Panggil endpoint GET /request/requests/:id
        const response = await apiClient.get(`/request/requests/${requestId}`);
        
        setSelectedRequestDetail(response.data.data);
        setShowDetailModal(true);
        
    } catch (err) {
        console.error("Error fetching request detail:", err.response || err);
        alert(`Gagal memuat detail: ${err.response?.data?.message || 'Server Error'}`);
    }
  };


  const handleFilterChange = (e, key) => {
    setFilters({ ...filters, [key]: e.target.value });
  };

  const filteredData = data.filter((item) =>
    // Filter berdasarkan semua kolom
    Object.keys(filters).every((key) =>
      item[key]?.toLowerCase().includes(filters[key].toLowerCase())
    )
  );

  // --- Tampilan Loading / Error ---
  if (loading) {
    return (
      <div className="permohonan-container" style={{ textAlign: 'center', padding: '50px' }}>
        <h2>Memuat Data Permohonan...</h2>
      </div>
    );
  }

  if (error) {
    return (
      <div className="permohonan-container" style={{ textAlign: 'center', padding: '50px', color: 'red' }}>
        <h2>Error: {error}</h2>
        <p>Pastikan Anda login sebagai Admin dan *backend* berjalan.</p>
      </div>
    );
  }

  // --- Tampilan Utama ---
  return (
    <div className="permohonan-container">
      <div className="header-row">
        <h2>Permohonan Akses Data</h2>
        <button
          className="new-request-btn"
          onClick={() => navigate("/admin/tambah-permohonan")}
        >
          + Permohonan Akses Data Baru
        </button>
      </div>

      <div className="table-section">
        <h3>TABEL INFORMASI PERMOHONAN AKSES DATA</h3>
        <p>Berisi informasi riwayat permohonan akses data ({filteredData.length} data ditemukan)</p>

        <table className="data-table">
          <thead>
            <tr>
              <th>NOMOR PERMOHONAN</th>
              <th>NAMA INSTANSI</th>
              <th>PERMINTAAN DATA</th>
              <th>NAMA PEMOHON</th>
              <th>JABATAN</th>
              <th>TANGGAL PERMOHONAN</th>
              <th style={{ width: '100px' }}>AKSI</th> 
            </tr>
            <tr>
              {/* Filter columns */}
              {Object.keys(filters).map((key) => (
                <th key={key}>
                  <input
                    type="text"
                    placeholder={`-- filter ${key} --`}
                    value={filters[key]}
                    onChange={(e) => handleFilterChange(e, key)}
                  />
                </th>
              ))}
              <th></th> 
            </tr>
          </thead>
          <tbody>
            {filteredData.length > 0 ? (
                filteredData.map((row) => (
                    <tr key={row.id}>
                      <td>{row.nomor}</td>
                      <td>{row.instansi}</td>
                      <td>{row.permintaan}</td>
                      <td>{row.pemohon}</td>
                      <td>{row.jabatan}</td>
                      <td>{row.tanggal}</td>
                      <td>
                        <button 
                            className="btn-detail" 
                            onClick={() => handleDetailClick(row.id)}
                            style={{ backgroundColor: '#007b9e', color: 'white', border: 'none', padding: '6px 10px', borderRadius: '4px', cursor: 'pointer' }}
                        >
                            ℹ Detail
                        </button>
                      </td>
                    </tr>
                  ))
            ) : (
                <tr>
                    <td colSpan="7" style={{ textAlign: 'center' }}>Tidak ada data permohonan yang cocok dengan filter.</td>
                </tr>
            )}
          </tbody>
        </table>
      </div>
      
      {/* Panggil Modal Component */}
      {showDetailModal && (
        <PermohonanDetailModal 
            data={selectedRequestDetail} 
            onClose={() => setShowDetailModal(false)} 
        />
      )}
    </div>
  );
}
