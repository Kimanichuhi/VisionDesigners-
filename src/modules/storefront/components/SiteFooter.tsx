import Link from 'next/link';
import { Lock, Mail, Phone } from 'lucide-react';
import { telHref, type ContactContent } from '@/modules/content';
import { VdLogo } from '@/shared/components/VdLogo';
import { InstallAppButton } from './InstallAppButton';

const link = 'block text-white/80 hover:text-white';

export function SiteFooter({ contact }: { contact: ContactContent }) {
  return (
    <footer className="bg-jungle text-white mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div>
          <div className="flex items-center gap-2.5 mb-3">
            <VdLogo variant="light" className="w-10 h-10" />
            <div>
              <div className="font-bold uppercase tracking-wider">Vision Designers</div>
              <div className="text-[10px] text-white/75 uppercase tracking-widest">Ol Kalou, Nyandarua</div>
            </div>
          </div>
          <p className="text-xs text-white/80 leading-relaxed">Bespoke menswear tailored from scratch with precision measurements and enduring elegance.</p>
        </div>
        <div className="space-y-2 text-xs">
          <div className="font-bold uppercase tracking-wider text-orangebrand mb-2">Explore</div>
          <Link href="/collections" className={link}>Collections</Link>
          <Link href="/gallery" className={link}>Gallery (12 Designs)</Link>
          <Link href="/track" className={link}>Track My Suit</Link>
          <Link href="/weddings" className={link}>Weddings &amp; Groomsmen</Link>
          <Link href="/journal" className={link}>Style Journal</Link>
        </div>
        <div className="space-y-2 text-xs">
          <div className="font-bold uppercase tracking-wider text-orangebrand mb-2">Client Care</div>
          <Link href="/services" className={link}>Services &amp; Pricing</Link>
          <Link href="/process" className={link}>Measurement Guide</Link>
          <Link href="/faq" className={link}>Testimonials &amp; FAQ</Link>
          <InstallAppButton className={link}>Install App (PWA)</InstallAppButton>
        </div>
        <div className="space-y-2 text-xs">
          <div className="font-bold uppercase tracking-wider text-orangebrand mb-2">Portal Access</div>
          <p className="text-white/80">{contact.addressLines[0]}</p>
          <a href={telHref(contact.phoneDisplay)} className={`${link} inline-flex items-center gap-1.5`}>
            <Phone className="w-3.5 h-3.5" aria-hidden /> {contact.phoneDisplay}
          </a>
          <a href={`mailto:${contact.email}`} className={`${link} inline-flex items-center gap-1.5`}>
            <Mail className="w-3.5 h-3.5" aria-hidden /> {contact.email}
          </a>
          <Link href="/login" className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-orangebrand hover:bg-orangebrand-dark text-white text-[11px] font-bold uppercase tracking-wider">
            <Lock className="w-3.5 h-3.5" /> Staff &amp; Client Portal
          </Link>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-[11px] text-white/65">© {new Date().getFullYear()} Vision Designers • Ol Kalou, Nyandarua. All rights reserved.</div>
    </footer>
  );
}
