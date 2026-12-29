import { Clock, MapPin, MessageCircle } from 'lucide-react';
import { EnquiryForm } from '@/modules/enquiries';
import { whatsappUrl } from '@/modules/notifications';
import { ModuleErrorBoundary } from '@/shared/components/ModuleErrorBoundary';
import { SectionHeading } from '@/shared/components/ui/SectionHeading';
import { mapsEmbedUrl, mapsUrl, telHref, type ContactContent } from '@/modules/content';

export function ContactPage({ contact }: { contact: ContactContent }) {
  return (
    <section className="py-12 max-w-5xl mx-auto px-4 sm:px-6">
      <SectionHeading eyebrow="Get in Touch" title="Visit Ol Kalou Atelier" />
      <div className="grid md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white border border-slate-200 rounded-3xl p-6 soft-card-shadow">
          <MapPin className="w-6 h-6 text-orangebrand mb-3" />
          <h3 className="font-bold text-jungle mb-1">Location</h3>
          <p className="text-xs text-slateink">
            {contact.addressLines[0]}
            <br />
            {contact.addressLines[1]}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-3xl p-6 soft-card-shadow">
          <Clock className="w-6 h-6 text-orangebrand mb-3" />
          <h3 className="font-bold text-jungle mb-1">Opening Hours</h3>
          <p className="text-xs text-slateink">
            {contact.hours[0]}
            <br />
            {contact.hours[1]}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-3xl p-6 soft-card-shadow">
          <MessageCircle className="w-6 h-6 text-jungle mb-3" />
          <h3 className="font-bold text-jungle mb-1">Call &amp; WhatsApp</h3>
          <p className="text-xs text-slateink mb-3">
            <a href={telHref(contact.phoneDisplay)} className="hover:text-jungle font-semibold">{contact.phoneDisplay}</a>
            <br />
            <a href={`mailto:${contact.email}`} className="hover:text-jungle">{contact.email}</a>
          </p>
          <div className="flex flex-wrap gap-2">
            <a href={whatsappUrl(contact.whatsapp)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-jungle text-white text-[11px] font-bold uppercase">WhatsApp</a>
            {contact.instagram && (
              <a href={contact.instagram} target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-3 py-2 rounded-full bg-mist text-ink text-[11px] font-bold">Instagram</a>
            )}
            {contact.tiktok && (
              <a href={contact.tiktok} target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-3 py-2 rounded-full bg-mist text-ink text-[11px] font-bold">TikTok</a>
            )}
            {contact.facebook && (
              <a href={contact.facebook} target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-3 py-2 rounded-full bg-mist text-ink text-[11px] font-bold">Facebook</a>
            )}
          </div>
        </div>
      </div>
      <div className="mb-8">
        <ModuleErrorBoundary name="Contact form" feature="enquiries">
          <EnquiryForm />
        </ModuleErrorBoundary>
      </div>
      <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden soft-card-shadow">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-jungle text-sm">Find Us in Ol Kalou Town</h3>
            <p className="text-[11px] text-slateink">Nyandarua County, Kenya</p>
          </div>
          <a href={mapsUrl(contact)} target="_blank" rel="noopener noreferrer" className="px-4 py-1.5 rounded-full bg-orangebrand-soft text-orangebrand text-[11px] font-bold uppercase">Open in Maps</a>
        </div>
        <iframe title="Vision Designers Ol Kalou Location Map" src={mapsEmbedUrl(contact)} className="w-full h-72 sm:h-80 border-0" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
      </div>
    </section>
  );
}
