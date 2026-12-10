import { Brand } from '@/components/ui';
import { StarAccents } from '@/components/star-sticker';
export default function Loading() {
  return (
    <div className="loading-screen" role="status">
      <StarAccents />
      <Brand />
      <p className="muted">Opening the next chapter…</p>
    </div>
  );
}
