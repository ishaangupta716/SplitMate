import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { AccountPage } from '@/features/account/AccountPage';
import { LoginPage } from '@/features/auth/LoginPage';
import { RegisterPage } from '@/features/auth/RegisterPage';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { DashboardPage } from '@/features/groups/DashboardPage';
import { GroupCreatePage } from '@/features/groups/GroupCreatePage';
import { GroupOverviewPage } from '@/features/groups/GroupOverviewPage';
import { GroupMembersPage } from '@/features/groups/GroupMembersPage';
import { GroupSettingsPage } from '@/features/groups/GroupSettingsPage';
import { ExpenseListPage } from '@/features/expenses/ExpenseListPage';
import { ExpenseFormPage } from '@/features/expenses/ExpenseFormPage';
import { ExpenseDetailPage } from '@/features/expenses/ExpenseDetailPage';
import { SettlePage } from '@/features/settlements/SettlePage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { PublicOnlyRoute } from '@/routes/PublicOnlyRoute';

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Navigate to="/app" replace />} />
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>
          <Route path="/app" element={<ProtectedRoute />}>
            <Route element={<AppShell />}>
              <Route index element={<DashboardPage />} />
              <Route path="account" element={<AccountPage />} />
              <Route path="groups/new" element={<GroupCreatePage />} />
              <Route path="groups/:groupId" element={<GroupOverviewPage />} />
              <Route path="groups/:groupId/members" element={<GroupMembersPage />} />
              <Route path="groups/:groupId/settings" element={<GroupSettingsPage />} />
              <Route path="groups/:groupId/expenses" element={<ExpenseListPage />} />
              <Route path="groups/:groupId/expenses/new" element={<ExpenseFormPage />} />
              <Route path="groups/:groupId/expenses/:expenseId" element={<ExpenseDetailPage />} />
              <Route path="groups/:groupId/expenses/:expenseId/edit" element={<ExpenseFormPage />} />
              <Route path="groups/:groupId/settle" element={<SettlePage />} />
            </Route>
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
