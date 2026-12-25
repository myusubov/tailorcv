import { redirectIfSignedIn } from '@/lib/auth/guards';
import { archivo } from '@/lib/fonts/archivo';

export default async function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await redirectIfSignedIn();

  return <div className={archivo.variable}>{children}</div>;
}
