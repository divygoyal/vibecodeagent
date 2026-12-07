'use client';

import { AlertTriangle, CheckCircle2, Info, Loader2, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Toaster as Sonner } from 'sonner';

import { useIsMobile } from '@/lib/useIsMobile';

export { toast } from 'sonner';

/** True while a modal dialog is open (Radix marks it role="dialog"). Toasts then move to the top so they never sit on its buttons. */
function useDialogOpen(): boolean {
    const [open, setOpen] = useState(false);
    useEffect(() => {
        const check = () => setOpen(Boolean(document.querySelector('[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]')));
        check();
        const obs = new MutationObserver(check);
        obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-state'] });
        return () => obs.disconnect();
    }, []);
    return open;
}

/**
 * App toasts (DESIGN 3.16): bottom-right on desktop, top-center on mobile,
 * max 3, 4s (errors and toasts with actions: pass duration 8000). In the
 * dashboard editor they sit bottom-center, clear of the palette and the properties panel. While a dialog is open
 * they move to top-center (round 9 review, item 16): a toast never covers a dialog's buttons.
 * Mounted once in app/providers.tsx. Styling lives in globals.css (.tc-toast).
 */
export function Toaster() {
    const isMobile = useIsMobile();
    const inEditor = /^\/dashboard\/dashboards\/[^/]+\/edit$/.test(usePathname() ?? '');
    const dialogOpen = useDialogOpen();
    return (
        <Sonner
            position={isMobile || dialogOpen ? 'top-center' : inEditor ? 'bottom-center' : 'bottom-right'}
            // Tight to the top while a dialog is open: its title row starts about 67px down, so the toast clears it.
            offset={dialogOpen && !isMobile ? 6 : undefined}
            visibleToasts={3}
            gap={8}
            duration={4000}
            closeButton={false}
            // The icons take their colour from the toast (globals.css, .tc-toast: lime, amber to warn, coral on a failure).
            icons={{
                success: <CheckCircle2 aria-hidden size={17} strokeWidth={2} />,
                warning: <AlertTriangle aria-hidden size={17} strokeWidth={2} />,
                error: <XCircle aria-hidden size={17} strokeWidth={2} />,
                info: <Info aria-hidden size={17} strokeWidth={2} />,
                loading: <Loader2 aria-hidden size={17} strokeWidth={2} className="animate-spin" />,
            }}
            toastOptions={{
                unstyled: true,
                classNames: {
                    toast: 'tc-toast',
                    title: 'text-body-sm font-bold',
                    description: 'text-body-sm',
                    // On the ink slab: a glass pill with the lime word, and a quiet second button.
                    actionButton: 'ml-auto h-7 shrink-0 rounded-full bg-white/10 px-3 text-[12.5px] font-bold text-[#c8f169] hover:bg-white/15',
                    cancelButton: 'h-7 shrink-0 rounded-full px-2.5 text-[12.5px] font-semibold text-[#b9bcc6] hover:bg-white/10',
                },
            }}
        />
    );
}
