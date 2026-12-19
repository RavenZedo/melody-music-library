import { Toaster } from 'react-hot-toast'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import AppLayout from './components/AppLayout'
import ProtectedRoute from './components/ProtectedRoute'
import { AuthProvider } from './context/AuthContext'
import { PlayerProvider } from './context/PlayerContext'
import ExplorePage from './pages/ExplorePage'
import HomePage from './pages/HomePage'
import LikedSongsPage from './pages/LikedSongsPage'
import LoginPage from './pages/LoginPage'
import NotFoundPage from './pages/NotFoundPage'
import PlaylistDetailsPage from './pages/PlaylistDetailsPage'
import PlaylistsPage from './pages/PlaylistsPage'
import RegisterPage from './pages/RegisterPage'
import SearchPage from './pages/SearchPage'

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route element={<AppLayout />}>
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/liked" element={<LikedSongsPage />} />
          <Route path="/playlists" element={<PlaylistsPage />} />
          <Route path="/playlists/:id" element={<PlaylistDetailsPage />} />
        </Route>

        <Route path="/explore" element={<ExplorePage />} />
        <Route path="/search" element={<SearchPage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <PlayerProvider>
          <AppRoutes />
          <Toaster
            position="bottom-right"
            containerStyle={{ bottom: 104 }}
            toastOptions={{
              duration: 3000,
              style: {
                background: '#181c23',
                color: '#f4f4f5',
                border: '1px solid #27272a',
                borderRadius: '12px',
                fontSize: '13px',
              },
              success: {
                iconTheme: {
                  primary: '#10b981',
                  secondary: '#09090b',
                },
              },
            }}
          />
        </PlayerProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
