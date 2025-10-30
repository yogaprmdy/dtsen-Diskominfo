import { BrowserRouter as Router, Routes, Route, Outlet, Navigate } from "react-router-dom";

// --- Components & Layouts ---
import Navbar from "./components/Navbar";
import NavbarUsers from "./dashboard/Navbar";
import RequireAuth from "./config/RequireAuth.jsx"; 

// --- Pages (User/Public) ---
import Home from "./pages/Home";
import Daftar from "./pages/Daftar";
import Login from "./pages/Login";
import DashboardUser from "./dashboard/Dashboard.jsx";

// --- Pages (Admin) ---
import NavbarAdmin from "./admin/NavbarAdmin";
import Dashboard from "./admin/Dashboard";
import ManajemenUser from "./admin/ManajemenUser";
import LogActivity from "./admin/LogActivity";
import ValidasiVerifikasi from "./admin/Validasi"; 
import Settings from "./components/Settings.jsx";
import VerifikasiTahapan from "./admin/VerifikasiTahapan.jsx"; // Detail View
import SetTahapanDokumen from "./admin/SetTahapanDokumen.jsx"; // Cek Tahapan/Timeline List
import SetDetailTahapanDokumen from "./admin/SetDetailTahapanDokumen.jsx";
import SetPermohonanAksesData from "./admin/SetPermohonanAksesData.jsx";
import VerifikasiTahapanList from "./admin/VerifikasiTahapanList.jsx"; // ✅ IMPORT KOMPONEN BARU
// 🛑 PERBAIKAN KRITIS: Tambahkan impor yang hilang!
import TambahPermohonanAkses from "./admin/TambahPermohonanAkses"; 


// --- Pages (User) ---
import CekTahapanDokumen from "./dashboard/CekTahapanDokumen.jsx";
import PermohonanAksesData from "./dashboard/PermohonanAksesData";
import DetailTahapanDokumen from "./dashboard/DetailTahapanDokumen.jsx";


// Layout Pembungkus untuk Halaman User/Publik
function Layout() {
  return (
    <>
      <Navbar />
      
        <Outlet />
      
    </>
  );
}
function UserLayout() {
  return (
    <>
      <NavbarUsers />
      
      
   
    </>
  );
}

// Layout Pembungkus untuk Halaman Admin
function AdminLayout() {
    return <NavbarAdmin />;
}

export default function App() {
  return (
    <Router>
      <Routes>
        
        {/* ============================================== */}
        {/* 1. RUTE PUBLIK & USER (Menggunakan Layout) */}
        {/* ============================================== */}
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/daftar" element={<Daftar />} />
          <Route path="/login" element={<Login />} />
        </Route>

        {/* ============================================== */}
        {/* 2. RUTE Dashaborad USER (Menggunakan UserLayout) */}
        {/* ============================================== */}   
        <Route path="user" element={<UserLayout />}>
            <Route 
                path="cek-tahapan" 
                element={<RequireAuth allowedRoles={["user", "sekda"]}><CekTahapanDokumen /></RequireAuth>} 
            />
            <Route 
                path="detail-tahapan" 
                element={<RequireAuth allowedRoles={["user", "sekda"]}><DetailTahapanDokumen /></RequireAuth>} 
            />
            <Route 
                path="permohonan-akses" 
                element={<RequireAuth allowedRoles={["user", "sekda"]}><PermohonanAksesData /></RequireAuth>} 
            />
            <Route 
                path="dashboard" 
                element={<RequireAuth allowedRoles={["user", "sekda"]}><DashboardUser /></RequireAuth>} 
            />
            
        </Route>


        {/* ============================================== */}
        {/* 3. RUTE ADMIN DASHBOARD (PROTECTED - Role: Admin/Sekda) */}
        {/* ============================================== */}
        <Route path="/admin" element={<AdminLayout />}>
            {/* Index Admin: Redirect ke Dashboard */}
            <Route index element={<Navigate to="dashboard" replace />} />
            
            {/* Cek Tahapan Dokumen - List View untuk Timeline */}
            <Route 
                path="set-tahapan" 
                element={<RequireAuth allowedRoles={["admin"]}><SetTahapanDokumen /></RequireAuth>} 
            />
            <Route 
                path="detail-tahapan" 
                element={<RequireAuth allowedRoles={["admin"]}><SetDetailTahapanDokumen /></RequireAuth>} 
            />
            <Route 
                path="permohonan-akses" 
                element={<RequireAuth allowedRoles={["admin"]}><SetPermohonanAksesData /></RequireAuth>} 
            />
            <Route 
                path="dashboard" 
                element={<RequireAuth allowedRoles={["admin"]}><Dashboard /></RequireAuth>} 
            />
            <Route 
                path="manajemen-user" 
                element={<RequireAuth allowedRoles={["admin"]}><ManajemenUser /></RequireAuth>} 
            />
            <Route 
                path="log-activity" 
                element={<RequireAuth allowedRoles={["admin"]}><LogActivity /></RequireAuth>} 
            />
            <Route 
                path="tambah-permohonan" 
                element={<RequireAuth allowedRoles={["admin"]}><TambahPermohonanAkses /></RequireAuth>} 
            /> 
            <Route 
                path="validasi" 
                element={<RequireAuth allowedRoles={["admin"]}><ValidasiVerifikasi /></RequireAuth>} 
            />
            <Route 
                path="settings" 
                element={<RequireAuth allowedRoles={["admin"]}><Settings /></RequireAuth>} 
            />
            {/* Monitoring dan Kebijakan */}
            <Route 
                path="monitoring" 
                element={<RequireAuth allowedRoles={["admin", "sekda"]}><div>Monitoring Data (Coming Soon)</div></RequireAuth>} 
            />
            <Route 
                path="kebijakan-akses" 
                element={<RequireAuth allowedRoles={["admin", "sekda"]}><div>Kebijakan Akses (Coming Soon)</div></RequireAuth>} 
            />
            
            {/* ✅ LIST VIEW UNTUK AKSI VERIFIKASI (Verifikasi Tahapan List) */}
            <Route 
                path="verifikasi-list" 
                element={<RequireAuth allowedRoles={["admin", "sekda"]}><VerifikasiTahapanList /></RequireAuth>} 
            />
            
            {/* 🛑 DETAIL VIEW UNTUK AKSI VERIFIKASI (Verifikasi Tahapan Detail) */}
            <Route 
                path="verifikasi-tahapan" 
                element={<RequireAuth allowedRoles={["admin", "sekda"]}><VerifikasiTahapan /></RequireAuth>} 
            />
            

        </Route>
        
        {/* 4. Rute Catch-All (404 Not Found) */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}
