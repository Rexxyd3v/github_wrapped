import { Brand } from '@/components/ui';
export default function Loading() {
  return (
    <div className="loading-screen" role="status">
      <Brand />
      <p className="muted">Opening the next chapter…</p>
    </div>
  );
}
