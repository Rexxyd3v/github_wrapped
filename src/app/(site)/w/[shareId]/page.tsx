import { notFound } from 'next/navigation';
import { getPublicReport } from '@/lib/server/public-report';
import { PublicReport } from '@/components/public-report';
export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'A developer’s year in code',
  robots: { index: false, follow: false },
};
export default async function PublicPage({ params }: { params: Promise<{ shareId: string }> }) {
  const { shareId } = await params;
  const report = await getPublicReport(shareId);
  if (!report) notFound();
  return <PublicReport report={report} shareId={shareId} />;
}
