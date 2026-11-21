import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { motion } from 'motion/react';
import { Activity, BrainCircuit, CheckCircle2, Clock, HelpCircle, Terminal, XCircle } from 'lucide-react';
import { Link, useOutletContext, useSearchParams } from 'react-router';
import { ApiError, errorText, post, sessionEndpoint, useResource } from '../../learning/api';
import type { ItemResult, Session, User } from '../../learning/api';
import { ChooseUnit, SessionResult } from '../../learning/Practice';
import { Issue, Loading } from '../../learning/Shared';

export function SimulationPage() {
  const [query] = useSearchParams();
  const sessionId = query.get('sessionId');
  return sessionId ? <ActivePractice key={sessionId} sessionId={sessionId} /> : <ChooseUnit preferred={query.get('unit')} />;
}

function ActivePractice({ sessionId }: { sessionId: string }) {
  const user = useOutletContext<User>();
  const resource = useResource<Session>(sessionEndpoint(sessionId));
  const [inputValue, setInputValue] = useState('');
  const [feedback, setFeedback] = useState<{ item: ItemResult; status: Session['status'] } | null>(null);
  const [hinted, setHinted] = useState(false);
  const [timeMs, setTimeMs] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const item = resource.data?.currentItem;

  useEffect(() => {
    setTimeMs(0);
    if (!item) return;
    const start = Date.now();
    const timer = window.setInterval(() => setTimeMs(Date.now() - start), 250);
    return () => window.clearInterval(timer);
  }, [item?.itemId]);

  useEffect(() => { if (item && !feedback) input.current?.focus(); }, [item, feedback]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !item) return;
    if (!/^[a-z]{1,64}$/i.test(inputValue.trim())) {
      setError('请输入一个英文单词。');
      return;
    }
    setBusy(true);
    setError('');
    try {
      setFeedback(await post(`${sessionEndpoint(sessionId)}/items/${item.itemId}/answer`, { answer: inputValue }));
    } catch (failure) {
      setError(errorText(failure));
      if (failure instanceof ApiError && failure.status === 409) resource.reload();
    } finally {
      setBusy(false);
    }
  }

  function next() {
    setInputValue('');
    setFeedback(null);
    setHinted(false);
    setError('');
    resource.reload();
  }

  if (resource.loading) return <Loading />;
  if (resource.error) return <Issue message={resource.error} retry={resource.reload} />;
  const session = resource.data;
  if (!session) return null;
  if (session.status === 'COMPLETED') return <SessionResult session={session} />;
  if (!item) return null;
  const [meaning, example] = item.prompt.split('\n', 2);
  const history = [...session.answeredItems, ...(feedback ? [feedback.item] : [])];

  return (
    <div className="max-w-[1200px] mx-auto pb-12">
      <header className="mb-8">
        <h1 className="text-[28px] font-bold text-[#1D1D1F] tracking-tight mb-2">拼写练习</h1>
        <p className="text-[15px] text-[#6E6E73]">根据中文释义和英文例句完成拼写，提交后查看标准答案与建议。</p>
      </header>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 flex flex-col gap-6">
          <section className="bg-white rounded-2xl border border-[#E5E1D8] shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E1D8] flex justify-between items-center bg-[#FAFAFA]">
              <h2 className="flex items-center gap-2 text-[15px] font-bold"><Terminal size={17} />当前练习会话</h2>
              <span className="text-[14px] text-[#6E6E73]">进行中</span>
            </div>
            <div className="p-6 grid grid-cols-2 sm:grid-cols-3 gap-5 text-[14px]">
              <div><span className="block text-[#86868B] mb-1">学习对象</span><strong>{user.nickname || user.username}</strong></div>
              <div><span className="block text-[#86868B] mb-1">练习单元</span><strong>{session.unitName}{session.sourceSessionId ? ' · 补练' : ''}</strong></div>
              <div><span className="block text-[#86868B] mb-1">练习模式</span><strong>英语拼写 / 文字输入</strong></div>
            </div>
          </section>
          <motion.section key={item.itemId} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl border border-[#E5E1D8] shadow-sm p-6">
            <div className="flex justify-between items-center gap-3 mb-6 text-[14px]">
              <span className="text-[#86868B] font-bold">中文释义</span>
              <span className="px-3 py-1 bg-[#F5F5F7] rounded-md font-bold">第 {item.position} / {session.totalItems} 题</span>
            </div>
            <h2 className="text-[34px] font-bold tracking-tight mb-3">{meaning}</h2>
            <p className="text-[21px] text-[#6E6E73] leading-relaxed" lang="en">{example}</p>
            <div className="inline-flex gap-2 items-center mt-6 px-3 py-2 bg-[#F5F5F7] border border-[#E5E1D8] rounded-lg text-[14px] font-bold">
              <BrainCircuit size={16} />{session.unitName}
            </div>
          </motion.section>
          <section className="bg-[#1D1D1F] rounded-2xl shadow-lg p-1 text-white">
            <div className="px-5 py-3 border-b border-white/10 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-[15px] font-bold"><Terminal size={16} className="text-white/50" />文字作答</h2>
              <span className="text-[14px] text-[#86E789]">{feedback ? '已提交' : '等待输入'}</span>
            </div>
            <div className="p-5">
              {feedback ? <div aria-live="polite">
                <p className="flex items-center gap-2 font-bold text-[18px] mb-3">
                  {feedback.item.correct ? <CheckCircle2 className="text-[#86E789]" /> : <XCircle className="text-[#FFB49D]" />}
                  {feedback.item.correct ? '回答正确' : '拼写有误'}
                </p>
                <p className="text-[16px] mb-2">你的答案 <b>{feedback.item.submittedAnswer}</b></p>
                <p className="text-[16px]">标准拼写 <b>{feedback.item.expectedSpelling}</b></p>
                {feedback.item.suggestion && <p className="text-[14px] text-[#FFE0AE] mt-3">{feedback.item.suggestion}</p>}
                <button type="button" onClick={next} className="mt-5 px-6 py-3 bg-white text-[#1D1D1F] rounded-xl font-bold">
                  {feedback.status === 'COMPLETED' ? '查看本轮结果' : '下一题'}
                </button>
              </div> : <form onSubmit={submit}>
                <label htmlFor="practice-answer" className="block text-[15px] font-bold mb-2">你的拼写</label>
                <div className="flex flex-wrap sm:flex-nowrap gap-3">
                  <input id="practice-answer" ref={input} type="text" value={inputValue} onChange={event => setInputValue(event.target.value)}
                    className="min-w-0 w-full flex-1 bg-white/5 border border-white/20 rounded-xl px-4 py-3 text-[18px] text-white placeholder:text-white/50 outline-none focus:border-white"
                    maxLength={128} autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="输入英文单词"
                    onKeyDown={event => { if (event.key === 'Enter' && event.nativeEvent.isComposing) event.preventDefault(); }} />
                  <button type="submit" disabled={busy} className="px-5 py-3 bg-white text-[#1D1D1F] rounded-xl font-bold whitespace-nowrap">{busy ? '提交中…' : '提交答案'}</button>
                </div>
                <button type="button" onClick={() => setHinted(value => !value)} className="mt-4 text-[14px] text-white/70 flex items-center gap-2">
                  <HelpCircle size={16} />{hinted ? '收起提示' : '查看提示'}
                </button>
                {hinted && <p className="text-[14px] mt-2 text-white/80">先读例句，确定单词含义，再检查词尾和字母组合。</p>}
                {error && <Issue message={error} />}
              </form>}
            </div>
          </section>
        </div>
        <aside className="lg:col-span-4 flex flex-col gap-6">
          <section className="bg-white rounded-2xl border border-[#E5E1D8] shadow-sm overflow-hidden">
            <h2 className="px-5 py-4 border-b border-[#E5E1D8] bg-[#FAFAFA] flex items-center gap-2 font-bold text-[15px]"><Activity size={17} />本题进度</h2>
            <div className="p-5 text-[14px] space-y-4">
              <div className="flex items-center justify-between border-b border-[#E5E1D8] pb-3"><span className="flex gap-2 items-center text-[#6E6E73]"><Clock size={16} />作答用时</span><strong>{((feedback?.item.elapsedMs ?? timeMs) / 1000).toFixed(1)} 秒</strong></div>
              <div className="flex justify-between"><span className="text-[#6E6E73]">本轮已答</span><strong>{history.length} / {session.totalItems}</strong></div>
              <div className="flex justify-between"><span className="text-[#6E6E73]">当前状态</span><strong>{feedback ? '已保存' : '作答中'}</strong></div>
            </div>
          </section>
          <section className="bg-white rounded-2xl border border-[#E5E1D8] shadow-sm p-5">
            <h2 className="font-bold text-[15px] mb-4">作答历史与进度</h2>
            <div className="space-y-4">
              {Array.from({ length: session.totalItems }, (_, index) => {
                const answer = history[index];
                return <div key={index} className="flex items-start gap-3 text-[14px]">
                  {answer ? answer.correct ? <CheckCircle2 size={18} className="text-green-600 mt-1" /> : <XCircle size={18} className="text-red-500 mt-1" />
                    : <span className="block w-[18px] h-[18px] rounded-full border border-[#D1D1D6] mt-1" />}
                  <div><strong>{answer ? answer.expectedSpelling : `第 ${index + 1} 题`}</strong>
                    <span className="block text-[#86868B]">{answer ? `作答：${answer.submittedAnswer}` : index === item.position - 1 ? '待作答' : '待开始'}</span></div>
                </div>;
              })}
            </div>
          </section>
          <Link to="/app/records" className="text-[14px] font-bold text-[#6E6E73] text-center">查看作答记录</Link>
        </aside>
      </div>
    </div>
  );
}
