/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "s4.anilist.co" },
      { protocol: "https", hostname: "**.anilist.co" },
      { protocol: "https", hostname: "image.tmdb.org" },
      { protocol: "https", hostname: "**.cloudfront.net" },
    ],
    unoptimized: true,
  },
  async headers() {
    const frameHosts = [
      "https://autoembed.co", "https://player.autoembed.app",
      "https://player.embed-api.stream",
      "https://multiembed.mov",
      "https://www.2embed.cc", "https://www.2embed.skin", "https://www.2embed.online",
      "https://hnembed.cc", "https://hnembed.net",
      "https://primesrc.me",
      "https://frembed.bond",
      "https://vsembed.ru", "https://vsembed.su",
      "https://vidsrc.to", "https://vidsrc.xyz",
      "https://megaplay.buzz", "https://*.megaplay.buzz",
      "https://animepahe.si", "https://animepahe.ru",
      "https://*.disqus.com", "https://disqus.com",
      "https://anilist.co",
    ].join(" ");

    const connectSrc = [
      "'self'",
      "https://graphql.anilist.co",
      "https://anilist.co",
      "https://api.themoviedb.org",
      "https://aniwatch-api.vercel.app",
      "https://api-hianime.xyz",
      "https://*.disqus.com",
      "https://disqus.com",
    ].join(" ");

    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.disqus.com https://disqus.com",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://*.disqus.com",
              "font-src 'self' https://fonts.gstatic.com",
              "img-src 'self' data: https: blob:",
              "media-src 'self' https: blob:",
              `frame-src ${frameHosts}`,
              `connect-src ${connectSrc}`,
            ].join("; "),
          },
        ],
      },
      {
        source: "/api/:path*",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "Access-Control-Allow-Methods", value: "GET,OPTIONS" },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
