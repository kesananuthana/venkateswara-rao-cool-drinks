export type CardTint = 'light-cherry' | 'pale-yellow' | 'warm-cream';

export interface DrinkProduct {
  id: string;
  name: string;
  priceLabel: string;
  unitLabel: string | null;
  description: string;
  cardTint: CardTint;
  image: string;
  imageAlt: string;
  isFeatured?: boolean;
  isBottle?: boolean;
}

export const PRODUCTS: DrinkProduct[] = [
  {
    id: 'sugandha',
    name: 'Sugandha',
    priceLabel: '₹25',
    unitLabel: '/ glass',
    description:
      'Our special Red Sugandha, freshly mixed with lemon, chilled soda, Sabja, and Katora.',
    cardTint: 'light-cherry',
    image: '/src/assets/images/product_sugandha_glass_1796812293650.jpg',
    imageAlt:
      'Transparent glass of bright red Sugandha with Sabja seeds, ice, and fresh lemon wedge',
    isFeatured: true,
  },
  {
    id: 'lemon-soda',
    name: 'Lemon Soda',
    priceLabel: '₹20',
    unitLabel: '/ glass',
    description: 'A refreshing lemon-based soda served chilled.',
    cardTint: 'pale-yellow',
    image: '/src/assets/images/product_lemon_soda_1796812295020.jpg',
    imageAlt: 'Chilled glass of Lemon Soda with fresh lemon slices and sparkling bubbles',
  },
  {
    id: 'buttermilk-sugandha',
    name: 'Buttermilk with Sugandha',
    priceLabel: '₹30',
    unitLabel: '/ glass',
    description: 'A refreshing combination of buttermilk and our special Sugandha.',
    cardTint: 'warm-cream',
    image: '/src/assets/images/product_buttermilk_sugandha_1796812295241.jpg',
    imageAlt: 'Chilled glass of creamy buttermilk swirled with bright red Sugandha',
  },
  {
    id: 'red-sugandha-bottle',
    name: 'Red Sugandha Bottle',
    priceLabel: '₹100',
    unitLabel: '/ bottle',
    description:
      'Take our special prepared Red Sugandha home and enjoy it whenever you like.',
    cardTint: 'light-cherry',
    image: '/src/assets/images/product_sugandha_bottle_1796812296048.jpg',
    imageAlt: 'Sealed transparent bottle filled with bright red prepared Sugandha',
    isBottle: true,
  },
  {
    id: 'orange-soda',
    name: 'Orange Soda',
    priceLabel: '₹20',
    unitLabel: '/ glass',
    description: 'A chilled sparkling orange-flavoured soda served crisp and refreshing.',
    cardTint: 'warm-cream',
    image: '/src/assets/images/product_orange_soda_1796814051404.jpg',
    imageAlt: 'Chilled tall glass of sparkling Orange Soda with orange slices and ice cubes',
  },
  {
    id: 'normal-soda',
    name: 'Normal Soda',
    priceLabel: '₹10',
    unitLabel: '/ glass',
    description: 'A chilled transparent glass of crisp, refreshing soda.',
    cardTint: 'pale-yellow',
    image: '/src/assets/images/product_normal_soda_1796812296149.jpg',
    imageAlt: 'Chilled transparent glass of sparkling Normal Soda with ice cubes',
  },
];
