import type { Metadata } from 'next';
import { ResetPasswordForm } from '@/modules/auth';

export const metadata: Metadata = { title: 'Reset Password', robots: { index: false } };

export default function Page() {
  return <ResetPasswordForm />;
}
