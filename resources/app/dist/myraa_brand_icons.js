(function () {
  'use strict';
  /**
   * MYRAA Brand & UI Icon Registry (zero dependencies, zero emojis).
   * - Official-geometry simplified monochrome/color brand marks for real AI
   *   providers, connectors, and developer platforms.
   * - Lucide-aligned 1.75px stroke UI icons for consistent optical weight.
   * - Semantic status pill & dot helpers pairing color with readable text.
   */

  var BRANDS = {
    gemini: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 1.5c.4 5.5 4.9 10 10.5 10.5-5.6.5-10.1 5-10.5 10.5-.4-5.5-4.9-10-10.5-10.5C7.1 11.5 11.6 7 12 1.5Z"/></svg>',
    google: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M21.35 12.2c0-.7-.06-1.4-.18-2.05H12v3.9h5.25a4.5 4.5 0 0 1-1.95 2.95v2.45h3.15c1.85-1.7 2.9-4.2 2.9-7.25Z" fill="#4285F4"/><path d="M12 21.7c2.63 0 4.84-.87 6.45-2.35l-3.15-2.45c-.87.58-1.99.93-3.3.93-2.54 0-4.69-1.71-5.46-4.02H3.29v2.53A9.7 9.7 0 0 0 12 21.7Z" fill="#34A853"/><path d="M6.54 13.81a5.8 5.8 0 0 1 0-3.62V7.66H3.29a9.7 9.7 0 0 0 0 8.68l3.25-2.53Z" fill="#FBBC05"/><path d="M12 6.17c1.43 0 2.71.49 3.72 1.46l2.79-2.79C16.83 3.27 14.63 2.3 12 2.3a9.7 9.7 0 0 0-8.71 5.36l3.25 2.53C7.31 7.88 9.46 6.17 12 6.17Z" fill="#EA4335"/></svg>',
    openai: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.8a4.7 4.7 0 0 1 4.1 2.4 4.7 4.7 0 0 1 4.6 5.9 4.7 4.7 0 0 1-1.6 6.9 4.7 4.7 0 0 1-7.1 3.2 4.7 4.7 0 0 1-7.1-3.2 4.7 4.7 0 0 1-1.6-6.9 4.7 4.7 0 0 1 4.6-5.9A4.7 4.7 0 0 1 12 2.8Z"/><polygon points="12 8.2 15.3 10.1 15.3 13.9 12 15.8 8.7 13.9 8.7 10.1"/></svg>',
    anthropic: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.8 4h2.8l5.4 16h-2.9l-1.1-3.4h-5.3L11.6 20H8.8l5-16Zm1.4 3.7L13.5 14h3.5l-1.8-6.3ZM7.6 4h2.7L14 14.7 11.4 16 8.9 8.3 6.3 16l-1.1 4H2L7.6 4Z"/></svg>',
    claude: '<svg viewBox="0 0 24 24" fill="#D97757" aria-hidden="true"><path d="M12 2.5 13.4 9l5.8-3.4-3.4 5.8 6.7 1.4-6.7 1.4 3.4 5.8-5.8-3.4L12 22.5l-1.4-5.9-5.8 3.4 3.4-5.8-6.7-1.4 6.7-1.4-3.4-5.8L10.6 9 12 2.5Z"/></svg>',
    deepseek: '<svg viewBox="0 0 24 24" fill="none" stroke="#4D6BFE" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M8.5 13.5c1.2 1.8 5.8 1.8 7 0"/><circle cx="9.5" cy="10" r="1" fill="#4D6BFE"/><circle cx="14.5" cy="10" r="1" fill="#4D6BFE"/></svg>',
    groq: '<svg viewBox="0 0 24 24" fill="none" stroke="#F55036" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v9M15.5 12H12"/></svg>',
    ollama: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="12" cy="14" rx="5.8" ry="6.2"/><path d="M8.5 9.2 7.5 4.2l3 2.5M15.5 9.2l1-5-3 2.5"/><circle cx="10" cy="13" r=".9" fill="currentColor"/><circle cx="14" cy="13" r=".9" fill="currentColor"/><path d="M10.5 16c.8.6 2.2.6 3 0"/></svg>',
    mistral: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="3" y="4" width="3.6" height="3.6" fill="#FFD700"/><rect x="17.4" y="4" width="3.6" height="3.6" fill="#FFD700"/><rect x="3" y="8.2" width="7.2" height="3.6" fill="#FFAF00"/><rect x="13.8" y="8.2" width="7.2" height="3.6" fill="#FFAF00"/><rect x="3" y="12.4" width="18" height="3.6" fill="#FF8205"/><rect x="3" y="16.6" width="3.6" height="3.6" fill="#E10500"/><rect x="10.2" y="16.6" width="3.6" height="3.6" fill="#E10500"/><rect x="17.4" y="16.6" width="3.6" height="3.6" fill="#E10500"/></svg>',
    openrouter: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="5.5" cy="12" r="2.2"/><circle cx="18.5" cy="6.5" r="2.2"/><circle cx="18.5" cy="17.5" r="2.2"/><path d="M7.6 11.1 16.4 7.4M7.6 12.9l8.8 3.7"/></svg>',
    github: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.9 1.52 2.34 1.08 2.91.83.09-.65.35-1.08.63-1.33-2.22-.25-4.56-1.11-4.56-4.95 0-1.09.39-1.99 1.03-2.69-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.03a9.6 9.6 0 0 1 5 0c1.91-1.3 2.75-1.03 2.75-1.03.55 1.38.2 2.4.1 2.65.64.7 1.03 1.6 1.03 2.69 0 3.85-2.34 4.7-4.57 4.94.36.31.68.92.68 1.85v2.75c0 .27.18.58.69.48A10 10 0 0 0 12 2Z"/></svg>',
    microsoft: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="8.5" height="8.5" fill="#F25022"/><rect x="12.5" y="3" width="8.5" height="8.5" fill="#7FBA00"/><rect x="3" y="12.5" width="8.5" height="8.5" fill="#00A4EF"/><rect x="12.5" y="12.5" width="8.5" height="8.5" fill="#FFB900"/></svg>',
    windows: '<svg viewBox="0 0 24 24" fill="#00ADEF" aria-hidden="true"><path d="M3 5.5 10.6 4.4v7.1H3V5.5Zm8.5-1.2L21 3v8.5h-9.5V4.3ZM3 12.5h7.6v7.1L3 18.5v-6Zm8.5 0H21V21l-9.5-1.3v-7.2Z"/></svg>',
    excel: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3" fill="#217346"/><path d="M8.5 8 12 12l3.5-4M15.5 16 12 12l-3.5 4" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>',
    word: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3" fill="#185ABD"/><path d="M7.2 8.2 9 15.8l3-6.2 3 6.2 1.8-7.6" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>',
    powerpoint: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3" fill="#D24726"/><path d="M9.5 16V8h3a2.6 2.6 0 0 1 0 5.2H9.5" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>',
    outlook: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3" fill="#0F6CBD"/><path d="m4 7 8 6 8-6" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>',
    slack: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 14a1.8 1.8 0 1 1-1.8-1.8h1.8V14Zm.9 0a1.8 1.8 0 1 1 3.6 0v4.5a1.8 1.8 0 1 1-3.6 0V14Z" fill="#E01E5A"/><path d="M9.2 6.5a1.8 1.8 0 1 1 1.8-1.8v1.8H9.2Zm0 .9a1.8 1.8 0 1 1 0 3.6H4.7a1.8 1.8 0 1 1 0-3.6h4.5Z" fill="#36C5F0"/><path d="M17.5 10a1.8 1.8 0 1 1 1.8 1.8h-1.8V10Zm-.9 0a1.8 1.8 0 1 1-3.6 0V5.5a1.8 1.8 0 1 1 3.6 0V10Z" fill="#2EB67D"/><path d="M14.8 17.5a1.8 1.8 0 1 1-1.8 1.8v-1.8h1.8Zm0-.9a1.8 1.8 0 1 1 0-3.6h4.5a1.8 1.8 0 1 1 0 3.6h-4.5Z" fill="#ECB22E"/></svg>',
    notion: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 4.8 16.4 3l3.2 2v13.6L8 21l-3-2V4.8Zm2.8 3.1v8.7l2.2-.3v-5.7l4.2 5.2 2.2-.3V6.9l-2.2.2v5.3L10 7.6l-2.2.3Z"/></svg>',
    figma: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 3h3.5v6H8.5a3 3 0 0 1 0-6Z" fill="#F24E1E"/><path d="M12 3h3.5a3 3 0 0 1 0 6H12V3Z" fill="#FF7262"/><path d="M12 12a3 3 0 1 1 6 0 3 3 0 0 1-6 0Z" fill="#1ABCFE"/><path d="M8.5 9H12v6H8.5a3 3 0 0 1 0-6Z" fill="#A259FF"/><path d="M8.5 15H12v3a3 3 0 1 1-3.5-3Z" fill="#0ACF83"/></svg>',
    linear: '<svg viewBox="0 0 24 24" fill="#5E6AD2" aria-hidden="true"><path d="M4.2 13.4a8.2 8.2 0 0 0 6.4 6.4l-6.4-6.4ZM3.6 10.7l9.7 9.7c.7-.2 1.4-.4 2-.8L4.4 8.7c-.4.6-.6 1.3-.8 2ZM5.6 6.8l11.6 11.6c.5-.4 1-.9 1.4-1.4L7 5.4c-.5.4-1 .9-1.4 1.4ZM9 4.2l10.8 10.8c.5-2.6-.2-5.4-2.2-7.4A8.1 8.1 0 0 0 9 4.2Z"/></svg>',
    docker: '<svg viewBox="0 0 24 24" fill="#2496ED" aria-hidden="true"><path d="M13 6h2.2v2.2H13V6Zm-3 0h2.2v2.2H10V6Zm-3 0h2.2v2.2H7V6Zm6 3h2.2v2.2H13V9Zm-3 0h2.2v2.2H10V9Zm-3 0h2.2v2.2H7V9Zm-3 0h2.2v2.2H4V9Zm15.4 2.4c-.5-.4-1.4-.5-2.1-.3-.2-.8-.7-1.5-1.4-1.9l-.3-.2-.2.3c-.4.6-.5 1.7-.1 2.4-.3.2-.9.4-1.6.4H2.7l-.1.4c-.3 1.7.1 3.7 1.2 5 1.1 1.4 2.9 2.1 5.2 2.1 4.6 0 8.1-2.2 9.7-6.3.7 0 2.1 0 2.8-1.4l.1-.3-.2-.2Z"/></svg>',
    gmail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5" fill="none" stroke="#EA4335" stroke-width="1.8"/><path d="m3.5 7 8.5 6.2L20.5 7" fill="none" stroke="#EA4335" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    drive: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 4h7l5.5 9.5h-7L8.5 4Z" fill="#FBBC05"/><path d="M3 13.5 8.5 4l3.5 6-5.5 9.5L3 13.5Z" fill="#34A853"/><path d="M6.5 19.5 10 13.5h11l-3.5 6h-11Z" fill="#4285F4"/></svg>',
    maps: '<svg viewBox="0 0 24 24" fill="none" stroke="#34A853" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z"/><circle cx="12" cy="10" r="2.6" fill="#EA4335" stroke="none"/></svg>',
    vscode: '<svg viewBox="0 0 24 24" fill="#007ACC" aria-hidden="true"><path d="M17.2 2.4 9.1 10 4.8 6.7 3 7.9v8.2l1.8 1.2L9.1 14l8.1 7.6 3.8-1.8V4.2l-3.8-1.8Zm0 4.7v9.8l-5.2-4.9 5.2-4.9Z"/></svg>',
    chrome: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#4285F4"/><path d="M12 3a9 9 0 0 1 7.8 4.5H12a4.5 4.5 0 0 0-4 2.4L4.2 7.5A9 9 0 0 1 12 3Z" fill="#EA4335"/><path d="M4.2 7.5 8 10a4.5 4.5 0 0 0 4 6.5l-3.8 4A9 9 0 0 1 4.2 7.5Z" fill="#34A853"/><path d="M12 16.5a4.5 4.5 0 0 0 3.9-6.7l3.9-2.3A9 9 0 0 1 8.2 20.5l3.8-4Z" fill="#FBBC05"/><circle cx="12" cy="12" r="3.2" fill="#4285F4" stroke="#fff" stroke-width="1.3"/></svg>',
    mcp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 16 14 8a3 3 0 1 1 4.2 4.2L12 18.5"/><path d="M9.5 19.5 16 13"/><circle cx="5.5" cy="17.5" r="2"/><path d="m18.5 5.5 1.5-1.5"/></svg>',
    vercel: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 4 21 19.5H3L12 4Z"/></svg>',
    cloudflare: '<svg viewBox="0 0 24 24" fill="#F38020" aria-hidden="true"><path d="M17.2 17H6.5a3.5 3.5 0 0 1-.4-7A5 5 0 0 1 15.8 9a4 4 0 0 1 4.2 4c0 2.2-1.3 4-2.8 4Z"/></svg>',
    supabase: '<svg viewBox="0 0 24 24" fill="#3ECF8E" aria-hidden="true"><path d="M13.5 3 5 13.5h6.5L10.5 21 19 10.5h-6.5L13.5 3Z"/></svg>',
    firebase: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 18 7.6 5.5c.1-.6.9-.7 1.2-.2l2.5 4.8L16.2 4c.4-.5 1.2-.2 1.2.4L18.5 18 12 21.5 5.5 18Z" fill="#FFA000"/><path d="m5.5 18 6.5-7.9 6.5 7.9L12 21.5 5.5 18Z" fill="#FFCA28"/></svg>',
    discord: '<svg viewBox="0 0 24 24" fill="#5865F2" aria-hidden="true"><path d="M19.5 6.2a16 16 0 0 0-4-1.2l-.5 1a14 14 0 0 0-6 0l-.5-1a16 16 0 0 0-4 1.2C2 9.8 1.5 13.3 1.8 16.8A16 16 0 0 0 6.7 19l1-1.6a10 10 0 0 1-1.6-.8l.4-.3a11.5 11.5 0 0 0 11 0l.4.3c-.5.3-1 .6-1.6.8l1 1.6a16 16 0 0 0 4.9-2.2c.4-4-.6-7.5-2.7-10.6ZM8.8 14.5c-1 0-1.7-.9-1.7-2s.8-2 1.7-2c1 0 1.8.9 1.7 2 0 1.1-.8 2-1.7 2Zm6.4 0c-1 0-1.7-.9-1.7-2s.8-2 1.7-2c1 0 1.8.9 1.7 2 0 1.1-.7 2-1.7 2Z"/></svg>',
    wikipedia: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 6 4.2 12L12 7.5 16.8 18 21 6"/><path d="M2 6h2.6M10.4 6h3.2M19.4 6H22"/></svg>',
    hackernews: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3" fill="#FF6600"/><path d="m8 7 4 6 4-6M12 13v5" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>',
    dictionary: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/><path d="M9 7h7M9 11h5"/></svg>',
    exchange: '<svg viewBox="0 0 24 24" fill="none" stroke="#34d399" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 16V4m0 0L3 8m4-4 4 4"/><path d="M17 8v12m0 0 4-4m-4 4-4-4"/></svg>',
    crypto: '<svg viewBox="0 0 24 24" fill="none" stroke="#F59E0B" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 8h3.7a2 2 0 0 1 0 4H9.5Zm0 4h4.2a2 2 0 0 1 0 4H9.5Z"/><path d="M11 6.5V8M13 6.5V8M11 16v1.5M13 16v1.5"/></svg>'
  };

  var UI = {
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/></svg>',
    activity: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>',
    cpu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3"/></svg>',
    hardDrive: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="22" y1="12" x2="2" y2="12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11Z"/><line x1="6" y1="16" x2="6.01" y2="16"/><line x1="10" y1="16" x2="10.01" y2="16"/></svg>',
    plug: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"/></svg>',
    sparkles: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/></svg>',
    monitor: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3"/></svg>',
    database: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/></svg>',
    terminal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>',
    bolt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
    layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
    chevronDown: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    chevronUp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
    alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4M12 17h.01"/></svg>',
    command: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 3a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3H6a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3V6a3 3 0 0 0-3-3 3 3 0 0 0-3 3 3 3 0 0 0 3 3h12a3 3 0 0 0 3-3 3 3 0 0 0-3-3Z"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
    refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>'
  };

  function sizeWrap(svg, size, cls) {
    var s = size || 16;
    return '<span class="myraa-ico' + (cls ? ' ' + cls : '') + '" style="width:' + s + 'px;height:' + s + 'px;display:inline-flex;align-items:center;justify-content:center;flex:none;line-height:0;">'
      + svg.replace('<svg ', '<svg width="' + s + '" height="' + s + '" ')
      + '</span>';
  }

  function matchBrand(name) {
    var k = String(name || '').toLowerCase();
    var map = [
      ['gemini', 'gemini'], ['google workspace', 'google'], ['gmail', 'gmail'],
      ['drive', 'drive'], ['maps', 'maps'], ['google', 'google'],
      ['openai', 'openai'], ['gpt', 'openai'], ['chatgpt', 'openai'],
      ['claude', 'claude'], ['anthropic', 'anthropic'],
      ['deepseek', 'deepseek'], ['groq', 'groq'], ['ollama', 'ollama'],
      ['mistral', 'mistral'], ['openrouter', 'openrouter'],
      ['github', 'github'], ['excel', 'excel'], ['word', 'word'],
      ['powerpoint', 'powerpoint'], ['outlook', 'outlook'], ['microsoft', 'microsoft'],
      ['azure', 'microsoft'], ['windows', 'windows'], ['win32', 'windows'],
      ['slack', 'slack'], ['notion', 'notion'], ['figma', 'figma'],
      ['linear', 'linear'], ['docker', 'docker'], ['vscode', 'vscode'],
      ['vs code', 'vscode'], ['chrome', 'chrome'], ['browser', 'chrome'],
      ['playwright', 'chrome'], ['mcp', 'mcp'], ['vercel', 'vercel'],
      ['cloudflare', 'cloudflare'], ['supabase', 'supabase'],
      ['firebase', 'firebase'], ['discord', 'discord'],
      ['wikipedia', 'wikipedia'], ['wiki', 'wikipedia'],
      ['hacker news', 'hackernews'], ['hackernews', 'hackernews'], ['ycombinator', 'hackernews'],
      ['dictionary', 'dictionary'], ['exchange', 'exchange'], ['currency', 'exchange'], ['forex', 'exchange'],
      ['crypto', 'crypto'], ['bitcoin', 'crypto'], ['coingecko', 'crypto']
    ];
    for (var i = 0; i < map.length; i++) {
      if (k.indexOf(map[i][0]) !== -1) return BRANDS[map[i][1]];
    }
    return null;
  }

  function statusTone(status) {
    var s = String(status || '').toUpperCase();
    if (s === 'READY' || s === 'OK' || s === 'ACTIVE' || s === 'CONNECTED' || s === 'CONFIGURED' || s === 'HEALTHY' || s === 'ONLINE') return 'ok';
    if (s.indexOf('NEED') !== -1 || s.indexOf('WAIT') !== -1 || s === 'DEGRADED' || s === 'WARNING' || s === 'PAUSED') return 'warn';
    if (s === 'ERROR' || s === 'FAILED' || s === 'BROKEN' || s === 'OFFLINE') return 'err';
    return 'muted';
  }

  window.MyraaIcons = {
    brand: function (name, size, fallbackUi) {
      var svg = BRANDS[String(name || '').toLowerCase()] || matchBrand(name) || UI[fallbackUi || 'plug'] || UI.plug;
      return sizeWrap(svg, size || 16, 'myraa-brand-ico');
    },
    ui: function (name, size, cls) {
      var svg = UI[name] || UI.activity;
      return sizeWrap(svg, size || 15, cls);
    },
    statusTone: statusTone,
    statusBadge: function (status, label) {
      var text = label || status || 'UNKNOWN';
      var tone = statusTone(status);
      return '<span class="myraa-status-pill is-' + tone + '"><span class="myraa-status-dot"></span>'
        + String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        + '</span>';
    }
  };
})();
