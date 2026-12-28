import type { AppRecord } from '../schema.js';
import { SITE_CONFIG } from '../utils.js';

export interface BreadcrumbItem {
  name: string;
  url: string;
}

export function buildOrganizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_CONFIG.name,
    url: SITE_CONFIG.url,
    logo: `${SITE_CONFIG.url}/favicon.svg`,
    description: SITE_CONFIG.description,
  };
}

export function buildWebSiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_CONFIG.name,
    url: SITE_CONFIG.url,
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${SITE_CONFIG.url}/search/?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

export function buildBreadcrumbJsonLd(items: BreadcrumbItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.url.startsWith('http') ? item.url : `${SITE_CONFIG.url}${item.url}`,
    })),
  };
}

export function buildSoftwareApplicationJsonLd(app: AppRecord) {
  const canonicalUrl = `${SITE_CONFIG.url}${app.seo.canonicalPath}`;
  const iconUrl = app.icon.startsWith('http') ? app.icon : `${SITE_CONFIG.url}${app.icon}`;

  // Note: Intentionally omits aggregateRating/review to never generate fake ratings or reviews.
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: app.name,
    operatingSystem: `Android ${app.androidRequirement}`,
    applicationCategory: app.section === 'games' ? 'GameApplication' : 'UtilitiesApplication',
    softwareVersion: app.verifiedVersion,
    url: canonicalUrl,
    image: iconUrl,
    description: app.seo.description,
    dateModified: app.updatedDate,
    datePublished: app.createdDate,
    author: {
      '@type': 'Organization',
      name: app.developer,
    },
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    downloadUrl: app.downloadUrl,
    ...(app.fileSize ? { fileSize: app.fileSize } : {}),
  };
}

export function buildItemListJsonLd(name: string, apps: AppRecord[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    numberOfItems: apps.length,
    itemListElement: apps.map((app, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: app.name,
      url: `${SITE_CONFIG.url}${app.seo.canonicalPath}`,
    })),
  };
}
