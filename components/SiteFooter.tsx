'use client';

import Link from 'next/link';
import { toast } from '@/lib/toast';

export default function SiteFooter() {
  const login = (e: React.MouseEvent) => {
    e.preventDefault();
    toast('演示站点：该功能暂未接入');
  };

  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer-cols">
          <div>
            <div className="brand-line">
              <span className="logo-mark" style={{ width: 32, height: 32, borderRadius: 0 }}>
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><circle cx="12" cy="12" r="7" /><circle cx="12" cy="12" r="2.3" /><path d="M12 2.6v2.4M12 19v2.4M2.6 12H5M19 12h2.4M5.4 5.4l1.7 1.7M16.9 16.9l1.7 1.7M18.6 5.4l-1.7 1.7M7.1 16.9l-1.7 1.7" /></svg>
              </span>
              <b>汽车仓库</b>
            </div>
            <p className="desc">
              全球跑车与古董车技术社区：读技术档案、聊结构工艺、看藏品，也提供在售车型与认证二手车信息。本站为演示项目，数据均为示例内容。
            </p>
          </div>

          <div>
            <h5>选车</h5>
            <Link href="/cars">车型大全</Link>
            <Link href="/cars?level=SUV">SUV 专区</Link>
            <Link href="/cars?energy=纯电">新能源</Link>
            <Link href="/cars?sort=price-asc">10 万以下</Link>
          </div>

          <div>
            <h5>典藏 / 社区</h5>
            <Link href="/classic">全球古董车</Link>
            <Link href="/supercar">超跑天梯榜</Link>
            <Link href="/community">技术社区</Link>
            <Link href="/used">二手车市场</Link>
          </div>

          <div>
            <h5>内容</h5>
            <Link href="/news">最新资讯</Link>
            <Link href="/news?cat=导购">购车导购</Link>
            <Link href="/news?cat=技术">技术解析</Link>
            <Link href="/news?cat=用车">用车养车</Link>
          </div>

          <div>
            <h5>服务</h5>
            <a href="#" onClick={login}>在线询价</a>
            <a href="#" onClick={login}>预约试驾</a>
            <Link href="/tools">购车工具箱</Link>
            <Link href="/tools?tab=value">二手车估值</Link>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2026 MOTOR DEPOT 汽车仓库 · 演示项目，数据均为示例</span>
          <span>京 ICP 备 00000000 号 · 数据示例</span>
        </div>
      </div>
    </footer>
  );
}
