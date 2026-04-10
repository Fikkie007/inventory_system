import { Routes, Route } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import TokoList from './pages/TokoList'
import TokoDetail from './pages/TokoDetail'
import BarangList from './pages/BarangList'
import Transaksi from './pages/Transaksi'
import Stok from './pages/Stok'
import JenisList from './pages/JenisList'
import './App.css'

function App() {
  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#363636',
            color: '#fff',
          },
          success: {
            style: {
              background: '#22c55e',
            },
          },
          error: {
            style: {
              background: '#ef4444',
            },
          },
        }}
      />
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/toko" element={<TokoList />} />
          <Route path="/toko/:id" element={<TokoDetail />} />
          <Route path="/barang" element={<BarangList />} />
          <Route path="/transaksi" element={<Transaksi />} />
          <Route path="/stok" element={<Stok />} />
          <Route path="/jenis" element={<JenisList />} />
        </Routes>
      </Layout>
    </>
  )
}

export default App