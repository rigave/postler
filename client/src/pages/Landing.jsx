import { useEffect } from 'react';
import Navbar from '../components/landing/Navbar.jsx';
import Hero from '../components/landing/Hero.jsx';
import { Features, HowItWorks, Testimonials } from '../components/landing/LandingSections.jsx';
import { CtaSection, Footer, Pricing } from '../components/landing/PricingSection.jsx';

export default function Landing() {
  useEffect(() => {
    document.title = 'Postler — Schedule smarter. Grow faster. | AI Social Media Scheduler by MG World';
    const { hash } = window.location;
    if (hash) {
      // Wait a tick so sections are mounted before scrolling to the anchor.
      const timer = setTimeout(() => {
        document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, []);

  return (
    <div id="top" className="min-h-screen overflow-x-hidden bg-white">
      <Navbar />
      <main>
        <Hero />
        <Features />
        <HowItWorks />
        <Testimonials />
        <Pricing />
        <CtaSection />
      </main>
      <Footer />
    </div>
  );
}
