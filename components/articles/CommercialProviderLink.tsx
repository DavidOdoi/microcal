'use client';

import { ArrowUpRight } from 'lucide-react';
import styles from './CommercialComparison.module.css';

export type ComparisonDestination = {
  id: string;
  name: string;
  href: string;
  affiliate: boolean;
  label?: string;
  position: number;
};

export function CommercialProviderLink({ product, slug, placement }: {
  product: ComparisonDestination;
  slug: string;
  placement: 'table' | 'pricing' | 'pros-cons' | 'selector' | 'verdict';
}) {
  return <a className={styles.cta} href={product.href} rel={product.affiliate ? 'sponsored noopener' : undefined}
    onClick={() => window.dispatchEvent(new CustomEvent(product.affiliate ? 'affiliate_click' : 'provider_click', {
      detail: { productId: product.id, articleSlug: slug, placement, destinationType: product.affiliate ? 'affiliate' : 'official', position: product.position },
    }))}>
    {product.label ?? `Visit ${product.name}`}<ArrowUpRight size={16} aria-hidden="true" />
  </a>;
}
