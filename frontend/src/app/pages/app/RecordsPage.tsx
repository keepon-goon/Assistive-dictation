import { useState } from 'react';
import { Link } from 'react-router';
import { Records } from '../../learning/Records';
import { dateLabel, useResource } from '../../learning/api';
import type { Attempt, ProcessEvent } from '../../learning/api';
import { Issue, Loading } from '../../learning/Shared';

export const RecordsPage = () => {
  const attempts = useResource<Attempt[]>('/api/practice/attempts');
  const [selected, setSelected] = useState<string | null>(null);
  const current = attempts.data?.find(item => item.itemId === selected) || attempts.data?.[0];
  const events = useResource<ProcessEvent[]>(current ? `/api/practice/events?sessionKey=${encodeURIComponent(current.sessionId)}` : null);
  const rows = attempts.data || [];
  const correct = rows.filter(item => item.correct).length;
  const repeats = rows.reduce((sum, item) => sum + item.repeatCount, 0);
  const elapsed = rows.filter(item => item.elapsedMs != null);

  return (
    <div className="max-w-[1300px] mx-auto pb-20">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
        <div>
          <h1 className="text-[28px] font-bold text-[#1D1D1F] mb-2">作答记录</h1>
          <p className="text-[14px] text-[#6E6E73] max-w-2xl">每一题的对错、用时、重听次数和识别原文都来自数据库。设备上报的过程事件按会话列在时间线上。</p>
        </div>
        <Link to="/app/reports" className="px-5 py-2.5 bg-[#1D1D1F] text-white rounded-[10px] text-[13px] font-bold">查看学习报告</Link>
      </div>
      {attempts.loading && <Loading />}
      {attempts.error && <Issue message={attempts.error} retry={attempts.reload} />}
      {attempts.data && <>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Stat label="作答总数" value={String(rows.length)} />
          <Stat label="正确率" value={rows.length ? `${Math.round(100 * correct / rows.length)}%` : '—'} />
          <Stat label="平均用时" value={elapsed.length ? `${(elapsed.reduce((sum, item) => sum + (item.elapsedMs || 0), 0) / elapsed.length / 1000).toFixed(1)} 秒` : '—'} />
          <Stat label="重听次数" value={String(repeats)} />
        </div>
        {!rows.length && <div className="bg-white border border-[#E5E1D8] rounded-[16px] p-8 mb-8">
          <p className="text-[15px] font-medium mb-3">还没有作答过程。</p>
          <p className="text-[14px] text-[#6E6E73] mb-4">完成一轮练习，或等设备上报之后，这里会列出每一题。</p>
          <Link to="/app/practice" className="px-4 py-2 bg-[#1D1D1F] text-white rounded-[8px] text-[13px] font-bold">开始练习</Link>
        </div>}
        {!!rows.length && <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-10">
          <div className="bg-white border border-[#E5E1D8] rounded-[16px] overflow-hidden">
            {rows.map(item => (
              <button type="button" key={item.itemId} onClick={() => setSelected(item.itemId)}
                className={`w-full text-left px-5 py-4 border-b border-[#E5E1D8] ${current?.itemId === item.itemId ? 'bg-[#F5F5F7]' : ''}`}>
                <strong>{item.spelling}</strong>
                <span className="ml-2 text-[13px] text-[#6E6E73]">{item.correct ? '正确' : `写成 ${item.answer}`}</span>
                <span className="block text-[12px] text-[#86868B] mt-1">{item.unitName} · {item.source === 'DEVICE' ? '设备' : '网页'} · {dateLabel(item.answeredAt)}</span>
              </button>
            ))}
          </div>
          {current && <div className="bg-white border border-[#E5E1D8] rounded-[16px] p-6">
            <h2 className="text-[20px] font-bold mb-2">{current.spelling}</h2>
            <p className="text-[14px] mb-4">{current.correct ? '答对' : `答错，提交的是 ${current.answer}`}</p>
            <ul className="text-[14px] space-y-2 mb-4">
              <li>用时：{current.elapsedMs == null ? '—' : `${(current.elapsedMs / 1000).toFixed(1)} 秒`}</li>
              <li>从播报到作答：{current.responseMs == null ? '—' : `${(current.responseMs / 1000).toFixed(1)} 秒`}</li>
              <li>重听：{current.repeatCount} 次</li>
              <li>停顿：{current.pauseMs == null ? '没有记录' : `${current.pauseMs} 毫秒`}</li>
              <li>识别原文：{current.asrText || '网页作答没有语音原文'}</li>
              <li>知识点：{current.knowledgeName}</li>
            </ul>
            <h3 className="text-[14px] font-bold mb-2">过程事件</h3>
            {events.loading && <Loading />}
            {events.error && <Issue message={events.error} retry={events.reload} />}
            {events.data && !events.data.length && <p className="text-[13px] text-[#6E6E73]">这个会话还没有设备上报的过程事件。</p>}
            <ol className="space-y-3">
              {(events.data || []).map(event => (
                <li key={event.id} className="border border-[#E5E1D8] rounded-[10px] p-3">
                  <strong className="text-[13px]">{event.eventType}</strong>
                  <span className="ml-2 text-[12px] text-[#86868B]">{event.occurredAt ? dateLabel(event.occurredAt) : '没有时间'}</span>
                  <pre className="mt-2 text-[12px] whitespace-pre-wrap break-all text-[#6E6E73]">{event.payload}</pre>
                </li>
              ))}
            </ol>
          </div>}
        </div>}
      </>}
      <Records embedded />
    </div>
  );
};

function Stat({ label, value }: { label: string; value: string }) {
  return <div className="bg-[#FAFAFA] border border-[#E5E1D8] rounded-[12px] p-4"><span className="block text-[11px] font-bold text-[#86868B]">{label}</span><span className="text-[22px] font-bold">{value}</span></div>;
}
