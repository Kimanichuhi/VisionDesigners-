import { ImageResponse } from 'next/og';
import { VD_LOGO_DARK_SVG } from '@/shared/components/VdLogo';

/** The picture shown when the website is shared on WhatsApp, Facebook, X or LinkedIn. */
export const alt = 'Vision Designers: bespoke suits tailored in Ol Kalou, Nyandarua';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const logo = `data:image/svg+xml;base64,${Buffer.from(VD_LOGO_DARK_SVG.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')).toString('base64')}`;

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#0B3A2C', color: 'white', padding: 72 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo} width={96} height={96} alt="" style={{ borderRadius: 20, border: '3px solid rgba(255,255,255,0.85)' }} />
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontSize: 44, fontWeight: 700, letterSpacing: 4 }}>VISION DESIGNERS</div>
            <div style={{ fontSize: 24, color: '#FF8A3D', letterSpacing: 6 }}>OL KALOU ATELIER</div>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.1 }}>Bespoke suits, hand-drafted from your measurements.</div>
          <div style={{ fontSize: 30, color: 'rgba(255,255,255,0.8)' }}>Weddings & groomsmen · Executive · Evening · From KES 18,500</div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 26, color: 'rgba(255,255,255,0.75)' }}>
          <span>Ol Kalou Town, Nyandarua County, Kenya</span>
          <span style={{ color: '#FF8A3D' }}>Book a fitting online</span>
        </div>
      </div>
    ),
    size,
  );
}
