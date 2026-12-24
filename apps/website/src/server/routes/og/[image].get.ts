import type { PageName } from '../../../models/page-title';

import { ImageResponse } from '@analogjs/content/og';
import { createError, defineEventHandler, getRouterParam } from 'h3';

import { PAGE_TITLES } from '../../../models/page-title';

// Prerendered to `/og/<page>.png`: production has no server to draw it on request (see ADR 0002).
export default defineEventHandler(async (event) => {
  const page = getRouterParam(event, 'image')?.replace(/\.png$/, '') ?? '';
  if (!isPageName(page)) {
    throw createError({ statusCode: 404 });
  }

  const fontFile = await fetch('https://og-playground.vercel.app/inter-latin-ext-700-normal.woff');
  const fontData = await fontFile.arrayBuffer();

  const template = `
    <div tw="bg-gray-50 flex w-full h-full items-center justify-center">
      <div tw="flex flex-col md:flex-row w-full py-12 px-4 md:items-center justify-between p-8">
        <h2 tw="flex flex-col text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 text-left">
          <span>${PAGE_TITLES[page]}</span>
        </h2>
      </div>
    </div>
  `;

  return new ImageResponse(template, {
    fonts: [
      {
        name: 'Inter Latin',
        data: fontData,
        style: 'normal',
      },
    ],
  });
});

function isPageName(value: string): value is PageName {
  return Object.hasOwn(PAGE_TITLES, value);
}
