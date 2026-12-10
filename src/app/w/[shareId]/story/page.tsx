import { notFound } from 'next/navigation';
import { getPublicReport } from '@/lib/server/public-report';
import { Story } from '@/components/story';
export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'A year in nine chapters',
  robots: { index: false, follow: false },
};
export default async function PublicStory({ params }: { params: Promise<{ shareId: string }> }) {
  const { shareId } = await params;
  const report = await getPublicReport(shareId);
  if (!report) notFound();
  return <Story report={report} summaryHref={`/w/${shareId}`} exitHref={`/w/${shareId}`} />;
}
