import { Link } from 'react-router';
import { accuracy, dateLabel, practicePath, useResource } from './api';
import type { Overview } from './api';
import { Issue, Loading } from './Shared';

export function RecentPractice() {
  const { data, loading, error, reload } = useResource<Overview>('/api/practice/overview');
  if (loading) return <Loading />;
  if (error) return <Issue message={error} retry={reload} />;
  if (!data) return null;
  return <section className="bg-white border border-[#E5E1D8] rounded-2xl p-6 mb-8">
    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
      <h2 className="font-bold text-[18px]">我的练习</h2>
      <div className="flex gap-4 text-[14px] font-bold">
        {data.activeSession && <Link to={practicePath(data.activeSession.sessionId)}>继续未完成的练习</Link>}
        <Link to="/app/records?view=history">查看练习历史</Link>
      </div>
    </div>
    <div className="grid grid-cols-3 gap-4 mb-4">
      {[['完成练习', data.sessionCount], ['累计作答', data.answeredCount], ['正确率', accuracy(data.correctCount, data.answeredCount)]].map(([label, value]) =>
        <div key={label} className="bg-[#F5F5F7] rounded-xl p-3"><span className="block text-[13px] text-[#6E6E73]">{label}</span><strong className="text-[23px]">{value}</strong></div>)}
    </div>
    {data.recentSessions.length ? data.recentSessions.map(session =>
      <Link className="flex justify-between gap-4 py-3 border-t border-[#E5E1D8] text-[14px]" key={session.sessionId} to={`/app/records/${session.sessionId}`}>
        <span><strong>{session.unitName}</strong>{session.sourceSessionId && ' · 补练'}<small className="block text-[#6E6E73]">{dateLabel(session.completedAt!)}</small></span>
        <span>{session.correctCount} / {session.totalItems} 题正确</span>
      </Link>) : <p className="text-[14px] text-[#6E6E73]">完成第一轮练习后，可以在这里回看结果。</p>}
  </section>;
}
