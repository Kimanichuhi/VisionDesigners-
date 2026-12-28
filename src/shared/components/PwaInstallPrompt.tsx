'use client';

import { useEffect } from 'react';
import { X } from 'lucide-react';
import { closeIosHelp, dismissInstallBanner, initPwa, pwaStore, requestInstall } from '../lib/pwa';
import { useStore } from '../lib/use-store';
import { VdLogo } from './VdLogo';
import { Modal } from './ui/Modal';

/** Slide-up install banner + "Add to Home Screen" help for iOS. Mounted once in the root layout. */
export function PwaInstallPrompt() {
  const { bannerVisible, iosHelpOpen } = useStore(pwaStore);

  useEffect(() => {
    initPwa();
  }, []);

  return (
    <>
      <div
        className={`fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:w-96 bg-jungle text-white rounded-2xl p-4 shadow-2xl border border-orangebrand transition-transform duration-300 z-[80] flex items-center gap-3 ${bannerVisible ? 'translate-y-0' : 'translate-y-[140%]'}`}
        aria-hidden={!bannerVisible}
      >
        <VdLogo variant="light" className="w-10 h-10 shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="text-xs font-bold uppercase tracking-wider">Install Vision Designers</div>
          <div className="text-[11px] text-white/80">Fast offline access to lookbook &amp; bookings.</div>
        </div>
        <button type="button" onClick={() => void requestInstall()} className="px-3.5 py-2 rounded-full bg-orangebrand text-white text-[11px] font-bold uppercase shrink-0">
          Install
        </button>
        <button type="button" onClick={dismissInstallBanner} className="p-1 text-white/70 hover:text-white" aria-label="Dismiss">
          <X className="w-4 h-4" />
        </button>
      </div>

      <Modal open={iosHelpOpen} onClose={closeIosHelp} label="Install on iPhone or iPad" className="bg-white rounded-3xl max-w-sm w-full p-6 text-center shadow-2xl">
        <VdLogo className="w-12 h-12 mx-auto mb-3 block" />
        <h3 className="text-lg font-bold text-jungle mb-2">Install on iPhone / iPad</h3>
        <p className="text-xs text-slateink leading-relaxed mb-5">
          Tap the <strong>Share</strong> icon in Safari, then choose <strong>Add to Home Screen</strong> to install Vision Designers.
        </p>
        <button type="button" onClick={closeIosHelp} className="px-6 py-2.5 rounded-full bg-jungle text-white text-xs font-bold uppercase">
          Got It
        </button>
      </Modal>
    </>
  );
}
