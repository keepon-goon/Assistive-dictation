import { FlaskConical } from 'lucide-react';

/**
 * 演示数据标识：阶段 1 前端仍使用 mock 数据，还没接后端真实听写记录。
 * 统一放在 AppLayout 顶部，所有业务页面都能看到，
 * 避免验收 / 答辩时被误认为真实数据链路已经打通。
 */
export function DemoDataBadge() {
  return (
    <div className="flex items-center justify-center gap-2 px-4 py-1.5 bg-[#FFF8E1] border-b border-[#F0E0B6] text-[11px] font-bold text-[#8A6D1B]">
      <FlaskConical className="w-3.5 h-3.5" />
      演示数据：当前展示为示例数据，尚未接入真实听写记录
    </div>
  );
}
