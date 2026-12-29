import { Lang } from '../types';

export interface ShareCardPayload {
  lang: Lang;
  displayName: string;
  streakDays: number;
  todayMinutes: number;
  weeklyMinutes: number;
  totalMinutes: number;
  stars: number;
  rankLabel: string;
}

export function buildShareMessageText(data: ShareCardPayload): string {
  const weeklyHours = (data.weeklyMinutes / 60).toFixed(1);
  const totalHours = (data.totalMinutes / 60).toFixed(1);
  const appUrl =
    typeof window !== 'undefined' ? window.location.origin : '';

  if (data.lang === 'ar') {
    return (
      `🔥 ${data.displayName} — تحدي المذاكرة أستر\n` +
      `⏱️ الأسبوع ده: ${weeklyHours} ساعة (${data.todayMinutes} د النهاردة)\n` +
      `🔥 الستريك: ${data.streakDays} يوم\n` +
      `⭐ النجوم: ${data.stars} · الإجمالي: ${totalHours} ساعة\n` +
      `🏅 المستوى: ${data.rankLabel}\n` +
      (appUrl ? `جرّب التحدي معايا: ${appUrl}` : '')
    ).trim();
  }

  return (
    `🔥 ${data.displayName} — Tahady Elmzakra Aster\n` +
    `⏱️ This week: ${weeklyHours}h (${data.todayMinutes}m today)\n` +
    `🔥 Streak: ${data.streakDays} days\n` +
    `⭐ Stars: ${data.stars} · Total: ${totalHours}h\n` +
    `🏅 Rank: ${data.rankLabel}\n` +
    (appUrl ? `Join the challenge: ${appUrl}` : '')
  ).trim();
}

export function buildWhatsAppShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export async function renderShareCardBlob(data: ShareCardPayload): Promise<Blob | null> {
  if (typeof document === 'undefined') return null;
  const width = 1080;
  const height = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const isAr = data.lang === 'ar';
  ctx.direction = isAr ? 'rtl' : 'ltr';

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#0B101B');
  bg.addColorStop(0.55, '#111A2E');
  bg.addColorStop(1, '#090D16');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle ambient amber glow
  const glow = ctx.createRadialGradient(840, 210, 40, 840, 210, 460);
  glow.addColorStop(0, 'rgba(245, 158, 11, 0.28)');
  glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  const glow2 = ctx.createRadialGradient(200, 900, 30, 200, 900, 420);
  glow2.addColorStop(0, 'rgba(14, 165, 233, 0.18)');
  glow2.addColorStop(1, 'rgba(14, 165, 233, 0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, width, height);

  // Outer card frame
  const drawRoundRect = (x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  drawRoundRect(64, 64, width - 128, height - 128, 40);
  ctx.fillStyle = 'rgba(19, 26, 42, 0.82)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
  ctx.lineWidth = 3;
  ctx.stroke();

  const fontBody = isAr
    ? '"Cairo", "Plus Jakarta Sans", sans-serif'
    : '"Outfit", "Plus Jakarta Sans", sans-serif';

  // Brand title
  ctx.fillStyle = '#F59E0B';
  ctx.font = `700 34px ${fontBody}`;
  ctx.textAlign = 'center';
  ctx.fillText(
    isAr ? 'تحدي المذاكرة أستر ★' : 'Tahady Elmzakra Aster ★',
    width / 2,
    170
  );

  // Student name & rank
  ctx.fillStyle = '#F8FAFC';
  ctx.font = `700 54px ${fontBody}`;
  ctx.fillText(data.displayName.slice(0, 28), width / 2, 268);

  ctx.fillStyle = '#94A3B8';
  ctx.font = `500 30px ${fontBody}`;
  ctx.fillText(data.rankLabel, width / 2, 324);

  // Hero stat: weekly hours
  const weeklyHours = (data.weeklyMinutes / 60).toFixed(1);
  ctx.fillStyle = '#F59E0B';
  ctx.font = `700 132px "JetBrains Mono", ${fontBody}`;
  ctx.fillText(`${weeklyHours}h`, width / 2, 495);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = `600 36px ${fontBody}`;
  ctx.fillText(
    isAr ? 'ساعة مذاكرة الأسبوع ده' : 'Hours studied this week',
    width / 2,
    555
  );

  // 3 stat boxes
  const boxW = 266;
  const boxH = 190;
  const gap = 30;
  const startX = (width - (boxW * 3 + gap * 2)) / 2;
  const boxY = 635;

  const tiles = [
    {
      label: isAr ? 'الستريك' : 'Streak',
      value: `${data.streakDays}`,
      unit: isAr ? 'يوم' : 'days',
      accent: '#FB923C',
    },
    {
      label: isAr ? 'اليوم' : 'Today',
      value: `${data.todayMinutes}`,
      unit: isAr ? 'دقيقة' : 'mins',
      accent: '#38BDF8',
    },
    {
      label: isAr ? 'النجوم' : 'Stars',
      value: `${data.stars}`,
      unit: '★',
      accent: '#FBBF24',
    },
  ];

  tiles.forEach((tile, idx) => {
    const x = startX + idx * (boxW + gap);
    drawRoundRect(x, boxY, boxW, boxH, 24);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#94A3B8';
    ctx.font = `600 26px ${fontBody}`;
    ctx.textAlign = 'center';
    ctx.fillText(tile.label, x + boxW / 2, boxY + 54);

    ctx.fillStyle = tile.accent;
    ctx.font = `700 62px "JetBrains Mono", ${fontBody}`;
    ctx.fillText(tile.value, x + boxW / 2, boxY + 126);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = `500 24px ${fontBody}`;
    ctx.fillText(tile.unit, x + boxW / 2, boxY + 164);
  });

  // Footer
  ctx.fillStyle = '#64748B';
  ctx.font = `500 26px ${fontBody}`;
  ctx.textAlign = 'center';
  ctx.fillText(
    isAr
      ? `الإجمالي: ${(data.totalMinutes / 60).toFixed(1)} ساعة تركيز · كمّل تحديك!`
      : `Total focus: ${(data.totalMinutes / 60).toFixed(1)} hours · Keep your streak alive!`,
    width / 2,
    928
  );

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}
