// The "Download Report" button: makes a PDF on the visitor's own device and saves it.
import { niceDate, istToday } from '@shared/dates.js';
import { makePdf } from '@shared/pdf.js';
import { PAST_LINE, RISK_LINE, phoneText } from '@shared/site.js';

let logo; // drawn once on the dark header colour and kept
async function headerLogo() {
  if (logo !== undefined) return logo;
  try {
    const img = new Image();
    img.src = '/images/logo.webp';
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = 840;
    canvas.height = Math.round((840 * img.naturalHeight) / img.naturalWidth);
    const g = canvas.getContext('2d');
    g.fillStyle = '#191a18';
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((done) => canvas.toBlob(done, 'image/jpeg', 0.9));
    logo = { bytes: new Uint8Array(await blob.arrayBuffer()), width: canvas.width, height: canvas.height };
  } catch { logo = null; } // the report then shows the name as text
  return logo;
}

export async function saveReport(site, { title, subtitle, parts, notes = [], market = true }) {
  const today = istToday(Date.now());
  const arns = site.arns.map((a) => `${a.arn}${a.till ? ` (valid till ${niceDate(a.till)})` : ''}`).join(', ');
  const bytes = makePdf({
    title, subtitle, date: niceDate(today), logo: await headerLogo(),
    brand: { name: site.name, lines: [...site.phones.map(phoneText), site.email], foot: `${site.name} – ${site.tagline} – ${arns}` },
    parts: [...parts, { type: 'notes', title: 'Please note', items: [...notes, ...(market ? [RISK_LINE, PAST_LINE] : [])] }],
  });
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `${title.replace(/[^A-Za-z0-9]+/g, '-')}-${today}.pdf` });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
