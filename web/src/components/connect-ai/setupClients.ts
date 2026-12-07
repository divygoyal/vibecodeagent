/** Per-client setup instructions (MCP.md section 10), parameterised by the server URL. */

export interface SetupSnippet {
    label: string;
    code: string;
}

export interface SetupClient {
    id: 'chatgpt' | 'claude' | 'claude-desktop' | 'claude-code' | 'cursor' | 'vscode' | 'gemini-cli' | 'other';
    name: string;
    steps: string[];
    snippets: (url: string) => SetupSnippet[];
    note?: string;
}

export const SETUP_CLIENTS: SetupClient[] = [
    {
        id: 'chatgpt',
        name: 'ChatGPT',
        steps: [
            'On chatgpt.com open Plugins (chatgpt.com/plugins), press + and choose "Add custom MCP server". In older versions it is under Settings > Apps > Create.',
            'Name it TrafficClaw, paste the server URL, choose OAuth and confirm ("Create as a plugin"). Leave the client settings on automatic.',
            'Install it, then sign in with Google in the TrafficClaw window, choose which sites to share and click Allow.',
            'In a new chat type @, pick TrafficClaw and ask a question.',
        ],
        snippets: (url) => [{ label: 'Server URL', code: url }],
        note: 'ChatGPT adds custom servers on the web. OpenAI documents it for Pro, Business, Enterprise and Edu; in a workspace an admin or owner adds it.',
    },
    {
        id: 'claude',
        name: 'Claude.ai',
        steps: [
            'Open Customize > Connectors (in older versions: Settings > Connectors), press + and choose "Add custom connector".',
            'Paste the server URL and click Add. Leave the sign-in method on "Claude\'s OAuth client"; "Automatic registration" works too.',
            'Click Connect. Sign in with Google in the TrafficClaw window, choose which sites to share and click Allow.',
            'In a chat, open + > Connectors and make sure TrafficClaw is on.',
        ],
        snippets: (url) => [{ label: 'Server URL', code: url }],
        note: 'Free plans can add one custom connector. Team and Enterprise: an Owner adds it under Organization settings > Connectors, then each member connects their own Google account.',
    },
    {
        id: 'claude-desktop',
        name: 'Claude Desktop',
        steps: [
            'Connectors belong to your Claude account, so there is nothing to install in Claude Desktop.',
            'Add TrafficClaw on claude.ai (see the Claude.ai tab), then restart Claude Desktop.',
            'Turn TrafficClaw on from the + > Connectors menu in a chat.',
        ],
        snippets: (url) => [{ label: 'Server URL', code: url }],
    },
    {
        id: 'claude-code',
        name: 'Claude Code',
        steps: [
            'Run the command below in your terminal. It adds the server to the current project; add --scope user to use it in every project.',
            'Inside Claude Code run /mcp, choose trafficclaw and sign in in the browser.',
            'On a remote machine run claude mcp login trafficclaw --no-browser, open the link it prints and paste back the address you end on.',
        ],
        snippets: (url) => [
            { label: 'Add the server', code: `claude mcp add --transport http trafficclaw ${url}` },
            { label: 'Project .mcp.json', code: JSON.stringify({ mcpServers: { trafficclaw: { type: 'http', url } } }, null, 2) },
            { label: 'With an API key instead of OAuth', code: `claude mcp add --transport http trafficclaw ${url} --header "Authorization: Bearer tcak_YOUR_KEY"` },
        ],
    },
    {
        id: 'cursor',
        name: 'Cursor',
        steps: [
            'Add TrafficClaw to ~/.cursor/mcp.json (or .cursor/mcp.json in a project), as below.',
            'Save and restart Cursor. When it asks you to sign in, do it in the browser, choose which sites to share and click Allow.',
        ],
        snippets: (url) => [
            { label: 'mcp.json', code: JSON.stringify({ mcpServers: { trafficclaw: { url } } }, null, 2) },
            { label: 'With an API key', code: JSON.stringify({ mcpServers: { trafficclaw: { url, headers: { Authorization: 'Bearer ${env:TRAFFICCLAW_KEY}' } } } }, null, 2) },
        ],
    },
    {
        id: 'vscode',
        name: 'VS Code',
        steps: [
            'Command Palette > MCP: Add Server > HTTP, paste the server URL and name it trafficclaw. Or add .vscode/mcp.json as below.',
            'Sign in when VS Code asks, choose which sites to share and click Allow. Then ask in Copilot Chat.',
        ],
        snippets: (url) => [
            { label: '.vscode/mcp.json', code: JSON.stringify({ servers: { trafficclaw: { type: 'http', url } } }, null, 2) },
            {
                label: 'With an API key',
                code: JSON.stringify({
                    inputs: [{ type: 'promptString', id: 'trafficclaw-key', description: 'TrafficClaw API key', password: true }],
                    servers: { trafficclaw: { type: 'http', url, headers: { Authorization: 'Bearer ${input:trafficclaw-key}' } } },
                }, null, 2),
            },
        ],
    },
    {
        id: 'gemini-cli',
        name: 'Gemini CLI',
        steps: [
            'Add TrafficClaw to ~/.gemini/settings.json (or .gemini/settings.json in a project), as below.',
            'Restart Gemini CLI and run /mcp auth trafficclaw. Sign in with Google in the browser, choose which sites to share and click Allow.',
        ],
        snippets: (url) => [{ label: 'settings.json', code: JSON.stringify({ mcpServers: { trafficclaw: { httpUrl: url, oauth: { enabled: true } } } }, null, 2) }],
    },
    {
        id: 'other',
        name: 'Other',
        steps: [
            'Any MCP client that speaks Streamable HTTP: use the server URL and sign in with OAuth when asked.',
            'Clients without OAuth: create an API key in Connect AI (in your dashboard) and send it as "Authorization: Bearer tcak_…".',
            'Clients that only speak stdio can use the mcp-remote bridge.',
        ],
        snippets: (url) => [
            { label: 'Server URL', code: url },
            { label: 'stdio bridge', code: `npx -y mcp-remote ${url}` },
        ],
    },
];

export const EXAMPLE_PROMPTS = [
    'Compare all my sites over the last 28 days and tell me which one needs attention.',
    'Which of my sites lost the most clicks this week, and why?',
    'Which queries for my main site are on page two of Google and worth improving?',
    'How many people are on my site right now?',
    'What should I fix first?',
];

/** "Try asking", grouped by the job (round 5, audit item 30). Each prompt maps onto one or two of the tools. */
export const PROMPT_GROUPS: { job: string; hint: string; prompts: string[] }[] = [
    {
        job: 'Traffic',
        hint: 'Visitors, sources and pages from Google Analytics',
        prompts: [
            'Compare all my sites over the last 28 days and tell me which one needs attention.',
            'Where do visitors from ChatGPT land on my site?',
            'How many people are on my site right now?',
        ],
    },
    {
        job: 'Search',
        hint: 'Clicks, queries and indexing from Search Console',
        prompts: [
            'Which of my sites lost the most clicks this week, and why?',
            'Which queries for my main site are on page two of Google and worth improving?',
            'Is my newest blog post indexed?',
        ],
    },
    {
        job: 'Weekly digest',
        hint: 'One message to start your week',
        prompts: [
            'Write my weekly digest: what went up, what went down and what to fix first, for every site.',
            'Compare this week with last week for each site in one short table.',
        ],
    },
];
