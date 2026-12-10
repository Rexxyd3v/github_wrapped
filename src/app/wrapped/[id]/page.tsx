import { notFound } from 'next/navigation';
import { uuidSchema } from '@/lib/validation';
import { WrappedStory } from '@/components/wrapped-story';

export default async function Wrapped({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) notFound();
  return <WrappedStory id={id} />;
}
