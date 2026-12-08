const api = process.env.SADA_API_URL || 'http://127.0.0.1:8000';
const isServerExport = process.env.SADA_EXPORT === '1';

const config = isServerExport
  ? { reactStrictMode: true, output: 'export', trailingSlash: true, images: { unoptimized: true } }
  : {
      reactStrictMode: true,
      async rewrites() {
        return [{ source: '/api/:path*', destination: `${api}/api/:path*` }];
      },
    };

export default config;
