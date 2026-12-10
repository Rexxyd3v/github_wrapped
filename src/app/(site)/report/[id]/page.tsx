import { notFound } from 'next/navigation';
import { uuidSchema } from '@/lib/validation';
import { ReportSummary } from '@/components/report-summary';
export const metadata = { title: 'Your Wrapped summary', robots: { index: false, follow: false } };
export default async function Report({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) notFound();
  return <ReportSummary id={id} />;
}
