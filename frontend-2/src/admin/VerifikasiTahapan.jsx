import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import apiClient from "../api/apiClient";
import "./../styles/verifikasiTahapan.css"; // Pastikan CSS terimport

// Fungsi helper untuk mendapatkan stage status class
const getStatusClass = (status) => {
  const lowerStatus = status.toLowerCase();
  if (lowerStatus.includes('selesai')) return "selesai";
  if (lowerStatus.includes('proses')) return "proses";
  return "menunggu";
};

// Tahapan yang bisa diubah statusnya (sesuai ENUM di backend)
const STATUS_OPTIONS = ["menunggu", "proses", "selesai"];

// Format date ke YYYY-MM-DD untuk input type="date"
const formatDateForInput = (dateString) => {
    if (!dateString) return '';
    try {
        return new Date(dateString).toISOString().split('T')[0];
    } catch {
        return '';
    }
}

export default function VerifikasiTahapan() {
  const navigate = useNavigate();
  const location = useLocation();
  const requestId = new URLSearchParams(location.search).get("requestId"); 

  const [requestData, setRequestData] = useState(null);
  const [stages, setStages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState("");
  
  // State untuk menyimpan input tanggal DTSEN diterima (berlaku untuk seluruh request/stage 'selesai')
  const [tanggalDiterima, setTanggalDiterima] = useState(''); 
  // State untuk menyimpan versi dataset per ID (dari sesi sebelumnya)
  const [datasetVersions, setDatasetVersions] = useState({});

  // Fungsi untuk mengambil data tahapan berdasarkan request ID
  const fetchStages = useCallback(async () => {
    if (!requestId) {
        setError("ID Permohonan tidak ditemukan di URL.");
        setLoading(false);
        return;
    }

    try {
        const res = await apiClient.get(`/request/requests/${requestId}`);
        
        const data = res.data.data;
        setRequestData(data);

        // 1. Inisialisasi Tanggal Diterima dari tahap Selesai (atau tahap terakhir)
        const finalStage = data.stages.find(s => s.tahap === 'selesai');
        if (finalStage && finalStage.tanggal_dtsen_diterima) {
            setTanggalDiterima(formatDateForInput(finalStage.tanggal_dtsen_diterima));
        } else {
            setTanggalDiterima('');
        }

        // 2. Inisialisasi Versi Dataset
        const initialVersions = {};
        data.requested_datasets.forEach(ds => {
            initialVersions[ds.id] = ds.dataset_version || ''; 
        });
        setDatasetVersions(initialVersions);

        // 3. Set Stages
        const sortedStages = data.stages.sort((a, b) => a.id - b.id);
        setStages(sortedStages);
        setError(null);
    } catch (err) {
        console.error("Error fetching stages:", err.response || err);
        const errMsg = err.response?.data?.message || "Gagal memuat data tahapan. Cek console untuk detail.";
        setError(errMsg);
    } finally {
        setLoading(false);
    }
  }, [requestId]);

  useEffect(() => {
    fetchStages();
  }, [fetchStages]);

  // Ubah status tahapan di state lokal
  const handleChangeStatus = (id, newStatus) => {
    setStages((prev) =>
      prev.map((stage) =>
        stage.id === id ? { 
            ...stage, 
            status: newStatus,
            tanggal_mulai: newStatus === 'proses' ? (stage.tanggal_mulai || new Date().toISOString().slice(0, 10)) : stage.tanggal_mulai,
            tanggal_selesai: newStatus === 'selesai' ? new Date().toISOString().slice(0, 10) : null
        } : stage
      )
    );
  };
  
  // Handler untuk Input Versi Dataset
  const handleVersionChange = (datasetId, value) => {
      setDatasetVersions(prev => ({
          ...prev,
          [datasetId]: value
      }));
  };
  
  // Handler untuk Input Tanggal DTSEN Diterima
  const handleTanggalDiterimaChange = (e) => {
      setTanggalDiterima(e.target.value);
  };


  // Menyimpan Versi Dataset
  const handleSaveDatasetVersions = async () => {
      setSaving(true);
      setError(null);
      setSuccessMsg("");

      const datasetsToUpdate = requestData.requested_datasets;
      let versionsUpdated = 0;

      try {
          const promises = datasetsToUpdate.map(async (ds) => {
              const newVersion = datasetVersions[ds.id];

              // Hanya update jika versi baru diisi dan berbeda dari yang lama
              if (newVersion && newVersion !== ds.dataset_version) {
                  versionsUpdated++;
                  // Panggil API PUT /requested-datasets/:id/version
                  return apiClient.put(`/request/datasets/${ds.id}/version`, { 
                      dataset_version: newVersion 
                  });
              }
              return Promise.resolve();
          });
          
          await Promise.all(promises);

          if (versionsUpdated > 0) {
            setSuccessMsg(`${versionsUpdated} Versi Dataset berhasil diperbarui!`);
            await fetchStages(); // Refetch data untuk update tampilan
          } else {
            setSuccessMsg("Tidak ada versi dataset yang diubah.");
          }

      } catch (err) {
          console.error("Error saving dataset versions:", err.response || err);
          setError(`Gagal menyimpan versi dataset. ${err.response?.data?.message || err.message}`);
      } finally {
          setSaving(false);
      }
  };


  // Simpan perubahan tahapan (kode lama yang dimodifikasi sedikit)
  const handleSaveStages = async () => {
    setSaving(true);
    setError(null);
    setSuccessMsg("");

    try {
      let stagesUpdated = 0;
      
      // 1. Simpan perubahan untuk setiap Stage yang diubah
      const updatePromises = stages.map(async (stage) => {
          const originalStage = requestData.stages.find(s => s.id === stage.id);
          
          if (!originalStage || originalStage.status !== stage.status) {
              stagesUpdated++;
              const payload = { 
                  status: stage.status,
                  tanggal_mulai: stage.tanggal_mulai || null,
                  tanggal_selesai: stage.tanggal_selesai || null,
                  keterangan: stage.keterangan || `Status diubah menjadi ${stage.status.toUpperCase()}`
              };
              
              // Cek apakah stage yang sedang diupdate adalah tahap 'selesai'
              if (stage.tahap === 'selesai' && stage.status === 'selesai' && tanggalDiterima) {
                  // ✅ TAMBAHKAN kolom baru jika tahap selesai DAN tanggal diinput
                  payload.tanggal_dtsen_diterima = tanggalDiterima;
              }
              
              return apiClient.put(`/request/stages/${stage.id}`, payload);
          }
          return Promise.resolve();
      });
      
      await Promise.all(updatePromises);
      
      // 2. Update status Request utama (kolom 'status' di tabel 'requests')
      const lastStage = stages.slice().reverse().find(s => s.status === 'selesai' || s.status === 'proses');
      if (lastStage) {
          await apiClient.put(`/request/requests/${requestId}`, { status: lastStage.tahap });
      }

      setSuccessMsg(`Status ${stagesUpdated} tahapan berhasil diperbarui! Mengambil data terbaru...`);
      await fetchStages(); 
      
      setTimeout(() => setSuccessMsg(""), 3000); 

    } catch (err) {
      console.error("Error saving stages:", err.response || err);
      setError(`Gagal memperbarui status tahapan. ${err.response?.data?.error || err.message || 'Cek koneksi server.'}`);
    } finally {
      setSaving(false);
    }
  };
  
  // Cek apakah Tahap 'selesai' sudah di-set
  const isRequestFinished = requestData?.status === 'selesai';


  if (loading)
    return (
      <div className="verifikasi-container" style={{ textAlign: "center", padding: "50px" }}>
        Memuat data tahapan...
      </div>
    );

  // Jika ID tidak ada atau fetch gagal
  if (error || !requestData)
    return (
        <div className="verifikasi-container">
            <p className="alert error">{error || "Data Permohonan tidak ditemukan."}</p>
            <p className="judul-section" style={{textAlign: 'center', color: 'red'}}>
                {requestId ? `Gagal memuat permohonan ID: ${requestId}.` : "Permintaan tidak valid: ID Permohonan tidak ditemukan."}
            </p>
            <div className="button-section" style={{justifyContent: 'center'}}>
                <button className="btn-kembali" onClick={() => navigate(`/admin/verifikasi-list`)}>
                  ← Kembali ke Daftar
                </button>
            </div>
        </div>
    );

  // Tampilkan data tahapan
  return (
    <div className="verifikasi-container">
      <h3 className="judul-section">Verifikasi Tahapan Dokumen: {requestData.nomor_permohonan}</h3>
      <p style={{marginBottom: '20px', fontSize: '0.9rem'}}>
          Kelola status tahapan untuk permohonan **{requestData.tema_data}** dari **{requestData.user?.instansi || '-'}**.
      </p>

      {error && <p className="alert error">{error}</p>}
      {successMsg && <p className="alert success">{successMsg}</p>}

      {/* ===================================================================
          1. TABEL UBAH STATUS TAHAPAN
      =================================================================== */}
      <h4 style={{ marginBottom: '10px', color: '#0a2647' }}>Pengaturan Status Tahapan</h4>
      <table className="verifikasi-table">
        <thead>
          <tr>
            <th>No</th>
            <th>Nama Tahapan</th>
            <th>Deskripsi</th>
            <th>Status Saat Ini</th>
            <th>Ubah Status</th>
          </tr>
        </thead>
        <tbody>
          {stages.map((item, index) => (
            <tr key={item.id}>
              <td>{index + 1}</td>
              <td>{item.tahap.replace(/_/g, " ").toUpperCase()}</td>
              <td>{item.keterangan || "-"}</td>
              <td>
                <span className={`status-badge ${getStatusClass(item.status)}`}>
                  {item.status.toUpperCase()}
                </span>
              </td>
              <td>
                <select
                  className="select-status"
                  value={item.status}
                  onChange={(e) => handleChangeStatus(item.id, e.target.value)}
                  disabled={saving}
                >
                    {STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>
                            {status.toUpperCase()}
                        </option>
                    ))}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Input Tanggal DTSEN Diterima (Tergantung Stage 'SELESAI') */}
      {isRequestFinished && (
        <div style={{ marginTop: '20px', padding: '15px', border: '1px solid #007bff', borderRadius: '6px', background: '#e6f7ff', display: 'flex', alignItems: 'center', gap: '20px' }}>
            <label style={{ fontWeight: 'bold', color: '#0a2647' }}>
                Tanggal DTSEN Diterima:
            </label>
            <input
                type="date"
                value={tanggalDiterima}
                onChange={handleTanggalDiterimaChange}
                style={{ padding: '8px', borderRadius: '6px', border: '1px solid #ccc' }}
                disabled={saving}
                required
            />
            {tanggalDiterima && (
                <span style={{ fontSize: '0.9rem', color: '#28a745' }}>
                    Tanggal akan disimpan saat Anda mengklik "Simpan Perubahan Tahapan"
                </span>
            )}
        </div>
      )}


      <div className="button-section" style={{justifyContent: 'flex-end', marginTop: '30px', marginBottom: '30px'}}>
        <button className="btn-simpan" disabled={saving} onClick={handleSaveStages}>
          {saving ? "Menyimpan Tahapan..." : "Simpan Perubahan Tahapan"}
        </button>
      </div>

      {/* ===================================================================
          2. FORM INPUT VERSI DATASET 
      =================================================================== */}
      {isRequestFinished && requestData.requested_datasets.length > 0 && (
          <div style={{ marginTop: '20px', padding: '20px', border: '1px solid #ddd', borderRadius: '8px', background: '#fff' }}>
              <h4 style={{ color: '#007b9e', marginBottom: '15px' }}>Input Versi Dataset (Pasca Selesai)</h4>
              <p style={{marginBottom: '15px'}}>Masukkan versi data yang diserahkan untuk setiap dataset yang diminta. (Contoh: V1.0, 2025Q3)</p>

              {requestData.requested_datasets.map((ds, index) => (
                  <div key={ds.id} style={{ marginBottom: '15px', display: 'flex', gap: '15px', alignItems: 'center' }}>
                      <label style={{ fontWeight: 'bold', width: '200px' }}>
                          {index + 1}. {ds.tema_data}:
                      </label>
                      <input
                          type="text"
                          placeholder="Masukkan Versi Dataset (Wajib)"
                          value={datasetVersions[ds.id]}
                          onChange={(e) => handleVersionChange(ds.id, e.target.value)}
                          style={{ flexGrow: 1, padding: '8px', borderRadius: '6px', border: '1px solid #ccc' }}
                          required
                      />
                      <span style={{ fontSize: '12px', color: ds.dataset_version ? '#28a745' : '#dc3545' }}>
                          {ds.dataset_version ? `Tersimpan: ${ds.dataset_version}` : 'Belum disimpan'}
                      </span>
                  </div>
              ))}
              
              <div className="button-section" style={{ justifyContent: 'flex-end', marginTop: '15px' }}>
                  <button className="btn-simpan" disabled={saving} onClick={handleSaveDatasetVersions}>
                      {saving ? "Menyimpan Versi..." : "Simpan Versi Dataset"}
                  </button>
              </div>
          </div>
      )}

      {/* 3. TOMBOL KEMBALI */}
      <div className="button-section" style={{ justifyContent: 'flex-start', marginTop: '30px' }}>
        <button className="btn-kembali" onClick={() => navigate(`/admin/verifikasi-list`)}>
          ← Kembali ke Daftar
        </button>
      </div>
    </div>
  );
}
