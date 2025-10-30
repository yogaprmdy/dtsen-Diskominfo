import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from 'react-router-dom';
import apiClient from "../api/apiClient";

export default function TahapanDokumen() {
  const navigate = useNavigate();
  const location = useLocation();
  const requestId = new URLSearchParams(location.search).get('requestId'); // Ambil ID dari URL

  const [requestData, setRequestData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fungsi untuk mengambil detail request berdasarkan ID
  useEffect(() => {
    const fetchDetail = async () => {
      if (!requestId) {
        setError("ID Permohonan tidak ditemukan di URL.");
        setLoading(false);
        return;
      }
      
      try {
        setLoading(true);
        // Panggil endpoint GET /request/requests/:id
        const response = await apiClient.get(`/request/requests/${requestId}`); 
        setRequestData(response.data.data);
        setError(null);
      } catch (err) {
        console.error("Error fetching request detail:", err.response || err);
        setError("Gagal memuat detail permohonan. (Pastikan ID valid)");
        setRequestData(null);
      } finally {
        setLoading(false);
      }
    };

    fetchDetail();
  }, [requestId]);

  // Handle Loading/Error State
  if (loading) return <div className="tahapan-container" style={{ textAlign: 'center', padding: '50px' }}>Memuat Detail Tahapan...</div>;
  if (error) return <div className="tahapan-container" style={{ textAlign: 'center', padding: '50px', color: 'red' }}>Error: {error}</div>;
  if (!requestData) return <div className="tahapan-container" style={{ textAlign: 'center', padding: '50px' }}>Data Permohonan tidak ditemukan.</div>;

  // Data yang akan ditampilkan
  // stages sudah pasti diurutkan berdasarkan ID di controller
  const stages = requestData.stages.sort((a, b) => a.id - b.id); 
  const totalHariKerja = requestData.total_hari_kerja || 0;
  const pemohon = requestData.user || {};

  // Fungsi untuk mendapatkan status dot/line class
  const getStageStatusClass = (status) => {
    if (status === "selesai") return "success";
    if (status === "proses") return "active"; 
    if (status === "menunggu") return "pending";
    return "pending";
  };
  
  // Fungsi untuk memformat tanggal
  const formatTanggal = (dateString) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    return isNaN(date.getTime()) ? "-" : date.toLocaleDateString('id-ID');
  };

  return (
    <div className="tahapan-container">
      <h3 className="judul-section">Tahapan Proses Dokumen</h3>

      <div className="info-section">
        <p><b>Nomor Permohonan Dokumen:</b> {requestData.nomor_permohonan}</p>
        <p><b>Tema Permintaan Data:</b> {requestData.tema_data}</p>
        <p><b>Nama Pemohon:</b> {pemohon.nama || requestData.nama_instansi}</p>
        <p><b>Instansi:</b> {pemohon.instansi || "-"}</p>
        <p><b>Total Hari Kerja:</b> {totalHariKerja} hari</p>
      </div>

      <div className="timeline-wrapper"> {/* Hapus inline styling yang kompleks */}
        {(() => {
          // Cari index terakhir tahap dengan status selesai
          const lastDoneIndex = stages.reduce(
            (lastIndex, stage, i) => (stage.status === "selesai" ? i : lastIndex),
            -1
          );

          // Cek tahap yang sedang diproses
          const processingIndex = stages.findIndex(stage => stage.status === "proses");


          return stages.map((item, index) => {
            
            // Garis antara tahap N dan tahap N+1 harus hijau jika tahap N sudah selesai.
            // Atau, jika tahap N adalah proses dan tahap N+1 adalah tahap selanjutnya (yang belum mulai).
            
            // Garis harus hijau jika index saat ini lebih kecil dari index tahap terakhir yang sudah selesai
            const isLineCompleted = index <= lastDoneIndex; 
            
            // Garis harus hijau jika tahap saat ini adalah 'proses'
            const isLineProcessing = item.status === "proses"; 
            
            // Tentukan class untuk garis
            let lineClass = "pending";
            if (isLineCompleted) {
                lineClass = "success"; // Hijau jika tahap sudah selesai
            } else if (isLineProcessing) {
                lineClass = "success"; // Hijau jika tahap sedang diproses
            }
            
            // Jika tahap saat ini sudah selesai atau sedang diproses, dan ada tahap berikutnya, 
            // maka garis yang keluar dari dot ini harus hijau.
            const nextStageStatus = stages[index + 1]?.status;
            if (nextStageStatus === 'selesai' || nextStageStatus === 'proses') {
                // Jika tahap berikutnya sudah selesai/proses, garis yang menuju ke sana harus hijau
                // Hal ini diatasi dengan melihat status item saat ini: jika item saat ini selesai, garis ke depan hijau
                // Jika item saat ini proses, garis ke depan tetap hijau (sebagai indikasi alur)
                if (item.status === 'selesai' || item.status === 'proses') {
                    lineClass = 'success';
                }
            }


            return (
              <div key={item.id} className="timeline-item"> {/* Hapus inline styling yang kompleks */}
                {/* Dot dan garis */}
                <div className="timeline-status">
                  <div className={`dot ${getStageStatusClass(item.status)}`}></div>

                  {/* Tampilkan garis (kecuali pada item terakhir) */}
                  {index < stages.length - 1 && (
                    <div className={`line ${lineClass}`}></div>
                  )}
                </div>

                <div className="timeline-nama">
                  {item.tahap.replace(/_/g, " ").toUpperCase()}
                </div>
                <div className="timeline-deskripsi">
                  {item.keterangan || (item.status === 'menunggu' ? 'Menunggu Proses' : `Tahap ${item.status}`)}
                </div>
                <div className="timeline-tanggal">
                  {formatTanggal(item.tanggal_selesai || item.tanggal_mulai)}
                </div>
                <div className="timeline-hari">
                  {item.hari_kerja || 0} hari kerja
                </div>
              </div>
            );
          });
        })()}
      </div>


      <div className="button-section">
        <button 
            className="btn-kembali"
            // ✅ Navigasi eksplisit ke halaman user cek tahapan
            onClick={() => navigate('/user/cek-tahapan')} 
        >
            ← Kembali
        </button>
      </div>
    </div>
  );
}
