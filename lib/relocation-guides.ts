import type { RelocationGuide } from './relocation-guide-types';
import { alabamaRelocationGuide } from '@/content/relocation/alabama';
import { alaskaRelocationGuide } from '@/content/relocation/alaska';
import { arizonaRelocationGuide } from '@/content/relocation/arizona';

const guides: RelocationGuide[] = [alabamaRelocationGuide, alaskaRelocationGuide, arizonaRelocationGuide];

export const relocationDirectoryPath = '/relocation/';
export const publishedRelocationGuides = guides.filter(guide => guide.status === 'published');

export const visibleRelocationGuides = process.env.NODE_ENV === 'development' ? guides : publishedRelocationGuides;

export function relocationGuidePath(guide: Pick<RelocationGuide, 'slug'>) {
  return `/${guide.slug}/`;
}

export function getRelocationGuide(slug: string) {
  return visibleRelocationGuides.find(guide => guide.slug === slug);
}
