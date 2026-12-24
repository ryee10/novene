import { KeepsakeSettings, LoveReason } from '../types';

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const testLine = current ? `${current} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = testLine;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function downloadKeepsakeCard(
  reason: LoveReason,
  settings: KeepsakeSettings,
  dateLabel: string
): void {
  const width = 1200;
  const height = 1500;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const isMidnight = settings.theme === 'midnight';

  const grad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.34,
    80,
    width * 0.5,
    height * 0.5,
    height * 0.8
  );
  if (isMidnight) {
    grad.addColorStop(0, '#2a1622');
    grad.addColorStop(0.55, '#170d16');
    grad.addColorStop(1, '#0d070e');
  } else {
    grad.addColorStop(0, '#fdf8f2');
    grad.addColorStop(0.6, '#f6ebe0');
    grad.addColorStop(1, '#ead8c8');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  if (isMidnight) {
    ctx.fillStyle = 'rgba(232, 196, 150, 0.22)';
    for (let i = 0; i < 48; i++) {
      const x = ((i * 239 + 73) % (width - 120)) + 60;
      const y = ((i * 317 + 113) % (height - 120)) + 60;
      const r = (i % 3) * 0.7 + 0.8;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const borderColor = isMidnight ? 'rgba(224, 184, 138, 0.38)' : 'rgba(146, 94, 86, 0.35)';
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 2;
  ctx.strokeRect(56, 56, width - 112, height - 112);

  ctx.strokeStyle = isMidnight ? 'rgba(224, 184, 138, 0.16)' : 'rgba(146, 94, 86, 0.16)';
  ctx.lineWidth = 1;
  ctx.strokeRect(72, 72, width - 144, height - 144);

  const primaryText = isMidnight ? '#f8ece4' : '#2d1a20';
  const accentText = isMidnight ? '#e4b78c' : '#9c4a5b';
  const mutedText = isMidnight ? 'rgba(242, 224, 212, 0.68)' : 'rgba(68, 42, 49, 0.68)';

  ctx.textAlign = 'center';

  ctx.fillStyle = accentText;
  ctx.font = '500 22px Inter, sans-serif';
  ctx.fillText('N O V E N E  ·  1 , 0 0 0  M I D N I G H T S', width / 2, 165);

  ctx.fillStyle = mutedText;
  ctx.font = 'italic 30px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(`For ${settings.recipientName}  ·  ${dateLabel}`, width / 2, 228);

  ctx.fillStyle = accentText;
  ctx.font = '400 24px Inter, sans-serif';
  ctx.fillText(`REASON  #${String(reason.id).padStart(4, '0')}  OF  1000`, width / 2, 345);

  ctx.fillStyle = mutedText;
  ctx.font = 'italic 30px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(`Chapter ${reason.chapterRoman} — ${reason.chapterTitle}`, width / 2, 398);

  ctx.strokeStyle = borderColor;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 120, 445);
  ctx.lineTo(width / 2 + 120, 445);
  ctx.stroke();

  ctx.fillStyle = primaryText;
  ctx.font = 'italic 54px "Cormorant Garamond", Georgia, serif';
  const lines = wrapCanvasText(ctx, `“${reason.text}”`, width - 260);
  const lineHeight = 76;
  const blockHeight = lines.length * lineHeight;
  let y = Math.max(560, 760 - blockHeight / 2);

  for (const line of lines) {
    ctx.fillText(line, width / 2, y);
    y += lineHeight;
  }

  ctx.fillStyle = accentText;
  ctx.font = '400 32px Georgia, serif';
  ctx.fillText('❦', width / 2, 1145);

  ctx.fillStyle = mutedText;
  ctx.font = 'italic 28px "Cormorant Garamond", Georgia, serif';
  const whisperLines = wrapCanvasText(ctx, reason.chapterWhisper, width - 300);
  let whisperY = 1218;
  for (const line of whisperLines) {
    ctx.fillText(line, width / 2, whisperY);
    whisperY += 36;
  }

  ctx.fillStyle = primaryText;
  ctx.font = 'italic 42px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(`— ${settings.senderName}`, width / 2, 1345);

  const link = document.createElement('a');
  link.download = `novene-reason-${String(reason.id).padStart(4, '0')}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
