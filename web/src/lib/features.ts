/**
 * Product switches.
 *
 * TrafficClaw's AI is its MCP connector (Connect AI: ChatGPT, Claude and other apps read the owner's own numbers).
 * The in-app Ask chat and the Actions pages (the ranked fixes) are switched off. While a switch is off its pages
 * redirect (middleware.ts), and every entry point is hidden: nav items, "Ask AI" buttons, the "fixes waiting" line,
 * the messages meter. The code stays, so turning a switch back on restores the feature whole.
 *
 * Site audit (on-page checks and speed) is not part of Actions: it lives under Search either way.
 * The public Pricing page and checkout are not touched by these switches.
 */
export const FEATURES: { ask: boolean; actions: boolean; plans: boolean } = {
    /** The in-app Ask chat (/dashboard/ask) and every "Ask AI" entry point. */
    ask: false,
    /** The Actions pages (/dashboard/s/<host>/actions) and "what to fix next" on the site overview. */
    actions: false,
    /**
     * Plan in the app's navigation: the side menu, the account menu and the Plan section of Settings. While off,
     * Connect AI takes Plan's place in the side menu and the account menu. /dashboard/plan itself stays reachable,
     * and Settings still links to it for an account that has a paid plan, so it can be seen and cancelled.
     */
    plans: false,
};

/** Where an "ask an AI about this" call to action leads while Ask is off: the connector's page. */
export const CONNECT_AI_HREF = '/dashboard/connect-ai';
