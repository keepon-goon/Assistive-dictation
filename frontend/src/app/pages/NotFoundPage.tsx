import { Link } from 'react-router';
import { Compass } from 'lucide-react';

/**
 * 404 兜底页：/app/* 下访问不存在的路径时渲染，避免白屏。
 * 样式与 AppLayout 的浅色设计体系保持一致。
 */
export function NotFoundPage() {
  return (
    <div className="min-h-[calc(100vh-14rem)] flex flex-col items-center justify-center gap-5 text-center">
      <div className="w-14 h-14 rounded-2xl bg-white border border-[#E5E1D8] flex items-center justify-center">
        <Compass className="w-6 h-6 text-[#86868B]" />
      </div>
      <div>
        <h1 className="text-[22px] font-bold tracking-tight text-[#1D1D1F]">页面不存在</h1>
        <p className="mt-1 text-[13px] text-[#86868B]">
          没有找到这个页面，可能是链接已失效或地址输错了。
        </p>
      </div>
      <div className="flex items-center gap-3">
        <Link
          to="/app"
          className="px-4 py-2 rounded-md bg-[#1D1D1F] text-white text-[13px] font-bold hover:bg-[#1D1D1F]/90 transition-colors"
        >
          回到闭环演示台
        </Link>
        <Link
          to="/"
          className="px-4 py-2 rounded-md bg-white border border-[#E5E1D8] text-[13px] font-bold text-[#1D1D1F] hover:bg-[#F5F5F7] transition-colors"
        >
          返回官网首页
        </Link>
      </div>
    </div>
  );
}
