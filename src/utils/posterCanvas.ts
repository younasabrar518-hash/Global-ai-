import type { PosterDraft } from '../types';

export const POSTER_BG_THEMES: Record<
  string,
  { name: string; start: string; end: string; accent: string; text: string; muted: string }
> = {
  midnight_emerald: {
    name: 'Midnight Emerald',
    start: '#071222',
    end: '#0B2326',
    accent: '#10B981',
    text: '#F8FAFC',
    muted: '#94A3B8',
  },
  royal_navy: {
    name: 'Royal Navy Gold',
    start: '#091124',
    end: '#15223D',
    accent: '#F59E0B',
    text: '#F8FAFC',
    muted: '#CBD5E1',
  },
  deep_slate: {
    name: 'Studio Graphite',
    start: '#111827',
    end: '#1F2937',
    accent: '#34D399',
    text: '#FFFFFF',
    muted: '#9CA3AF',
  },
  forest_dark: {
    name: 'Emerald Studio',
    start: '#041C16',
    end: '#0A2E25',
    accent: '#22C55E',
    text: '#F8FAFC',
    muted: '#A7F3D0',
  },
};

export function getPosterDimensions(format: PosterDraft['format']): { width: number; height: number; label: string } {
  switch (format) {
    case 'ig_story':
    case 'fb_story':
      return { width: 1080, height: 1920, label: '9:16 Story' };
    case 'banner':
      return { width: 1200, height: 628, label: 'Promotional Banner' };
    case 'fb_post':
    case 'ig_post':
    default:
      return { width: 1080, height: 1080, label: '1:1 Square Post' };
  }
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = w;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

export async function exportPosterToPng(poster: PosterDraft): Promise<string> {
  const dims = getPosterDimensions(poster.format);
  const theme = POSTER_BG_THEMES[poster.bgTheme] ?? POSTER_BG_THEMES.midnight_emerald;
  const canvas = document.createElement('canvas');
  canvas.width = dims.width;
  canvas.height = dims.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas not supported');

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, dims.width, dims.height);
  grad.addColorStop(0, theme.start);
  grad.addColorStop(1, theme.end);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, dims.width, dims.height);

  // Subtle architectural grid frame
  ctx.strokeStyle = 'rgba(255,255,255,0.07)';
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, dims.width - 72, dims.height - 72);

  // Load product image
  const img = new Image();
  img.crossOrigin = 'anonymous';
  await new Promise<void>((resolve) => {
    img.onload = () => resolve();
    img.onerror = () => resolve();
    img.src = poster.imageUrl;
  });

  const isBanner = poster.format === 'banner';
  const isStory = poster.format === 'ig_story' || poster.format === 'fb_story';
  const isRtl = poster.language === 'urdu';

  if (img.width > 0) {
    ctx.save();
    if (isBanner) {
      const boxX = 64;
      const boxY = 64;
      const boxW = 480;
      const boxH = dims.height - 128;
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, 24);
      ctx.clip();
      ctx.drawImage(img, boxX, boxY, boxW, boxH);
    } else if (isStory) {
      const boxX = 90;
      const boxY = 440;
      const boxW = dims.width - 180;
      const boxH = 660;
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, 32);
      ctx.clip();
      ctx.drawImage(img, boxX, boxY, boxW, boxH);
    } else {
      const boxX = 72;
      const boxY = 300;
      const boxW = 500;
      const boxH = 480;
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, 28);
      ctx.clip();
      ctx.drawImage(img, boxX, boxY, boxW, boxH);
    }
    ctx.restore();
  }

  // Brand top tag
  ctx.fillStyle = theme.accent;
  ctx.font = '600 22px "Outfit", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('GLOBAL AI PRODUCT HUNTER · FEATURED OFFER', isBanner ? 580 : 72, 92);

  // Headline
  ctx.fillStyle = theme.text;
  ctx.font = isRtl ? '700 44px "Noto Nastaliq Urdu", sans-serif' : '700 50px "Outfit", sans-serif';
  ctx.textAlign = isRtl ? 'right' : 'left';
  const textX = isBanner ? (isRtl ? dims.width - 72 : 580) : isRtl ? dims.width - 72 : 72;
  const maxTextW = isBanner ? 540 : dims.width - 144;
  const headlineY = isBanner ? 155 : 168;
  const headlineLines = wrapLines(ctx, poster.headline, maxTextW, 2);
  headlineLines.forEach((line, idx) => {
    ctx.fillText(line, textX, headlineY + idx * (isRtl ? 74 : 58));
  });

  // Subheadline
  ctx.fillStyle = theme.muted;
  ctx.font = isRtl ? '400 28px "Noto Nastaliq Urdu", sans-serif' : '500 26px "Plus Jakarta Sans", sans-serif';
  const subY = headlineY + headlineLines.length * (isRtl ? 74 : 58) + 12;
  const subLines = wrapLines(ctx, poster.subheadline, maxTextW, 2);
  subLines.forEach((line, idx) => {
    ctx.fillText(line, textX, subY + idx * (isRtl ? 48 : 34));
  });

  // Benefits & Price Section
  if (isBanner) {
    ctx.fillStyle = theme.accent;
    ctx.font = '700 48px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(poster.sellingPriceDisplay, 580, 445);
  } else if (isStory) {
    // Benefits list below image
    ctx.fillStyle = theme.text;
    ctx.font = isRtl ? '400 30px "Noto Nastaliq Urdu", sans-serif' : '500 30px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = isRtl ? 'right' : 'left';
    poster.benefits.slice(0, 4).forEach((b, idx) => {
      const y = 1180 + idx * (isRtl ? 74 : 56);
      ctx.fillText(`• ${b}`, isRtl ? dims.width - 90 : 90, y);
    });

    // Price box
    ctx.fillStyle = theme.accent;
    ctx.beginPath();
    ctx.roundRect(90, 1520, dims.width - 180, 150, 24);
    ctx.fill();
    ctx.fillStyle = '#04130E';
    ctx.textAlign = 'center';
    ctx.font = '700 60px "JetBrains Mono", monospace';
    ctx.fillText(poster.sellingPriceDisplay, dims.width / 2, 1605);
    ctx.font = '700 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(poster.ctaText, dims.width / 2, 1650);
  } else {
    // Square 1:1 layout right column for benefits & price
    const colX = isRtl ? dims.width - 72 : 604;
    const colW = 404;
    ctx.fillStyle = theme.text;
    ctx.font = isRtl ? '400 24px "Noto Nastaliq Urdu", sans-serif' : '500 23px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = isRtl ? 'right' : 'left';
    poster.benefits.slice(0, 4).forEach((b, idx) => {
      const line = wrapLines(ctx, `✓ ${b}`, colW, 1)[0] || b;
      ctx.fillText(line, colX, 340 + idx * (isRtl ? 72 : 52));
    });

    // Price pill-free solid block
    ctx.fillStyle = theme.accent;
    ctx.beginPath();
    ctx.roundRect(604, 620, 404, 160, 20);
    ctx.fill();
    ctx.fillStyle = '#04130E';
    ctx.textAlign = 'center';
    ctx.font = '700 46px "JetBrains Mono", monospace';
    ctx.fillText(poster.sellingPriceDisplay, 806, 695);
    ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(poster.ctaText.slice(0, 26), 806, 745);
  }

  // Footer strip: COD, Free Delivery, WhatsApp
  const footerParts: string[] = [];
  if (poster.codEnabled) footerParts.push('Cash on Delivery Available');
  if (poster.freeDeliveryEnabled) footerParts.push('Free Delivery');
  if (poster.whatsappNumber) footerParts.push(`WhatsApp: ${poster.whatsappNumber}`);

  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.beginPath();
  ctx.roundRect(72, dims.height - 132, dims.width - 144, 64, 16);
  ctx.fill();

  ctx.fillStyle = theme.text;
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(footerParts.join('  ·  ') || 'Order Today', dims.width / 2, dims.height - 92);

  return canvas.toDataURL('image/png');
}
