export interface PreparationStep {
  stepNumber: number;
  title: string;
  description: string;
}

export interface WhyChooseFeature {
  id: string;
  title: string;
  description: string;
  iconKey: 'sugandha' | 'variety' | 'fresh' | 'bottle';
}

export interface BusinessContactConfig {
  phone: string | null;
  whatsapp: string | null;
  address: string | null;
  googleMapsUrl: string | null;
}

export const BUSINESS_INFO = {
  name: 'Venkateswara Rao Cool Drinks',
  shortName: 'Venkateswara Rao',
  category: 'Cool Drinks and Refreshing Beverages',
  hero: {
    heading: 'Refresh Your Day with Our Special Sugandha',
    supportingText:
      'Discover the refreshing taste of our special homemade Sugandha, freshly prepared lemon soda, and delicious traditional drinks.',
    primaryCta: 'Explore Our Drinks',
    secondaryCta: 'Buy Sugandha Bottle',
  },
  about: {
    heading: 'Refreshment Made Our Way',
    description:
      'Welcome to Venkateswara Rao Cool Drinks. We offer refreshing beverages prepared with our special Red Sugandha and a variety of delicious drinks. Enjoy a refreshing glass at our shop or take our special Sugandha home in a bottle.',
    image: '/assets/aistudio/Sugandha_Cool_Drinks_Roadside_Stall_455de918.png',
    imageAlt:
      'Venkateswara Rao Cool Drinks Sugandha stall by NH 65 with friendly shopkeeper pouring Red Sugandha beside Sugandha bottles and fresh yellow lemons',
    highlights: [
      'Special Red Sugandha',
      'Freshly prepared beverages',
      'Different refreshing drink varieties',
      'Sugandha bottles available',
    ],
  },
  preparation: {
    heading: 'Every Glass Has Its Own Refreshing Story',
    supportingText:
      'Our special Red Sugandha is prepared in advance and stored separately. When you order, we pour it into a serving glass, squeeze fresh lemon, top with chilled soda, mix thoroughly, and finish with Sabja & Katora.',
    steps: [
      {
        stepNumber: 1,
        title: 'Take a Serving Glass',
        description: 'We begin with a clean, chilled transparent serving glass at the counter.',
      },
      {
        stepNumber: 2,
        title: 'Add Prepared Red Sugandha',
        description:
          'Our pre-prepared Red Sugandha, stored separately, is poured into the serving glass.',
      },
      {
        stepNumber: 3,
        title: 'Squeeze Fresh Lemon',
        description:
          'Fresh yellow lemon is squeezed directly onto the Red Sugandha for crisp citrus balance.',
      },
      {
        stepNumber: 4,
        title: 'Pour Soda',
        description:
          'Chilled sparkling soda is poured into the glass to bring crisp fizz and lift.',
      },
      {
        stepNumber: 5,
        title: 'Mix Thoroughly',
        description:
          'The Red Sugandha, fresh lemon, and soda are blended smoothly together.',
      },
      {
        stepNumber: 6,
        title: 'Add Sabja & Katora',
        description:
          'Soaked Sabja seeds and translucent Katora are added to finish your chilled glass.',
      },
    ] as PreparationStep[],
  },
  bottleShowcase: {
    heading: 'Your Favourite Sugandha, Now to Take Home',
    description:
      'Enjoy our special prepared Red Sugandha at home. Get in touch with us to purchase a bottle.',
    price: '₹100 / bottle',
    ctaLabel: 'Contact Us to Buy',
  },
  whyChooseUs: {
    heading: 'Why Visit Venkateswara Rao Cool Drinks?',
    features: [
      {
        id: 'special-sugandha',
        title: 'Our Special Sugandha',
        description: 'Enjoy our specially prepared Red Sugandha.',
        iconKey: 'sugandha',
      },
      {
        id: 'drink-varieties',
        title: 'Refreshing Drink Varieties',
        description: 'Explore different refreshing drinks at our shop.',
        iconKey: 'variety',
      },
      {
        id: 'freshly-prepared',
        title: 'Freshly Prepared',
        description: 'Drinks are prepared when customers order.',
        iconKey: 'fresh',
      },
      {
        id: 'take-home',
        title: 'Take Sugandha Home',
        description: 'Purchase our prepared Sugandha bottles for ₹100.',
        iconKey: 'bottle',
      },
    ] as WhyChooseFeature[],
  },
  contactSection: {
    heading: 'Come and Enjoy a Refreshing Drink',
    supportingText:
      'Visit Venkateswara Rao Cool Drinks or contact us to purchase our special Sugandha bottles.',
  },
  contact: {
    phone: '+91 63058 46388',
    whatsapp: '+91 63058 46388',
    address: 'Bhattiprolu, Guntur, Andhra Pradesh',
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=Bhattiprolu%2C+Guntur%2C+Andhra+Pradesh',
  } as BusinessContactConfig,
};

export function getTelHref(phone: string | null): string | null {
  if (!phone) return null;
  const cleaned = phone.replace(/[^\d+]/g, '');
  return cleaned ? `tel:${cleaned}` : null;
}

export function getWhatsAppHref(whatsapp: string | null, productName?: string): string | null {
  if (!whatsapp) return null;
  const digits = whatsapp.replace(/\D/g, '');
  if (!digits) return null;
  const message = productName
    ? `Hello Venkateswara Rao Cool Drinks, I would like to inquire about ordering ${productName}.`
    : 'Hello Venkateswara Rao Cool Drinks, I would like to know more about your drinks and Sugandha bottles.';
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function getMapsHref(url: string | null): string | null {
  if (!url || !url.trim()) return null;
  return url.trim();
}
