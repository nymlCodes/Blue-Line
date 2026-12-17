import { COLOR_TOKENS } from '@/config/tokens';
import type { CategoryDefinition, CategorySlug } from '@/data/schema';

export const CATEGORIES: readonly CategoryDefinition[] = [
  {
    slug: 'hypercars',
    name: 'Hypercars',
    shortLabel: 'Hyper',
    tagline: 'Aerodynamic extremes beyond physical convention.',
    description:
      'Limited-production engineering milestones pushing hybrid, quad-turbo, and naturally aspirated propulsion to the edge of traction and velocity.',
    order: 1,
    accentHex: COLOR_TOKENS.electricBlue,
  },
  {
    slug: 'supercars',
    name: 'Supercars',
    shortLabel: 'Super',
    tagline: 'Mid-engine precision sculpted by wind and fire.',
    description:
      'Exotic silhouettes pairing razor-sharp chassis balance with unmistakable acoustic and visual drama.',
    order: 2,
    accentHex: '#1D9BF0',
  },
  {
    slug: 'legendary-performance',
    name: 'Legendary Performance',
    shortLabel: 'Legends',
    tagline: 'Analog icons that defined entire eras of speed.',
    description:
      'Homologation specials, poster-era titans, and mechanical benchmarks revered for raw driver connection.',
    order: 3,
    accentHex: '#5BA4FF',
  },
  {
    slug: 'modern-sports',
    name: 'Modern Sports Cars',
    shortLabel: 'Sports',
    tagline: 'Pure contemporary balance for road and apex.',
    description:
      'Agile, responsive driver-focused machines blending everyday poise with razor-sharp cornering discipline.',
    order: 4,
    accentHex: COLOR_TOKENS.electricBlueBright,
  },
  {
    slug: 'luxury-performance',
    name: 'Luxury Performance',
    shortLabel: 'Grand Tourers',
    tagline: 'Effortless velocity wrapped in tailored darkness.',
    description:
      'Continental grand tourers and flagship coupes uniting bespoke craftsmanship with relentless torque.',
    order: 5,
    accentHex: '#7CB8FF',
  },
  {
    slug: 'track-racing',
    name: 'Track & Racing',
    shortLabel: 'Track',
    tagline: 'Downforce-first machines built strictly for lap times.',
    description:
      'GT3, Cup, and track-only evolutions stripped of compromise and calibrated around slick-tire grip.',
    order: 6,
    accentHex: '#006EE6',
  },
] as const;

export const CATEGORY_BY_SLUG: Record<CategorySlug, CategoryDefinition> =
  CATEGORIES.reduce(
    (acc, category) => {
      acc[category.slug] = category;
      return acc;
    },
    {} as Record<CategorySlug, CategoryDefinition>
  );
