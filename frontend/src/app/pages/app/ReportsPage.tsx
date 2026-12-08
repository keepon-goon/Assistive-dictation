import { Link } from 'react-router';
import { useResource } from '../../learning/api';
import type { LearningReport } from '../../learning/api';
import { Issue, Loading } from '../../learning/Shared';

export const ReportsPage = () => {
  const report = useResource<LearningReport>('/api/practice/report');
  return (
    <div className="max-w-[1100px] mx-auto pb-20">
      <div className="mb-8">
        <h1 className="text-[32px] font-bold text-[#1D1D1F]">学习报告</h1>
        <p className="text-[14px] text-[#6E6E73] mt-2">按知识点汇总正确率、错词、重听和用时。错因归因和自动补救策略还没做，下面只展示已经记录的事实。</p>
      </div>
      {report.loading && <Loading />}
      {report.error && <Issue message={report.error} retry={report.reload} />}
      {report.data && !report.data.answered && (
        <div className="bg-white border border-[#E5E1D8] rounded-[16px] p-8">
          <p className="text-[16px] font-bold mb-2">还没有可以汇总的作答。</p>
          <p className="text-[14px] text-[#6E6E73] mb-4">做完一轮练习后，这里会按知识点列出正确率和错词。</p>
          <Link to="/app/practice" className="px-4 py-2 bg-[#1D1D1F] text-white rounded-[8px] text-[13px] font-bold">开始练习</Link>
        </div>
      )}
      {report.data && report.data.answered > 0 && <>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Stat label="作答" value={String(report.data.answered)} />
          <Stat label="正确率" value={`${report.data.accuracy}%`} />
          <Stat label="平均用时" value={report.data.avgElapsedMs == null ? '—' : `${(report.data.avgElapsedMs / 1000).toFixed(1)} 秒`} />
          <Stat label="重听合计" value={String(report.data.totalRepeats)} />
        </div>
        <div className="space-y-4">
          {report.data.concepts.map(concept => (
            <article key={concept.code} className="bg-white border border-[#E5E1D8] rounded-[16px] p-6">
              <div className="flex justify-between gap-4 mb-3">
                <h2 className="text-[18px] font-bold">{concept.name}</h2>
                <span className="text-[14px] font-bold">{concept.accuracy}%</span>
              </div>
              <p className="text-[14px] text-[#6E6E73] mb-3">{concept.correct} / {concept.answered} 题正确 · 平均重听 {concept.avgRepeats.toFixed(1)} 次 · 平均用时 {concept.avgElapsedMs == null ? '—' : `${(concept.avgElapsedMs / 1000).toFixed(1)} 秒`}</p>
              <p className="text-[14px]">错词：{concept.wrongWords.length ? concept.wrongWords.join('、') : '没有'}</p>
            </article>
          ))}
        </div>
        <p className="mt-6 text-[13px] text-[#86868B]">错因诊断（不会读、掌握不扎实、知识点混淆）和按错因自动出补救题：待开发。漏写 e 的同知识点补练仍可在练习结果页进入。</p>
      </>}
    </div>
  );
};

function Stat({ label, value }: { label: string; value: string }) {
  return <div className="bg-white border border-[#E5E1D8] rounded-[12px] p-4"><span className="block text-[11px] font-bold text-[#86868B]">{label}</span><span className="text-[22px] font-bold">{value}</span></div>;
}
