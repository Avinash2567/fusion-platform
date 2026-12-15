import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '@/auth/AuthContext'
import { GuestOnly, RequireAuth } from '@/auth/RouteGuards'
import { PublicLayout, ScrollToTop } from '@/components/layout/Layouts'
import { AppShell } from '@/components/layout/AppShell'
import { DesignSystemPage } from '@/pages/DesignSystemPage'
import { FindWorkersPage } from '@/pages/FindWorkersPage'
import { HomePage } from '@/pages/HomePage'
import { LoginPage } from '@/pages/LoginPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { RegisterPage } from '@/pages/RegisterPage'
import { WorkerProfilePage } from '@/pages/WorkerProfilePage'
import { BookingCreationPage } from '@/pages/BookingCreationPage'
import { MyBookingsPage } from '@/pages/MyBookingsPage'
import { BookingDetailsPage } from '@/pages/BookingDetailsPage'
import { FindHelpPage } from '@/pages/FindHelpPage'
import { DisputeDetailsPage } from '@/pages/DisputeDetailsPage'
import { WorkerDashboardPage } from '@/pages/WorkerDashboardPage'
import { WorkerEquityPage } from '@/pages/WorkerEquityPage'
import { PaymentsPage } from '@/pages/PaymentsPage'
import { MessagesPage } from '@/pages/MessagesPage'
import { ReviewsPage } from '@/pages/ReviewsPage'
import { DisputesPage } from '@/pages/DisputesPage'
import { ProfilePage } from '@/pages/ProfilePage'
import { WorkerJobsPage } from '@/pages/WorkerJobsPage'
import { WorkerEditProfilePage } from '@/pages/WorkerEditProfilePage'
import { WorkerCertificatesPage } from '@/pages/WorkerCertificatesPage'
import { WorkerReviewsPage } from '@/pages/WorkerReviewsPage'
import { WorkerWelfarePage } from '@/pages/WorkerWelfarePage'
import { AdminDashboardPage } from '@/pages/AdminDashboardPage'
import { AdminWorkersPage } from '@/pages/AdminWorkersPage'
import { AdminCustomersPage } from '@/pages/AdminCustomersPage'
import { AdminVerificationPage } from '@/pages/AdminVerificationPage'
import { AdminServicesPage } from '@/pages/AdminServicesPage'
import { AdminBookingsPage } from '@/pages/AdminBookingsPage'
import { AdminPaymentsPage } from '@/pages/AdminPaymentsPage'
import { AdminDisputesPage } from '@/pages/AdminDisputesPage'
import { AdminWelfarePage } from '@/pages/AdminWelfarePage'
import { AdminAnalyticsPage } from '@/pages/AdminAnalyticsPage'
import { AdminPoliciesPage } from '@/pages/AdminPoliciesPage'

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
              <Route path="messages" element={<MessagesPage />} />
              <Route path="profile" element={<ProfilePage />} />

              {/* Customer */}
              <Route element={<RequireAuth roles={['CUSTOMER']} />}>
                <Route path="find-help" element={<FindHelpPage />} />
                <Route path="my-bookings" element={<MyBookingsPage />} />
                <Route path="book/:workerId" element={<BookingCreationPage />} />
                <Route path="payments" element={<PaymentsPage />} />
                <Route path="reviews" element={<ReviewsPage />} />
                <Route path="disputes" element={<DisputesPage />} />
              </Route>

              {/* Worker */}
              <Route element={<RequireAuth roles={['WORKER']} />}>
                <Route path="worker/dashboard" element={<WorkerDashboardPage />} />
                <Route path="worker/jobs" element={<WorkerJobsPage />} />
                <Route path="worker/profile" element={<WorkerEditProfilePage />} />
                <Route path="worker/certificates" element={<WorkerCertificatesPage />} />
                <Route path="worker/equity" element={<WorkerEquityPage />} />
                <Route path="worker/reviews" element={<WorkerReviewsPage />} />
                <Route path="worker/welfare" element={<WorkerWelfarePage />} />
              </Route>

              {/* Co-op admin */}
              <Route element={<RequireAuth roles={['COOP_ADMIN']} />}>
                <Route path="admin" element={<AdminDashboardPage />} />
                <Route path="admin/workers" element={<AdminWorkersPage />} />
                <Route path="admin/customers" element={<AdminCustomersPage />} />
                <Route path="admin/verification" element={<AdminVerificationPage />} />
                <Route path="admin/services" element={<AdminServicesPage />} />
                <Route path="admin/bookings" element={<AdminBookingsPage />} />
                <Route path="admin/payments" element={<AdminPaymentsPage />} />
                <Route path="admin/disputes" element={<AdminDisputesPage />} />
                <Route path="admin/welfare" element={<AdminWelfarePage />} />
                <Route path="admin/analytics" element={<AdminAnalyticsPage />} />
                <Route path="admin/policies" element={<AdminPoliciesPage />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
