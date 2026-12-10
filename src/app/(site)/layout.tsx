import { Header, Footer } from '@/components/shell';
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="site-container">
      <Header />
      <main id="main">{children}</main>
      <Footer />
    </div>
  );
}
