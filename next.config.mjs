/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  agentRules: false,
  /* 允许用 127.0.0.1 打开 dev 站点（否则 dev 资源会被视为跨源而拦掉，客户端不水合） */
  allowedDevOrigins: ['127.0.0.1', 'localhost']
};

export default nextConfig;
