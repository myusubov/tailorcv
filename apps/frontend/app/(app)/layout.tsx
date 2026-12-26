import { AppNav } from '@/app/components/app-nav/app-nav';
import { requireOnboardedUser } from '@/lib/auth/guards';

export default async function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await requireOnboardedUser();

  return (
    <>
      <div className="pb-[calc(7rem+env(safe-area-inset-bottom))] lg:pb-0 lg:pl-64">
        {children}
      </div>
      <AppNav />
    </>
  );
}
