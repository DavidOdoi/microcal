import { alabamaRetirementGuide } from '@/content/retirement/alabama';
import { arizonaRetirementGuide } from '@/content/retirement/arizona';
import type { RetirementGuide } from './retirement-guide-types';

const guides: RetirementGuide[] = [alabamaRetirementGuide, arizonaRetirementGuide];

export const retirementGuidePath = (guide: Pick<RetirementGuide, 'slug'>) => `/${guide.slug}/`;

export const publishedRetirementGuides = guides.filter(guide => guide.status === 'published');

export function getRetirementGuide(slug: string) {
  return guides.find(guide => guide.slug === slug && (guide.status === 'published' || process.env.NODE_ENV === 'development'));
}
