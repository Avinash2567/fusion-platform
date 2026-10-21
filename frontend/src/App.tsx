import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '@/auth/AuthContext'
import { GuestOnly, RequireAuth } from '@/auth/RouteGuards'
import { AppShell, PublicLayout, ScrollToTop } from '@/components/layout/Layouts'
import { DesignSystemPage } from '@/pages/DesignSystemPage'
import { FindWorkersPage } from '@/pages/FindWorkersPage'
import { HomePage } from '@/pages/HomePage'
import { LoginPage } from '@/pages/LoginPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { PlaceholderPage } from '@/pages/PlaceholderPage'
import { RegisterPage } from '@/pages/RegisterPage'
import { WorkerProfilePage } from '@/pages/WorkerProfilePage'
import { BookingCreationPage } from '@/pages/BookingCreationPage'
import { MyBookingsPage } from '@/pages/MyBookingsPage'
import { BookingDetailsPage } from '@/pages/BookingDetailsPage'
import { FindHelpPage } from '@/pages/FindHelpPage'
import { DisputeDetailsPage } from '@/pages/DisputeDetailsPage'
import { WorkerDashboardPage } from '@/pages/WorkerDashboardPage'
import { WorkerEquityPage } from '@/pages/WorkerEquityPage'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ScrollToTop />
        <Routes>
          {/* Public */}
          <Route element={<PublicLayout />}>
            <Route index element={<HomePage />} />
            <Route element={<GuestOnly />}>
              <Route path="login" element={<LoginPage />} />
              <Route path="register" element={<RegisterPage />} />
            </Route>
            {import.meta.env.DEV && <Route path="_ui" element={<DesignSystemPage />} />}
          </Route>

          {/* Signed in (any role). The backend requires a token for every endpoint except auth. */}
          <Route element={<RequireAuth />}>
            <Route element={<AppShell />}>
              <Route path="workers" element={<FindWorkersPage />} />
              <Route path="workers/:id" element={<WorkerProfilePage />} />
              <Route path="bookings/:id" element={<BookingDetailsPage />} />
              <Route path="disputes/:id" element={<DisputeDetailsPage />} />

              {/* Customer */}
              <Route element={<RequireAuth roles={['CUSTOMER']} />}>
                <Route path="find-help" element={<FindHelpPage />} />
                <Route path="my-bookings" element={<MyBookingsPage />} />
                <Route path="book/:workerId" element={<BookingCreationPage />} />
              </Route>

              {/* Worker */}
              <Route element={<RequireAuth roles={['WORKER']} />}>
                <Route path="worker/dashboard" element={<WorkerDashboardPage />} />
                <Route path="worker/equity" element={<WorkerEquityPage />} />
              </Route>

              {/* Co-op admin */}
              <Route element={<RequireAuth roles={['COOP_ADMIN']} />}>
                <Route
                  path="admin"
                  element={<PlaceholderPage title="Case lookup" description="Review disputes and resolve them." endpoints={['GET /disputes/{id}', 'PUT /disputes/{id}/resolve', 'GET /ai/dispute-summary/{bookingId}']} />}
                />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
