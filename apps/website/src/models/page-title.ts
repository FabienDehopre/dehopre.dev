/** The title of each page that has an Open Graph image, keyed by the image's file name. */
export const PAGE_TITLES = {
  home: 'Fabien Dehopré - Fullstack developer (Angular, ASP.NET Web API)',
  about: 'About Fabien Dehopré',
  projects: 'Projects - Fabien Dehopré',
} as const;

export type PageName = keyof typeof PAGE_TITLES;

/**
 * The absolute URL of a page's Open Graph image.
 * @param page the page the image is for
 */
export function ogImageUrl(page: PageName): string {
  return `https://dehopre.dev/og/${page}.png`;
}
