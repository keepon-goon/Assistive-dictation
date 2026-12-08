import { useState } from 'react';
import type { FormEvent } from 'react';
import { BookOpenText, Check, Lightbulb, NotebookPen, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { accuracy, errorText, post, practicePath, sessionEndpoint, useResource } from './api';
import type { ItemResult, Session, Unit } from './api';
import { Issue, Loading, PageHead } from './Shared';

export function ChooseUnit({ preferred }: { preferred: string | null }) {
  const units = useResource<Unit[]>('/api/vocabulary/units');
  const navigate = useNavigate();
  const [selection, setSelection] = useState('');
  const selectedId = selection || units.data?.find(unit => unit.id === preferred && unit.wordCount)?.id
    || units.data?.find(unit => unit.wordCount)?.id;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedId || busy) return;
    setBusy(true);
    setError('');
    try {
      const session = await post<Session>('/api/practice/sessions', { unitId: selectedId });
      navigate(practicePath(session.sessionId), { replace: true });
    } catch (failure) {
      setError(errorText(failure));
      setBusy(false);
    }
  }

  return (
    <>
      <PageHead title="拼写练习">选择单元，根据释义和例句完成一轮英文拼写。</PageHead>
      {units.loading && <Loading />}
      {units.error && <Issue message={units.error} retry={units.reload} />}
      {units.data && <form className="ml-practice-select" onSubmit={start}>
        <fieldset disabled={busy}>
          <legend>选择练习单元</legend>
          <div className="ml-unit-grid">
            {units.data.map(unit => <label key={unit.id} className="ml-card ml-unit-option">
              <input name="unit" type="radio" value={unit.id} checked={selectedId === unit.id}
                disabled={unit.wordCount === 0} onChange={() => setSelection(unit.id)} />
              <BookOpenText size={21} aria-hidden="true" />
              <span><strong>{unit.name}</strong><small>{unit.description}</small></span>
            </label>)}
          </div>
        </fieldset>
        {!selectedId && <p className="ml-muted">暂时没有可练习的单词。</p>}
        {error && <Issue message={error} />}
        <button type="submit" className="ml-button" disabled={busy || !selectedId}>{busy ? '正在准备…' : '开始本轮练习'}</button>
      </form>}
    </>
  );
}

function AnswerFeedback({ item }: { item: ItemResult }) {
  const Icon = item.correct ? Check : X;
  return <div className={`ml-feedback ${item.correct ? 'is-correct' : 'is-wrong'}`} aria-live="polite">
    <p><Icon size={20} /><strong>{item.correct ? '回答正确' : '拼写有误'}</strong></p>
    <p>你的答案 <b lang="en">{item.submittedAnswer}</b><span>标准拼写 <b lang="en">{item.expectedSpelling}</b></span></p>
    {item.suggestion && <p className="ml-suggestion"><Lightbulb size={17} />{item.suggestion}</p>}
  </div>;
}

export function SessionResult({ session }: { session: Session }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function transfer() {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const next = await post<Session>(`${sessionEndpoint(session.sessionId)}/transfer`);
      navigate(practicePath(next.sessionId));
    } catch (failure) {
      setError(errorText(failure));
    } finally {
      setBusy(false);
    }
  }

  return <>
    <PageHead title={session.sourceSessionId ? '补练结果' : '练习结果'}>{session.unitName}</PageHead>
    <section className="ml-result-overview ml-card">
      <div>
        <small>正确率</small><strong>{accuracy(session.correctCount, session.totalItems)}</strong>
        <p>{session.correctCount} / {session.totalItems} 题正确</p>
      </div>
      <div className="ml-actions">
        {session.transferAvailable && <button type="button" className="ml-button" disabled={busy} onClick={transfer}>
          {busy ? '正在准备…' : '同知识点补练'}
        </button>}
        {session.transferSessionId && <Link className="ml-button" to={practicePath(session.transferSessionId)}>查看补练</Link>}
        {session.sourceSessionId && <Link className="ml-button ml-secondary" to={`/app/records/${session.sourceSessionId}`}>查看原练习</Link>}
        <Link to="/app/records" className="ml-button ml-secondary">学习记录</Link>
        <Link to="/app/practice" className="ml-button ml-secondary">再练一轮</Link>
      </div>
      {error && <Issue message={error} />}
    </section>
    <section className="ml-card ml-panel ml-results-list">
      <div className="ml-section-title"><h2>逐题结果</h2><NotebookPen size={21} aria-hidden="true" /></div>
      {session.answeredItems.map(item => {
        const [meaning, sentence] = item.prompt.split('\n', 2);
        return <article className="ml-result-item" key={item.itemId}>
          <div className="ml-result-title"><div><h3>{item.position}. {meaning}</h3><p lang="en">{sentence}</p></div>
            <span>用时 {(item.elapsedMs / 1000).toFixed(1)} 秒{item.repeatCount ? ` · 重听 ${item.repeatCount}` : ''}{item.source === 'DEVICE' ? ' · 设备' : ''}</span></div>
          <AnswerFeedback item={item} />
        </article>;
      })}
    </section>
  </>;
}
