const api = process.env.SADA_API_URL || 'http://127.0.0.1:8000';

export default {
  reactStrictMode: true,
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${api}/api/:path*` }];
  },
};
