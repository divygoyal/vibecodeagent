import type { Metadata } from 'next';
import { ConnectAiClient } from '@/components/connect-ai/ConnectAiClient';
import { mcpEnabled, publicMcpUrl, resourceUrl } from '@/lib/mcp/config';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Connect AI' };

/**
 * Connect AI (DESIGN 5.13): MCP setup, connected apps, API keys and usage. The address is this server's own endpoint
 * (the apps and keys listed here belong to it); on a developer's localhost the page also names the live one.
 */
export default function ConnectAiPage() {
    return <ConnectAiClient endpoint={resourceUrl()} liveEndpoint={publicMcpUrl()} enabled={mcpEnabled()} />;
}
