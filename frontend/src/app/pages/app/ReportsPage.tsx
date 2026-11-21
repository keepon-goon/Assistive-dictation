import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  User, Calendar, Hash, Target, CheckCircle2, 
  Clock, Volume2, HelpCircle, BrainCircuit, 
  AlertTriangle, ArrowRight, Zap, RefreshCw, 
  FileText, Sparkles, MessageSquare, ShieldCheck,
  LayoutDashboard, BookOpen, ChevronRight, Share2,
  Printer
} from 'lucide-react';
import { Link, useNavigate } from 'react-router';

// Mock Data for the Diagnosis Report
import { REPORT_DATA } from '../../data/mock';

export const ReportsPage = () => {
  const navigate = useNavigate();
  const [shareMessage, setShareMessage] = useState('');
  async function share() {
    await navigator.clipboard.writeText(window.location.href);
    setShareMessage('报告链接已复制');
  }
  return (
    <div className="max-w-[1300px] mx-auto pb-20">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2 py-0.5 bg-[#1D1D1F] text-white text-[10px] font-bold rounded-[4px] uppercase tracking-widest">Diagnostic Report</span>
            <span className="text-[12px] font-bold text-[#86868B]">ID: {REPORT_DATA.sessionId}</span>
          </div>
          <h1 className="text-[32px] font-bold text-[#1D1D1F] tracking-tight">智能学习诊断报告</h1>
          <p className="text-[14px] text-[#6E6E73] font-medium mt-1">从行为过程到认知归因，还原真实学习状态。</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => window.print()} className="px-4 py-2.5 bg-white border border-[#E5E1D8] rounded-[10px] text-[13px] font-bold text-[#1D1D1F] hover:bg-[#F5F5F7] transition-all flex items-center gap-2 shadow-sm">
            <Share2 className="w-4 h-4" /> 分享
          </button>
          <button className="px-4 py-2.5 bg-white border border-[#E5E1D8] rounded-[10px] text-[13px] font-bold text-[#1D1D1F] hover:bg-[#F5F5F7] transition-all flex items-center gap-2 shadow-sm">
            <Printer className="w-4 h-4" /> 导出 PDF
          </button>
          <button onClick={() => navigate("/app/practice?unit=1")} className="px-6 py-2.5 bg-[#1D1D1F] text-white rounded-[10px] text-[13px] font-bold hover:bg-black transition-all flex items-center gap-2 shadow-sm">
            <Zap className="w-4 h-4" /> 生成补救练习
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {shareMessage && <p role="status" className="lg:col-span-12 text-[14px] text-[#3A6EA5]">{shareMessage}</p>}

        {/* Left Column: Main Analysis (8/12) */}
        <div className="lg:col-span-8 space-y-8">
          
          {/* 1. Report Cover / Header Card */}
          <div className="bg-white border border-[#E5E1D8] rounded-[24px] shadow-sm overflow-hidden">
            <div className="bg-gradient-to-r from-[#FAFAFA] to-white p-8 border-b border-[#E5E1D8]">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                <InfoItem icon={<User className="w-3.5 h-3.5" />} label="学生" value={REPORT_DATA.student} />
                <InfoItem icon={<Target className="w-3.5 h-3.5" />} label="年级" value={REPORT_DATA.grade} />
                <InfoItem icon={<BookOpen className="w-3.5 h-3.5" />} label="练习单元" value={REPORT_DATA.unit} />
                <InfoItem icon={<Clock className="w-3.5 h-3.5" />} label="练习时间" value={REPORT_DATA.timestamp} />
              </div>
            </div>
            <div className="p-8">
              <div className="flex flex-col md:flex-row gap-8 items-start md:items-center">
                <div className="relative w-32 h-32 flex-shrink-0">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle cx="64" cy="64" r="58" stroke="currentColor" strokeWidth="12" fill="transparent" className="text-[#F5F5F7]" />
                    <circle cx="64" cy="64" r="58" stroke="currentColor" strokeWidth="12" fill="transparent" strokeDasharray={364.4} strokeDashoffset={364.4 * (1 - REPORT_DATA.stats.accuracy / 100)} className="text-[#34C759] transition-all duration-1000" />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-[28px] font-bold text-[#1D1D1F] leading-none">{REPORT_DATA.stats.accuracy}%</span>
                    <span className="text-[10px] font-bold text-[#86868B] uppercase mt-1">正确率</span>
                  </div>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-8 h-8 rounded-full bg-[#EBF5FF] flex items-center justify-center text-[#007AFF]">
                      <BrainCircuit className="w-5 h-5" />
                    </div>
                    <h3 className="text-[18px] font-bold text-[#1D1D1F]">智能诊断结论</h3>
                  </div>
                  <p className="text-[15px] text-[#1D1D1F] font-medium leading-relaxed bg-[#F5F5F7] p-5 rounded-[16px] border border-[#E5E1D8]/50">
                    {REPORT_DATA.conclusion}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 2. Key Metrics Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <MetricCard label="平均响应时长" value={`${REPORT_DATA.stats.avgDuration}s`} trend="偏慢 40%" trendColor="text-[#E58A00]" />
            <MetricCard label="重读次数" value={REPORT_DATA.stats.totalReplays} trend="频率较高" trendColor="text-[#E58A00]" />
            <MetricCard label="提示请求" value={REPORT_DATA.stats.totalHints} trend="存在依赖" trendColor="text-[#E58A00]" />
            <MetricCard label="触发诊断" value={REPORT_DATA.stats.diagnosticRules} trend="认知归因" trendColor="text-[#007AFF]" />
          </div>

          {/* 3. Weak Concept Focus */}
          <div className="bg-white border border-[#E5E1D8] rounded-[24px] shadow-sm p-8">
            <h3 className="text-[18px] font-bold text-[#1D1D1F] mb-6 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-[#E58A00]" /> 薄弱知识点诊断
            </h3>
            {REPORT_DATA.weakConcepts.map((concept, idx) => (
              <div key={idx} className="bg-[#FAFAFA] border border-[#E5E1D8] rounded-[20px] p-6 space-y-6">
                <div className="flex flex-col md:flex-row justify-between gap-4">
                  <div>
                    <span className="text-[11px] font-bold text-[#86868B] uppercase tracking-wider mb-1 block">{concept.type}</span>
                    <h4 className="text-[20px] font-bold text-[#1D1D1F]">{concept.name}</h4>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`px-3 py-1 rounded-full text-[12px] font-bold border ${
                      concept.severity === 'high' ? 'bg-[#FFEBEE] text-[#D84315] border-[#FFCDD2]' : 'bg-[#FFF3E0] text-[#E58A00] border-[#FFE082]'
                    }`}>
                      优先级: {concept.severity.toUpperCase()}
                    </span>
                    <span className="px-3 py-1 bg-white border border-[#E5E1D8] rounded-full text-[12px] font-bold text-[#1D1D1F]">
                      {concept.status}
                    </span>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <span className="text-[12px] font-bold text-[#86868B] block mb-2">关联错误词</span>
                      <div className="flex flex-wrap gap-2">
                        {concept.errorWords.map(word => (
                          <span key={word} className="px-3 py-1.5 bg-white border border-[#E5E1D8] rounded-[8px] text-[14px] font-bold text-[#1D1D1F] shadow-sm">{word}</span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <span className="text-[12px] font-bold text-[#86868B] block mb-2">触发原因</span>
                      <p className="text-[14px] font-medium text-[#1D1D1F]">{concept.trigger}</p>
                    </div>
                  </div>

                  {/* Evidence Chain inside the concept card */}
                  <div className="bg-white/50 border border-[#E5E1D8] rounded-[16px] p-4">
                    <span className="text-[12px] font-bold text-[#86868B] block mb-3 flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5" /> 诊断证据链
                    </span>
                    <div className="space-y-3">
                      {REPORT_DATA.evidenceChain.map((ev, i) => (
                        <div key={i} className="flex gap-2 items-start">
                          <div className="w-1.5 h-1.5 rounded-full bg-[#E58A00] mt-1.5 shrink-0"></div>
                          <span className="text-[13px] font-medium text-[#6E6E73]">{ev.content}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* 4. Typical Error Sample Interpretation */}
          <div className="bg-white border border-[#E5E1D8] rounded-[24px] shadow-sm p-8">
            <h3 className="text-[18px] font-bold text-[#1D1D1F] mb-6 flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-[#007AFF]" /> 典型错误案例解读
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="md:col-span-1 space-y-4">
                <div className="p-4 bg-[#F5F5F7] rounded-[16px] border border-[#E5E1D8]">
                  <span className="text-[11px] font-bold text-[#86868B] uppercase block mb-1">目标单词</span>
                  <span className="text-[20px] font-bold text-[#1D1D1F]">{REPORT_DATA.errorSample.word}</span>
                </div>
                <div className="p-4 bg-white border border-[#E5E1D8] rounded-[16px]">
                  <span className="text-[11px] font-bold text-[#86868B] uppercase block mb-1">学生作答</span>
                  <span className="text-[20px] font-bold text-[#D84315] underline decoration-wavy decoration-red-200">{REPORT_DATA.errorSample.studentAnswer}</span>
                </div>
                <div className="p-4 bg-white border border-[#E5E1D8] rounded-[16px]">
                  <span className="text-[11px] font-bold text-[#86868B] uppercase block mb-1">正确答案</span>
                  <span className="text-[20px] font-bold text-[#34C759]">{REPORT_DATA.errorSample.correctAnswer}</span>
                </div>
              </div>
              <div className="md:col-span-2 flex flex-col justify-center space-y-4">
                <div className="flex items-center gap-4 text-[13px] font-bold text-[#6E6E73]">
                  <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {REPORT_DATA.errorSample.signals.split(' / ')[0]}</span>
                  <span className="w-[1px] h-4 bg-[#E5E1D8]"></span>
                  <span className="flex items-center gap-1"><Volume2 className="w-3.5 h-3.5" /> {REPORT_DATA.errorSample.signals.split(' / ')[1]}</span>
                  <span className="w-[1px] h-4 bg-[#E5E1D8]"></span>
                  <span className="flex items-center gap-1"><HelpCircle className="w-3.5 h-3.5" /> {REPORT_DATA.errorSample.signals.split(' / ')[2]}</span>
                </div>
                <div className="p-5 bg-[#F5F5F7] rounded-[20px] border-l-[4px] border-l-[#007AFF]">
                  <span className="text-[12px] font-bold text-[#007AFF] block mb-2 tracking-wide uppercase">AI 专家点评</span>
                  <p className="text-[15px] font-medium text-[#1D1D1F] leading-relaxed italic">
                    “{REPORT_DATA.errorSample.interpretation}”
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Remediation & Summary (4/12) */}
        <div className="lg:col-span-4 space-y-8 lg:sticky lg:top-24">
          
          {/* 5. Parent Summary Card */}
          <div className="bg-[#1D1D1F] rounded-[24px] p-8 text-white shadow-xl relative overflow-hidden">
            <div className="absolute top-[-20px] right-[-20px] opacity-10">
              <MessageSquare className="w-32 h-32" />
            </div>
            <h3 className="text-[18px] font-bold mb-4 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#86E789]" /> 家长 / 教师导读
            </h3>
            <p className="text-[15px] text-white/90 font-medium leading-relaxed mb-6">
              {REPORT_DATA.humanSummary}
            </p>
            <div className="flex items-center gap-3 p-4 bg-white/10 rounded-[16px] backdrop-blur-sm">
              <div className="w-10 h-10 rounded-full bg-[#86E789] flex items-center justify-center text-[#1D1D1F]">
                <Zap className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <span className="text-[12px] font-bold block">推荐下一步行动</span>
                <span className="text-[14px] font-medium text-white/80">生成 a_e 迁移练习</span>
              </div>
            </div>
          </div>

          {/* 6. Remediation Roadmap */}
          <div className="bg-white border border-[#E5E1D8] rounded-[24px] shadow-sm p-8">
            <h3 className="text-[18px] font-bold text-[#1D1D1F] mb-6 flex items-center gap-2">
              <RefreshCw className="w-5 h-5 text-[#34C759]" /> 补救练习路线
            </h3>
            <div className="space-y-6">
              {REPORT_DATA.remediation.map((strategy, i) => (
                <div key={i} className="relative pl-6">
                  {/* Stepper line */}
                  {i !== REPORT_DATA.remediation.length - 1 && (
                    <div className="absolute left-[8px] top-6 bottom-[-24px] w-[2px] bg-[#E5E1D8]"></div>
                  )}
                  <div className="absolute left-0 top-1 w-4 h-4 rounded-full border-2 border-[#34C759] bg-white z-10"></div>
                  
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[14px] font-bold text-[#1D1D1F]">{strategy.type}</span>
                      <span className="text-[10px] font-bold text-[#86868B] uppercase tracking-wider">Priority {strategy.priority}</span>
                    </div>
                    <p className="text-[12px] text-[#6E6E73] font-medium leading-normal">{strategy.reason}</p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {strategy.words.map(w => (
                        <span key={w} className="px-2 py-0.5 bg-[#F5F5F7] text-[11px] font-bold text-[#1D1D1F] rounded-[4px] border border-[#E5E1D8]">{w}</span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            
            <button onClick={() => navigate("/app/practice?unit=1")} className="w-full mt-8 py-3 bg-[#F5F5F7] border border-[#E5E1D8] rounded-[12px] text-[13px] font-bold text-[#1D1D1F] hover:bg-[#E5E1D8] transition-colors flex items-center justify-center gap-2">
              使用推荐词生成练习 <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* 7. Bottom Navigation Link */}
          <div className="flex flex-col gap-3">
            <Link to="/app/records" className="w-full py-4 bg-white border border-[#E5E1D8] rounded-[16px] text-[14px] font-bold text-[#6E6E73] hover:text-[#1D1D1F] transition-all text-center flex items-center justify-center gap-2 group shadow-sm">
              <FileText className="w-4 h-4" /> 查看完整作答过程记录
              <ArrowRight className="w-4 h-4 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
            </Link>
            <Link to="/app/simulation" className="w-full py-4 bg-white border border-[#E5E1D8] rounded-[16px] text-[14px] font-bold text-[#6E6E73] hover:text-[#1D1D1F] transition-all text-center shadow-sm">
              返回拼写练习
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
};

// Internal Components
const InfoItem = ({ icon, label, value }: { icon: React.ReactNode, label: string, value: string }) => (
  <div className="flex flex-col">
    <div className="flex items-center gap-1.5 mb-1 text-[#86868B]">
      {icon}
      <span className="text-[10px] font-bold uppercase tracking-wider">{label}</span>
    </div>
    <span className="text-[15px] font-bold text-[#1D1D1F]">{value}</span>
  </div>
);

const MetricCard = ({ label, value, trend, trendColor }: { label: string, value: string | number, trend: string, trendColor: string }) => (
  <div className="bg-white border border-[#E5E1D8] rounded-[20px] p-5 shadow-sm hover:shadow-md transition-shadow">
    <span className="text-[11px] font-bold text-[#86868B] uppercase tracking-wider block mb-2">{label}</span>
    <div className="flex items-baseline gap-2">
      <span className="text-[24px] font-bold text-[#1D1D1F] tracking-tight">{value}</span>
      <span className={`text-[11px] font-bold ${trendColor}`}>{trend}</span>
    </div>
  </div>
);
