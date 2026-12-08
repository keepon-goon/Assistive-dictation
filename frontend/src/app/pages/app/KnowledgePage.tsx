import { useState } from 'react';
import type { FormEvent } from 'react';
import { Database, Play, Plus } from 'lucide-react';
import { Link } from 'react-router';
import { errorText, post, put, remove, useResource } from '../../learning/api';
import type { KnowledgePoint } from '../../learning/api';
import { Issue, Loading } from '../../learning/Shared';

export const KnowledgePage = () => {
  const points = useResource<KnowledgePoint[]>('/api/knowledge');
  const [query, setQuery] = useState('');
  const [selectedCode, setSelectedCode] = useState('');
  const [editing, setEditing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState({ code: '', name: '', description: '', errorNotes: '', enabled: true });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const list = (points.data || []).filter(item => [item.name, item.code, item.description, ...item.words]
    .some(value => value.toLowerCase().includes(query.toLowerCase())));
  const selected = list.find(item => item.code === selectedCode) || list[0];

  function startCreate() {
    setCreating(true);
    setEditing(true);
    setDraft({ code: '', name: '', description: '', errorNotes: '', enabled: true });
    setError('');
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setError('');
    try {
      const body = { name: draft.name, description: draft.description, errorNotes: draft.errorNotes, enabled: draft.enabled };
      const code = creating ? draft.code : selected?.code;
      if (!code) return;
      const saved = creating
        ? await post<KnowledgePoint>(`/api/knowledge/${encodeURIComponent(code)}`, body)
        : await put<KnowledgePoint>(`/api/knowledge/${encodeURIComponent(code)}`, body);
      setSelectedCode(saved.code);
      setEditing(false);
      setCreating(false);
      setMessage('已保存');
      points.reload();
    } catch (failure) {
      setError(errorText(failure));
    }
  }

  async function deletePoint(code: string) {
    setError('');
    try {
      await remove(`/api/knowledge/${encodeURIComponent(code)}`);
      setMessage('已删除');
      setEditing(false);
      points.reload();
    } catch (failure) {
      setError(errorText(failure));
    }
  }

  return (
    <div className="max-w-[1300px] mx-auto pb-20">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
        <div>
          <h1 className="text-[28px] font-bold text-[#1D1D1F] mb-2">知识点</h1>
          <p className="text-[14px] text-[#6E6E73] max-w-2xl">规则和关联单词来自数据库。按错因自动生成补救策略还没做，标为待开发。</p>
        </div>
        <div className="flex gap-3">
          <Link to="/app/vocabulary" className="px-5 py-2.5 bg-white border border-[#E5E1D8] rounded-[8px] text-[13px] font-bold flex items-center gap-2"><Database className="w-4 h-4" /> 词表</Link>
          <Link to="/app/practice" className="px-6 py-2.5 bg-[#1D1D1F] text-white rounded-[8px] text-[13px] font-bold flex items-center gap-2"><Play className="w-4 h-4" /> 去练习</Link>
        </div>
      </div>
      {points.loading && <Loading />}
      {points.error && <Issue message={points.error} retry={points.reload} />}
      {message && <p className="mb-4 text-[14px] text-[#1E7E1E]">{message}</p>}
      {error && <Issue message={error} />}
      {points.data && <div className="flex flex-col lg:flex-row gap-6">
        <div className="flex-1 bg-white border border-[#E5E1D8] rounded-[16px] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E1D8] bg-[#FAFAFA] flex gap-3">
            <input value={query} onChange={event => setQuery(event.target.value)} placeholder="搜索知识点" className="flex-1 border border-[#E5E1D8] rounded-[8px] px-3 py-2 text-[13px]" />
            <button type="button" onClick={startCreate} className="px-3 py-2 bg-[#1D1D1F] text-white rounded-[8px] text-[13px] font-bold flex items-center gap-1"><Plus className="w-4 h-4" /> 新增</button>
          </div>
          {!list.length && <p className="p-8 text-[14px] text-[#6E6E73]">没有知识点。</p>}
          {list.map(item => (
            <button type="button" key={item.code} onClick={() => { setSelectedCode(item.code); setEditing(false); setCreating(false); }}
              className={`w-full text-left px-6 py-4 border-b border-[#E5E1D8] ${selected?.code === item.code ? 'bg-[#F5F5F7]' : ''}`}>
              <strong className="block">{item.name}</strong>
              <span className="text-[13px] text-[#6E6E73]">{item.description || '还没有说明'}</span>
              <span className="block text-[12px] text-[#86868B] mt-1">{item.wordCount} 个词 · {item.enabled ? '启用' : '停用'}</span>
            </button>
          ))}
        </div>
        <div className="w-full lg:w-[420px] bg-white border border-[#E5E1D8] rounded-[16px] p-6">
          {editing ? (
            <form onSubmit={save} className="space-y-4">
              <h2 className="font-bold">{creating ? '新增知识点' : '编辑知识点'}</h2>
              {creating && <label className="block text-[12px] font-bold text-[#86868B]">代码
                <input value={draft.code} onChange={event => setDraft({ ...draft, code: event.target.value })} className="mt-1 w-full border border-[#E5E1D8] rounded-[8px] px-3 py-2" required />
              </label>}
              <label className="block text-[12px] font-bold text-[#86868B]">名称
                <input value={draft.name} onChange={event => setDraft({ ...draft, name: event.target.value })} className="mt-1 w-full border border-[#E5E1D8] rounded-[8px] px-3 py-2" required />
              </label>
              <label className="block text-[12px] font-bold text-[#86868B]">说明
                <textarea value={draft.description} onChange={event => setDraft({ ...draft, description: event.target.value })} className="mt-1 w-full border border-[#E5E1D8] rounded-[8px] px-3 py-2" rows={3} />
              </label>
              <label className="block text-[12px] font-bold text-[#86868B]">常见错误
                <textarea value={draft.errorNotes} onChange={event => setDraft({ ...draft, errorNotes: event.target.value })} className="mt-1 w-full border border-[#E5E1D8] rounded-[8px] px-3 py-2" rows={3} />
              </label>
              <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={draft.enabled} onChange={event => setDraft({ ...draft, enabled: event.target.checked })} /> 启用</label>
              <div className="flex gap-2">
                <button className="px-4 py-2 bg-[#1D1D1F] text-white rounded-[8px] text-[13px] font-bold" type="submit">保存</button>
                <button className="px-4 py-2 border rounded-[8px] text-[13px] font-bold" type="button" onClick={() => setEditing(false)}>取消</button>
              </div>
            </form>
          ) : selected ? (
            <div className="space-y-3">
              <h2 className="text-[20px] font-bold">{selected.name}</h2>
              <p className="text-[13px] text-[#86868B]">{selected.code}</p>
              <p className="text-[14px]">{selected.description || '还没有说明。'}</p>
              <p className="text-[14px]">常见错误：{selected.errorNotes || '还没有记录。'}</p>
              <p className="text-[14px]">关联单词：{selected.words.length ? selected.words.join('、') : '还没有'}</p>
              <p className="text-[13px] text-[#6E6E73]">补救策略生成：待开发。现在仍可从错题进入已有的同知识点补练。</p>
              <div className="flex gap-2">
                <button type="button" className="px-4 py-2 bg-[#1D1D1F] text-white rounded-[8px] text-[13px] font-bold" onClick={() => {
                  setCreating(false);
                  setDraft({ code: selected.code, name: selected.name, description: selected.description, errorNotes: selected.errorNotes, enabled: selected.enabled });
                  setEditing(true);
                }}>编辑</button>
                <button type="button" className="px-4 py-2 border rounded-[8px] text-[13px] font-bold" onClick={() => deletePoint(selected.code)}>删除</button>
              </div>
            </div>
          ) : <p className="text-[14px] text-[#6E6E73]">还没有知识点。</p>}
        </div>
      </div>}
    </div>
  );
};
