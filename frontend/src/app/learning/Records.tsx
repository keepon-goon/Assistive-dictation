import { Link, useParams, useSearchParams } from 'react-router';
import { accuracy, dateLabel, practicePath, sessionEndpoint, useResource } from './api';
import type { Session, SessionPage } from './api';
import { Issue, Loading, PageHead } from './Shared';
import { SessionResult } from './Practice';

export function Records({ embedded = false }: { embedded?: boolean }) {
  const [query, setQuery] = useSearchParams();
  const page = Math.max(Number(query.get('page')) || 1, 1);
  const { data, loading, error, reload } = useResource<SessionPage>(`/api/practice/sessions?page=${page}`);
  const pageCount = data ? Math.ceil(data.total / data.pageSize) : 0;
  return <>
    {!embedded && <PageHead title="学习记录">回看已完成的拼写练习和补练。</PageHead>}
    {loading && <Loading />}
    {error && <Issue message={error} retry={reload} />}
    {data && <section className="ml-card ml-panel mb-8">
      <div className="ml-section-title"><h2>练习历史</h2><span>{data.total} 条记录</span></div>
      {!data.total && <div className="ml-empty">
        <p>还没有练习记录。完成第一轮后，就能在这里回看。</p>
        <Link to="/app/practice" className="ml-button">开始练习</Link>
      </div>}
      {data.sessions.map(session => <Link className="ml-list-row" key={session.sessionId} to={`/app/records/${session.sessionId}`}>
        <span><strong>{session.unitName}</strong><small>{session.sourceSessionId ? '补练 · ' : '拼写练习 · '}{dateLabel(session.completedAt!)}</small></span>
        <span><strong>{accuracy(session.correctCount, session.totalItems)}</strong><small>{session.correctCount} / {session.totalItems} 题正确</small></span>
      </Link>)}
      {pageCount > 1 && <div className="ml-pagination">
        <button className="ml-button ml-secondary" type="button" disabled={page <= 1}
          onClick={() => setQuery({ page: String(page - 1) })}>上一页</button>
        <span>{page} / {pageCount}</span>
        <button className="ml-button ml-secondary" type="button" disabled={page >= pageCount}
          onClick={() => setQuery({ page: String(page + 1) })}>下一页</button>
      </div>}
    </section>}
  </>;
}

export function RecordDetail() {
  const { sessionId } = useParams();
  const { data, loading, error, reload } = useResource<Session>(sessionId ? sessionEndpoint(sessionId) : null);
  if (loading) return <Loading />;
  if (error) return <Issue message={error} retry={reload} />;
  if (!data) return null;
  if (data.status === 'COMPLETED') return <SessionResult key={sessionId} session={data} />;
  return <>
    <PageHead title={data.unitName}>这轮练习正在进行中。</PageHead>
    <Link className="ml-button" to={practicePath(data.sessionId)}>继续练习</Link>
  </>;
}
