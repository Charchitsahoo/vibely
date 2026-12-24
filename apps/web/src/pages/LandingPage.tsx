import { useEffect } from 'react';
import { About } from '../components/landing/About';
import { Features } from '../components/landing/Features';
import { FinalCta } from '../components/landing/FinalCta';
import { Hero } from '../components/landing/Hero';
import { HowItWorks } from '../components/landing/HowItWorks';
import { Privacy } from '../components/landing/Privacy';
import { ProductPreview } from '../components/landing/ProductPreview';
import { Showcase } from '../components/landing/Showcase';
import { Footer } from '../components/layout/Footer';
import { Navbar } from '../components/layout/Navbar';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export function LandingPage() {
  useDocumentTitle();

  useEffect(() => {
    // Links from other pages can point at a section, which only exists from now on.
    const section = document.getElementById(window.location.hash.slice(1));
    section?.scrollIntoView({ behavior: 'instant' });
  }, []);

  return (
    <>
      <a
        href="#main"
        className="fixed top-3 left-3 z-[60] -translate-y-20 rounded-full bg-white px-5 py-3 font-semibold text-violet-deep focus:translate-y-0"
      >
        Skip to content
      </a>
      <Navbar />
      <main id="main" tabIndex={-1} className="outline-none">
        <Hero />
        <ProductPreview />
        <Features />
        <HowItWorks />
        <Showcase />
        <About />
        <Privacy />
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
