import { useEffect, useState } from 'react';
import { BUSINESS_INFO } from './data/business';
import { useActiveSection } from './hooks/useActiveSection';
import { Navbar } from './components/layout/Navbar';
import { HeroSection } from './components/hero/HeroSection';
import { AboutSection } from './components/about/AboutSection';
import { ProductSection } from './components/products/ProductSection';
import { PreparationSection } from './components/preparation/PreparationSection';
import { BottleShowcase } from './components/bottle/BottleShowcase';
import { WhyChooseUs } from './components/features/WhyChooseUs';
import { ContactSection } from './components/contact/ContactSection';
import { Footer } from './components/layout/Footer';
import { DrinkAssistantChat } from './components/chat/DrinkAssistantChat';

const SECTION_IDS = ['home', 'about', 'drinks', 'preparation', 'special', 'contact'];

export default function App() {
  const activeSection = useActiveSection(SECTION_IDS);
  const [selectedProduct, setSelectedProduct] = useState<string | null>(null);

  const handleSelectOrder = (productName: string) => {
    setSelectedProduct(productName);
    const contactEl = document.getElementById('contact');
    if (contactEl) {
      contactEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Inject LocalBusiness JSON-LD only when real business address & phone are configured
  useEffect(() => {
    const { phone, address } = BUSINESS_INFO.contact;
    if (!phone || !address) return;

    const scriptId = 'vr-local-business-ld';
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }

    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'LocalBusiness',
      name: BUSINESS_INFO.name,
      description:
        'Cool drinks and refreshing beverages prepared with special Red Sugandha, fresh lemon soda, and bottled Sugandha.',
      telephone: phone,
      address,
      url: window.location.origin,
    });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9F0] text-[#302727]">
      <Navbar activeSection={activeSection} />
      <main className="flex-1">
        <HeroSection />
        <AboutSection />
        <ProductSection onSelectOrder={handleSelectOrder} />
        <PreparationSection />
        <BottleShowcase onSelectOrder={handleSelectOrder} />
        <WhyChooseUs />
        <ContactSection
          selectedProduct={selectedProduct}
          onClearSelectedProduct={() => setSelectedProduct(null)}
        />
      </main>
      <Footer />
      <DrinkAssistantChat />
    </div>
  );
}
