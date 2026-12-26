import { AppNav } from '@/app/components/app-nav/app-nav';

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <div className="pb-[calc(7rem+env(safe-area-inset-bottom))] lg:pb-0 lg:pl-64">
        {children}
      </div>
      <AppNav />
    </>
  );
}
