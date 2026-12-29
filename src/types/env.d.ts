// Typed environment variables. See .env.example for what each one does.
declare namespace NodeJS {
  interface ProcessEnv {
    readonly NODE_ENV: 'development' | 'production' | 'test';

    // Supabase (public: inlined into the browser bundle, protected by Row Level Security)
    readonly NEXT_PUBLIC_SUPABASE_URL?: string;
    readonly NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?: string;
    /** Older name for the publishable key. */
    readonly NEXT_PUBLIC_SUPABASE_ANON_KEY?: string;

    /** The live website address, e.g. https://visiondesigners.co.ke (search engines, link previews, M-Pesa). */
    readonly NEXT_PUBLIC_SITE_URL?: string;

    // Feature flags: comma-separated module names to switch off
    readonly NEXT_PUBLIC_DISABLED_MODULES?: string;

    // Server-only secrets (never prefix these with NEXT_PUBLIC_)
    readonly SUPABASE_SECRET_KEY?: string;
    /** Older name for the secret key. */
    readonly SUPABASE_SERVICE_ROLE_KEY?: string;
    readonly NOTIFICATIONS_WEBHOOK_URL?: string;
    readonly SHOP_NOTIFY_PHONE?: string;
    /** Africa's Talking SMS (username 'sandbox' for testing). */
    readonly AFRICASTALKING_USERNAME?: string;
    readonly AFRICASTALKING_API_KEY?: string;
    /** Approved sender name, e.g. VISIONDSGN (optional). */
    readonly AFRICASTALKING_SENDER_ID?: string;
    /** Vercel Cron sends it as "Authorization: Bearer <CRON_SECRET>". */
    readonly CRON_SECRET?: string;
    readonly MPESA_CALLBACK_TOKEN?: string;
    /** 'production' for real money; anything else uses the Daraja sandbox. */
    readonly MPESA_ENV?: string;
    readonly MPESA_CONSUMER_KEY?: string;
    readonly MPESA_CONSUMER_SECRET?: string;
    /** Paybill / store number used for the STK password. */
    readonly MPESA_SHORTCODE?: string;
    readonly MPESA_PASSKEY?: string;
    /** Buy Goods till number, if payments go to a till instead of a paybill. */
    readonly MPESA_TILL_NUMBER?: string;
  }
}
