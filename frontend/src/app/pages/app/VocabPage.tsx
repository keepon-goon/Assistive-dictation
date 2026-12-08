import { useState } from 'react';
import type { FormEvent } from 'react';
import { BrainCircuit, Play, Plus, Search } from 'lucide-react';
import { Link } from 'react-router';
import { errorText, post, put, remove, useResource } from '../../learning/api';
import type { CatalogWord, Unit } from '../../learning/api';
import { Issue, Loading } from '../../learning/Shared';

const empty = {
  id: 0, unitId: 1, spelling: '', meaning: '', prompt: '', knowledgeCode: 'silent_e', enabled: true, sortOrder: 0,
};

export const VocabPage = () => {
  const words = useResource<CatalogWord[]>('/api/vocabulary/catalog');
  const units = useResource<Unit[]>('/api/vocabulary/units');
  const [query, setQuery] = useState('');
  const [onlyEnabled, setOnlyEnabled] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(empty);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const list = (words.data || []).filter(word => (!onlyEnabled || word.enabled)
    && [word.spelling, word.meaning, word.knowledgeName, word.unitName].some(value => value.toLowerCase().includes(query.toLowerCase())));
  const selected = list.find(word => word.id === selectedId) || list[0];

  function beginCreate() {
    setDraft({ ...empty, unitId: Number(units.data?.[0]?.id || 1) });
    setEditing(true);
    setError('');
  }

  function beginEdit(word: CatalogWord) {
    setSelectedId(word.id);
    setDraft({
      id: word.id, unitId: word.unitId, spelling: word.spelling, meaning: word.meaning, prompt: word.prompt,
      knowledgeCode: word.knowledgeCode, enabled: word.enabled, sortOrder: word.sortOrder,
    });
    setEditing(true);
    setError('');
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setError('');
    try {
      const body = {
        unitId: draft.unitId, spelling: draft.spelling, meaning: draft.meaning, prompt: draft.prompt,
        knowledgeCode: draft.knowledgeCode, enabled: draft.enabled, sortOrder: draft.sortOrder,
      };
      const saved = draft.id
        ? await put<CatalogWord>(`/api/vocabulary/words/${draft.id}`, body)
        : await post<CatalogWord>('/api/vocabulary/words', body);
      setSelectedId(saved.id);
      setEditing(false);
      setMessage(draft.id ? '已保存' : '已新增');
      words.reload();
    } catch (failure) {
      setError(errorText(failure));
    }
  }

  async function disableOrDelete(word: CatalogWord) {
    setError('');
    try {
      const result = await remove<{ result: string }>(`/api/vocabulary/words/${word.id}`);
      setMessage(result.result === 'deleted' ? '已删除' : '已有作答，改为停用');
      setEditing(false);
      words.reload();
    } catch (failure) {
      setError(errorText(failure));
    }
  }

  return (
    <div className="max-w-[1300px] mx-auto pb-20">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
        <div>
          <h1 className="text-[28px] font-bold text-[#1D1D1F] tracking-tight mb-2">词表管理</h1>
          <p className="text-[14px] text-[#6E6E73] font-medium max-w-2xl">
            单词来自数据库。音标、难度和迁移词组还没有对应字段，这一版不编辑。
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/app/knowledge" className="px-5 py-2.5 bg-white border border-[#E5E1D8] rounded-[8px] text-[13px] font-bold text-[#1D1D1F] flex items-center gap-2">
            <BrainCircuit className="w-4 h-4" /> 知识点
          </Link>
          <Link to="/app/practice" className="px-6 py-2.5 bg-[#1D1D1F] text-white rounded-[8px] text-[13px] font-bold flex items-center gap-2">
            <Play className="w-4 h-4" /> 去练习
          </Link>
        </div>
      </div>
      {words.loading && <Loading />}
      {words.error && <Issue message={words.error} retry={words.reload} />}
      {message && <p className="mb-4 text-[14px] text-[#1E7E1E]">{message}</p>}
      {error && <Issue message={error} />}
      {words.data && <>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <Stat label="单词总数" value={String(words.data.length)} />
          <Stat label="启用中" value={String(words.data.filter(word => word.enabled).length)} />
          <Stat label="已停用" value={String(words.data.filter(word => !word.enabled).length)} />
          <Stat label="知识点" value={String(new Set(words.data.map(word => word.knowledgeCode)).size)} />
        </div>
        <div className="flex flex-col lg:flex-row gap-6">
          <div className="flex-1 bg-white border border-[#E5E1D8] rounded-[16px] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E5E1D8] flex gap-3 bg-[#FAFAFA]">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#86868B]" />
                <input value={query} onChange={event => setQuery(event.target.value)} placeholder="搜索单词、释义或单元"
                  className="w-full pl-9 pr-4 py-2 border border-[#E5E1D8] rounded-[8px] text-[13px]" />
              </div>
              <button type="button" onClick={() => setOnlyEnabled(value => !value)} className="px-3 py-2 border border-[#E5E1D8] rounded-[8px] text-[13px] font-bold">
                {onlyEnabled ? '仅启用' : '全部'}
              </button>
              <button type="button" onClick={beginCreate} className="px-3 py-2 bg-[#1D1D1F] text-white rounded-[8px] text-[13px] font-bold flex items-center gap-1">
                <Plus className="w-4 h-4" /> 新增
              </button>
            </div>
            {!list.length && <p className="p-8 text-[14px] text-[#6E6E73]">没有符合条件的单词。</p>}
            {list.map(word => (
              <button type="button" key={word.id} onClick={() => { setSelectedId(word.id); setEditing(false); }}
                className={`w-full text-left grid grid-cols-12 gap-3 px-6 py-4 border-b border-[#E5E1D8] ${selected?.id === word.id ? 'bg-[#F5F5F7]' : 'bg-white'}`}>
                <span className="col-span-4"><strong className="block">{word.spelling}</strong><span className="text-[13px] text-[#6E6E73]">{word.meaning}</span></span>
                <span className="col-span-4 text-[13px] self-center">{word.unitName}</span>
                <span className="col-span-3 text-[13px] self-center">{word.knowledgeName}</span>
                <span className="col-span-1 text-right text-[12px] self-center">{word.enabled ? '启用' : '停用'}</span>
              </button>
            ))}
          </div>
          <div className="w-full lg:w-[420px] bg-white border border-[#E5E1D8] rounded-[16px] p-6">
            {editing ? (
              <form onSubmit={save} className="space-y-4">
                <h2 className="text-[16px] font-bold">{draft.id ? '编辑单词' : '新增单词'}</h2>
                <label className="block text-[12px] font-bold text-[#86868B]">单元
                  <select value={draft.unitId} onChange={event => setDraft({ ...draft, unitId: Number(event.target.value) })} className="mt-1 w-full border border-[#E5E1D8] rounded-[8px] px-3 py-2 text-[14px]">
                    {(units.data || []).map(unit => <option key={unit.id} value={unit.id}>{unit.name}</option>)}
                  </select>
                </label>
                <Field label="英文单词" value={draft.spelling} onChange={spelling => setDraft({ ...draft, spelling })} />
                <Field label="中文释义" value={draft.meaning} onChange={meaning => setDraft({ ...draft, meaning })} />
                <Field label="例句（用 ___ 表示空格）" value={draft.prompt} onChange={prompt => setDraft({ ...draft, prompt })} />
                <Field label="知识点代码" value={draft.knowledgeCode} onChange={knowledgeCode => setDraft({ ...draft, knowledgeCode })} />
                <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={draft.enabled} onChange={event => setDraft({ ...draft, enabled: event.target.checked })} /> 启用</label>
                <div className="flex gap-2">
                  <button className="px-4 py-2 bg-[#1D1D1F] text-white rounded-[8px] text-[13px] font-bold" type="submit">保存</button>
                  <button className="px-4 py-2 border border-[#E5E1D8] rounded-[8px] text-[13px] font-bold" type="button" onClick={() => setEditing(false)}>取消</button>
                </div>
              </form>
            ) : selected ? (
              <div className="space-y-3">
                <h2 className="text-[22px] font-bold">{selected.spelling}</h2>
                <p className="text-[14px] text-[#6E6E73]">{selected.meaning}</p>
                <p className="text-[14px]" lang="en">{selected.prompt}</p>
                <p className="text-[13px]">单元：{selected.unitName}</p>
                <p className="text-[13px]">知识点：{selected.knowledgeName}（{selected.knowledgeCode}）</p>
                <p className="text-[13px]">状态：{selected.enabled ? '启用，可以出题' : '停用'}</p>
                <div className="flex gap-2 pt-2">
                  <button type="button" onClick={() => beginEdit(selected)} className="px-4 py-2 bg-[#1D1D1F] text-white rounded-[8px] text-[13px] font-bold">编辑</button>
                  <button type="button" onClick={() => disableOrDelete(selected)} className="px-4 py-2 border border-[#E5E1D8] rounded-[8px] text-[13px] font-bold">删除或停用</button>
                </div>
              </div>
            ) : <p className="text-[14px] text-[#6E6E73]">词表是空的。</p>}
          </div>
        </div>
      </>}
    </div>
  );
};

function Stat({ label, value }: { label: string; value: string }) {
  return <div className="bg-[#FAFAFA] border border-[#E5E1D8] rounded-[12px] p-4"><span className="block text-[11px] font-bold text-[#86868B]">{label}</span><span className="text-[24px] font-bold">{value}</span></div>;
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label className="block text-[12px] font-bold text-[#86868B]">{label}
    <input value={value} onChange={event => onChange(event.target.value)} className="mt-1 w-full border border-[#E5E1D8] rounded-[8px] px-3 py-2 text-[14px] font-medium text-[#1D1D1F]" />
  </label>;
}
