import { useState, useEffect, useRef } from 'react';
import { Sparkles, Paperclip, ArrowUp, Zap, PenTool, Code, Globe, FileText, BookmarkCheck, Bell, Menu, Users, ChevronDown, ChevronLeft, ChevronRight, CheckCircle2, BarChart2, Calendar, Mail, Layers, Star, Shield, Store, X, type LucideIcon } from 'lucide-react';
import type { SavedItem } from '../components/SavedPanel';
import Tooltip from '../components/Tooltip';
import { useTheme } from '../context/ThemeContext';
import { prepareAttachments, type AttachmentRole, type MessageAttachment } from '../types/conversation';
import AttachmentUploadButtons from '../components/AttachmentUploadButtons';

const MODES = ['회의록 문장정리', '이메일 문체변경', '번역', '보도자료'];

const MODE_STARTERS: Record<string, string[]> = {
  '회의록 문장정리': ['오늘 계약 검토 회의 내용을 정리해 줘', '안건 3개로 구성된 회의록 초안을 작성해 줘', '액션아이템만 따로 추출해 줄 수 있어?'],
  '이메일 문체변경': ['이 이메일을 정중한 격식체로 바꿔줘', '비격식 친근한 문체로 변환해 줘', '영어 이메일을 한국어 공문 스타일로 바꿔줘'],
  '번역':           ['이 영어 이메일을 자연스러운 한국어로 번역해 줘', '계약서 일부를 영어로 번역해 줘', '일본어 공문서를 번역해 줘'],
  '보도자료':       ['신제품 출시 보도자료를 작성해 줘', '이 내용을 언론 배포용 문체로 다듬어 줘', '보도자료 제목 후보 5개를 만들어 줘'],
};

type AssistantItem = { label: string; desc: string; icon: LucideIcon; color: string; bg: string; starters: string[]; isNew?: boolean; colored?: boolean };

const OFFICIAL_ASSISTANTS: AssistantItem[] = [
  { label: 'AI 글쓰기',    desc: '블로그·기획서·이메일 등 다양한 글 작성',   icon: PenTool,   color: '#8B5CF6', bg: '#F5F3FF', isNew: true, colored: true,
    starters: ['보도자료 초안을 작성해줘', '기획서 목차를 잡아줘', '이메일 초안을 써줘'] },
  { label: '코드 분석',    desc: '디버깅·최적화·리뷰로 코드 품질 향상',      icon: Code,      color: '#10B981', bg: '#ECFDF5', isNew: true,
    starters: ['이 코드의 버그를 찾아줘', 'React 컴포넌트 성능 개선해줘', 'SQL 쿼리 최적화해줘'] },
  { label: '번역',         desc: '다국어 고품질 번역, 자연스러운 문장',        icon: Globe,     color: '#3B82F6', bg: '#EFF6FF', colored: true,
    starters: ['이 영어 이메일을 한국어로 번역해줘', '계약서 일부를 영어로 번역해줘', '일본어 문서를 번역해줘'] },
  { label: '문서 요약',    desc: 'PDF·보고서·계약서를 핵심만 간추려 정리',    icon: FileText,  color: '#F59E0B', bg: '#FFFBEB',
    starters: ['이 PDF를 요약해줘', '보고서 핵심만 뽑아줘', '계약서 주요 조항 정리해줘'] },
  { label: '데이터 분석',  desc: '수치·차트·통계를 자동으로 정리·해석',       icon: BarChart2, color: '#4F46E5', bg: '#EEEEFF', isNew: true, colored: true,
    starters: ['이 데이터의 추이를 분석해줘', '월별 매출 차트를 만들어줘', '이상값을 찾아줘'] },
  { label: '회의록 정리',  desc: '회의 내용을 구조화해 핵심만 요약·정리',     icon: Calendar,  color: '#EC4899', bg: '#FDF2F8',
    starters: ['오늘 회의록을 정리해줘', '액션아이템만 뽑아줘', '결정 사항을 요약해줘'] },
  { label: '이메일 작성',  desc: '업무 목적에 맞는 이메일 초안 자동 생성',    icon: Mail,      color: '#0EA5E9', bg: '#F0F9FF', isNew: true, colored: true,
    starters: ['거절 이메일을 정중하게 써줘', '미팅 요청 이메일을 써줘', '감사 이메일 초안을 써줘'] },
  { label: '보도자료',     desc: '제품·서비스 출시 보도자료 전문 작성',        icon: Zap,       color: '#F97316', bg: '#FFF7ED',
    starters: ['신제품 출시 보도자료를 써줘', '이 내용을 언론 배포용으로 다듬어줘', '제목 후보 5개를 만들어줘'] },
];

const MY_ASSISTANTS: AssistantItem[] = [
  { label: '예산안 검토',  desc: '예산 항목별 적정성 검토 및 코멘트 생성',   icon: Shield,    color: '#4F46E5', bg: '#EEEEFF', colored: true,
    starters: ['이 예산안의 문제점을 찾아줘', '항목별 절감 방안을 제안해줘', '전년 대비 증감을 분석해줘'] },
  { label: '계약서 분석',  desc: '계약 조항 위험 요소 식별 및 요약',          icon: FileText,  color: '#10B981', bg: '#ECFDF5',
    starters: ['이 계약서의 불리한 조항을 찾아줘', '핵심 조항만 요약해줘', '위험 조항에 대안을 제안해줘'] },
  { label: '팀 일정관리',  desc: '팀 미팅·마감일 정리 및 알림 문구 생성',    icon: Calendar,  color: '#F59E0B', bg: '#FFFBEB', colored: true,
    starters: ['이번 주 팀 일정을 정리해줘', '마감 임박 항목을 알려줘', '회의 초대 문구를 써줘'] },
  { label: '주간 보고서',  desc: '업무 현황을 보고서 형식으로 자동 정리',     icon: Layers,    color: '#8B5CF6', bg: '#F5F3FF',
    starters: ['이번 주 업무를 보고서로 작성해줘', '주요 성과를 요약해줘', '다음 주 계획을 정리해줘'] },
  { label: '코드 분석',    desc: '디버깅·최적화·리뷰로 코드 품질 향상',      icon: Code,      color: '#10B981', bg: '#ECFDF5',
    starters: ['이 코드의 버그를 찾아줘', 'React 컴포넌트 성능 개선해줘', 'SQL 쿼리 최적화해줘'] },
];

const POPULAR_ASSISTANTS: AssistantItem[] = [
  { label: '회의록 정리',  desc: '회의 내용을 구조화해 핵심만 요약·정리',     icon: Calendar,  color: '#EC4899', bg: '#FDF2F8', colored: true,
    starters: ['오늘 회의록을 정리해줘', '액션아이템만 뽑아줘', '결정 사항을 요약해줘'] },
  { label: 'AI 글쓰기',    desc: '블로그·기획서·이메일 등 다양한 글 작성',   icon: PenTool,   color: '#8B5CF6', bg: '#F5F3FF', colored: true,
    starters: ['보도자료 초안을 작성해줘', '기획서 목차를 잡아줘', '이메일 초안을 써줘'] },
  { label: '문서 요약',    desc: 'PDF·보고서·계약서를 핵심만 간추려 정리',    icon: FileText,  color: '#F59E0B', bg: '#FFFBEB',
    starters: ['이 PDF를 요약해줘', '보고서 핵심만 뽑아줘', '계약서 주요 조항 정리해줘'] },
  { label: '데이터 분석',  desc: '수치·차트·통계를 자동으로 정리·해석',       icon: BarChart2, color: '#4F46E5', bg: '#EEEEFF', colored: true,
    starters: ['이 데이터의 추이를 분석해줘', '월별 매출 차트를 만들어줘', '이상값을 찾아줘'] },
  { label: '번역',         desc: '다국어 고품질 번역, 자연스러운 문장',        icon: Globe,     color: '#3B82F6', bg: '#EFF6FF',
    starters: ['이 영어 이메일을 한국어로 번역해줘', '계약서 일부를 영어로 번역해줘', '일본어 문서를 번역해줘'] },
  { label: '주간 보고서',  desc: '업무 현황을 보고서 형식으로 자동 정리',     icon: Layers,    color: '#8B5CF6', bg: '#F5F3FF',
    starters: ['이번 주 업무를 보고서로 작성해줘', '주요 성과를 요약해줘', '다음 주 계획을 정리해줘'] },
  { label: '이메일 작성',  desc: '업무 목적에 맞는 이메일 초안 자동 생성',    icon: Mail,      color: '#0EA5E9', bg: '#F0F9FF', colored: true,
    starters: ['거절 이메일을 정중하게 써줘', '미팅 요청 이메일을 써줘', '감사 이메일 초안을 써줘'] },
  { label: '계약서 분석',  desc: '계약 조항 위험 요소 식별 및 요약',          icon: FileText,  color: '#10B981', bg: '#ECFDF5',
    starters: ['이 계약서의 불리한 조항을 찾아줘', '핵심 조항만 요약해줘', '위험 조항에 대안을 제안해줘'] },
];

const HOME_ASSISTANTS = [...OFFICIAL_ASSISTANTS, ...MY_ASSISTANTS, ...POPULAR_ASSISTANTS];
const normalizeAssistantName = (name: string) => name.replace(/\s*비서$/u, '').replace(/\s+/g, ' ').trim();

export function getFavoriteAssistantItems(favorites: string[]): AssistantItem[] {
  return favorites.map((name) => {
    const normalizedName = normalizeAssistantName(name);
    const match = HOME_ASSISTANTS.find((assistant) => assistant.label === name)
      ?? HOME_ASSISTANTS.find((assistant) => normalizeAssistantName(assistant.label) === normalizedName);
    return match ? { ...match, label: name } : {
      label: name,
      desc: '비서마켓에서 즐겨찾기에 추가한 비서입니다.',
      icon: Star,
      color: '#D4930A',
      bg: '#FFFBEB',
      starters: [],
    };
  });
}

// 레거시 — ShortcutCard에서 계속 사용
const SHORTCUTS = POPULAR_ASSISTANTS;

function ShortcutCard({ label, desc, icon: Icon, color, bg, colored, onClick }: { label: string; desc: string; icon: LucideIcon; color: string; bg: string; starters: string[]; isNew?: boolean; colored?: boolean; onClick?: () => void }) {
  const [hovered, setHovered] = useState(false);
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const iconColored = colored || hovered;
  return (
    <Tooltip label="클릭하면 바로 대화" position="top">
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="relative flex w-full flex-col items-center text-center px-3 pt-4 pb-3 rounded-xl border transition-all duration-200"
      style={{
        backgroundColor: hovered
          ? (isDark ? `${color}22` : bg)
          : (isDark ? '#252237' : 'white'),
        borderColor: hovered ? `${color}55` : (isDark ? '#2E2B47' : '#E4E2F0'),
        boxShadow: hovered ? `0 4px 16px 0 ${color}22` : (colored ? `0 2px 8px 0 ${color}18` : 'none'),
        minHeight: '140px',
      }}
    >
      {/* icon */}
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center transition-colors duration-200 shrink-0"
        style={{ backgroundColor: iconColored ? (isDark ? `${color}33` : bg) : (isDark ? '#1A1726' : '#F4F3FC') }}
      >
        <Icon
          className="w-5 h-5 transition-colors duration-200"
          strokeWidth={1.8}
          style={{ color: iconColored ? color : '#A8A6C0' }}
        />
      </div>
      {/* label */}
      <span className="mt-2 text-sm font-semibold text-[#1A1826] leading-snug whitespace-nowrap">{label}</span>
      {/* desc — always visible */}
      <span className="mt-0.5 text-[10.5px] text-[#A8A6C0] leading-snug w-full px-1 break-keep line-clamp-2">
        {desc}
      </span>
    </button>
    </Tooltip>
  );
}

export default function HomeView({
  onOpenBriefing,
  onSubmit,
  onStartWithAssistant,
  savedItems = [],
  savedPanelOpen = false,
  onToggleSavedPanel,
  onToggleSidebar,
  sidebarOpen = true,
  notifPanelOpen = false,
  notifUnread = 0,
  onToggleNotifPanel,
  assistantOrder,
  favorites = [],
  onOpenOnboarding,
  onNavigate,
}: {
  onOpenBriefing?: () => void;
  onSubmit?: (text: string, attachments?: MessageAttachment[]) => void;
  onStartWithAssistant?: (ctx: { name: string; starters: string[]; desc?: string }, initialQuery?: string, attachments?: MessageAttachment[]) => void;
  savedItems?: SavedItem[];
  savedPanelOpen?: boolean;
  onToggleSavedPanel?: () => void;
  onToggleSidebar?: () => void;
  sidebarOpen?: boolean;
  notifPanelOpen?: boolean;
  notifUnread?: number;
  onToggleNotifPanel?: () => void;
  assistantOrder?: string[];
  favorites?: string[];
  onOpenOnboarding?: () => void;
  onNavigate?: (view: 'home' | 'market') => void;
}) {
  const [mode, setMode] = useState<number | null>(null);
  const [value, setValue] = useState('');

  interface FileEntry { id: number; file: File; role: AttachmentRole; }
  const [attachedFiles, setAttachedFiles] = useState<FileEntry[]>([]);
  const [attachmentNotice, setAttachmentNotice] = useState('');
  const nextId = useRef(0);

  const fmtSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes}B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)}KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)}MB`;
  };
  const templateCount = attachedFiles.filter(f => f.role === 'template').length;
  const knowledgeCount = attachedFiles.length - templateCount;

  const handleFileSelect = (incoming: File[], role: AttachmentRole) => {
    if (!incoming.length) return;
    const { files, notice } = prepareAttachments(attachedFiles, incoming, role);
    const fresh: FileEntry[] = files.map(entry => ({ ...entry, id: nextId.current++ }));
    setAttachmentNotice(notice);
    setAttachedFiles(prev => [...prev, ...fresh]);
  };
  const removeFile = (id: number) => {
    setAttachedFiles(prev => prev.filter(f => f.id !== id));
    setAttachmentNotice('');
  };

  const doSubmit = () => {
    if (!value.trim() && attachedFiles.length === 0) return;
    const attachments = attachedFiles.map(({ file, role }) => ({
      name: file.name,
      size: file.size,
      type: file.type,
      role,
    }));
    if (selectedAssistant) {
      onStartWithAssistant?.(
        { name: selectedAssistant, starters: MODE_STARTERS[selectedAssistant] ?? [], desc: undefined },
        value.trim(),
        attachments,
      );
    } else {
      onSubmit?.(value.trim(), attachments);
    }
    setValue('');
    setAttachedFiles([]);
    setAttachmentNotice('');
  };
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [selectedAssistant, setSelectedAssistant] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'official' | 'favorites' | 'mine' | 'popular'>('official');
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!assistantOpen) return;
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node))
        setAssistantOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [assistantOpen]);

  return (
    <div className="flex-1 flex flex-col h-full bg-white min-w-0">
      {/* Topbar */}
      <div className="h-12 flex items-center justify-between px-4 md:px-6 bg-white border-b border-[#E4E2F0] shrink-0">
        <button type="button" onClick={onToggleSidebar}
          aria-label={sidebarOpen ? '사이드바 접기' : '사이드바 펼치기'}
          className="p-1.5 rounded-lg text-[#A8A6C0] hover:text-[#4F46E5] hover:bg-[#F4F3FC] transition-colors">
          {sidebarOpen
            ? <ChevronLeft className="w-4 h-4" strokeWidth={2} />
            : <ChevronRight className="w-4 h-4" strokeWidth={2} />}
        </button>
        <div className="flex items-center gap-2 ml-auto">
          <Tooltip label="오늘의 AI 브리핑 보기" position="bottom">
            <button type="button" onClick={onOpenBriefing}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-semibold transition-colors shadow-sm shadow-[#4F46E5]/20">
              <Sparkles className="w-3.5 h-3.5" strokeWidth={1.8} />
              <span className="hidden sm:inline">브리핑</span>
            </button>
          </Tooltip>
          <Tooltip label="알림 센터 열기" position="bottom">
            <button type="button" onClick={onToggleNotifPanel}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition-all border ${
                notifPanelOpen
                  ? 'bg-[#EEEEFF] border-[#C7C3F7] text-[#4F46E5]'
                  : 'bg-white border-[#E4E2F0] text-[#6B6882] hover:border-[#C7C3F7] hover:text-[#4F46E5] hover:bg-[#F4F3FC]'
              }`}>
              <Bell className="w-3.5 h-3.5" strokeWidth={1.8} />
              <span className="hidden sm:inline">알림</span>
              {notifUnread > 0 && (
                <span className="text-[11px] font-bold px-1.5 py-0.5 rounded-full bg-[#4F46E5] text-white">
                  {notifUnread}
                </span>
              )}
            </button>
          </Tooltip>
          <Tooltip label="비서마켓 열기" position="bottom">
            <button type="button" onClick={() => onNavigate?.('market')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition-all border bg-white border-[#E4E2F0] text-[#6B6882] hover:border-[#C7C3F7] hover:text-[#4F46E5] hover:bg-[#F4F3FC]">
              <Store className="w-3.5 h-3.5" strokeWidth={1.8} />
              <span className="hidden sm:inline">비서마켓</span>
            </button>
          </Tooltip>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col items-center justify-start px-4 pb-6 pt-6 overflow-y-auto md:justify-center md:px-6 md:pb-6 md:pt-0" style={{ scrollbarWidth: 'none' }}>

        {/* Hero */}
        <div className="text-center mb-7">
          <h1 className="font-bold tracking-tight leading-[1.08]">
            <span className="block text-[32px] sm:text-[42px] md:text-[53px] text-[#1A1826]">안녕하세요, 김영호님</span>
            <span className="block text-[32px] sm:text-[42px] md:text-[53px]" style={{
              background: 'linear-gradient(120deg, #4F46E5 0%, #7C6FF7 100%)',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
            }}>
              무엇을 도와드릴까요?
            </span>
          </h1>
          <p className="mx-auto mt-4 max-w-[600px] break-keep text-sm leading-relaxed text-[#6B6882] sm:text-base">
            자연어로 업무를 입력하거나, 목적에 맞는 비서를 선택해 시작하세요.
          </p>
        </div>

        {/* 이용 안내 트리거 */}
        <button type="button" onClick={onOpenOnboarding}
          className="flex items-center gap-2 mb-5 px-4 py-2 rounded-full border border-[#E4E2F0] bg-white hover:border-[#C7C3F7] hover:bg-[#F4F3FC] hover:shadow-sm transition-all group text-sm text-[#6B6882] hover:text-[#4F46E5]">
          <span className="flex items-center gap-1.5">
            <span className="text-base">✨</span>
            <span className="font-semibold">이용 안내</span>
          </span>
          <span className="text-[#C7C3F7] group-hover:text-[#A8A6C0]">—</span>
          <span className="text-[#A8A6C0] group-hover:text-[#6B6882]">일반대화 · 데이터질의 · 비서 만들기 · 비서 사용법</span>
          <ChevronRight className="w-3.5 h-3.5 text-[#C7C3F7] group-hover:text-[#4F46E5] group-hover:translate-x-0.5 transition-transform" strokeWidth={2} />
        </button>

        {/* Input */}
        <div className="w-full max-w-[960px] mb-6">
          <div className="bg-white rounded-2xl border border-[#E4E2F0] shadow-sm hover:border-[#C7C3F7] focus-within:border-[#4F46E5] focus-within:shadow-[0_0_0_3px_rgba(79,70,229,0.08)] transition-all">
            {/* 첨부 파일 칩 */}
            {attachedFiles.length > 0 && (
              <>
              {templateCount > 0 && (
                <div className="flex items-start gap-2 rounded-t-2xl border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-[12px] font-medium text-amber-800" role="status">
                  <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  서식 1개 지정 — 출력의 구조·목차·문체 참조용이며, 내용 인용 대상에서 제외합니다.
                </div>
              )}
              <div className="flex flex-wrap gap-2 px-4 pt-3 pb-1">
                {attachedFiles.map(entry => {
                  const isTemplate = entry.role === 'template';
                  return (
                    <div key={entry.id} className={`flex w-full min-w-0 items-center gap-2 rounded-xl border px-3 py-2 sm:w-auto sm:max-w-[360px] ${isTemplate ? 'border-amber-500 bg-amber-50 text-amber-800' : 'border-[#E4E2F0] bg-white text-[#1A1826]'}`}>
                      <FileText className={`h-4 w-4 shrink-0 ${isTemplate ? 'text-amber-700' : 'text-[#8A87A3]'}`} />
                      <span className="min-w-0 flex-1 truncate text-[12px] font-semibold" title={`${entry.file.name} · ${fmtSize(entry.file.size)}`}>{entry.file.name}</span>
                      <span className={`shrink-0 rounded-md px-1.5 py-1 text-[11px] font-semibold ${isTemplate ? 'bg-amber-700 text-white' : 'bg-[#EEEEFF] text-[#4F46E5]'}`}>
                        {isTemplate ? '서식' : '지식'}
                      </span>
                      <button type="button" onClick={() => removeFile(entry.id)}
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md opacity-60 hover:bg-black/5 hover:opacity-100"
                        aria-label={`${entry.file.name} 첨부 제거`}>
                        <X className="h-3.5 w-3.5" strokeWidth={2} />
                      </button>
                    </div>
                  );
                })}
              </div>
              </>
            )}
            {attachmentNotice && (
              <p className="px-4 pt-1 text-[11px] font-medium text-[#B45309]" role="status">{attachmentNotice}</p>
            )}
            <textarea
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); doSubmit(); }
              }}
              className="w-full px-5 pt-4 pb-2 bg-transparent border-none outline-none text-[#1A1826] placeholder:text-[#A8A6C0] resize-none text-base leading-relaxed"
              placeholder={'내부 지침 및 매뉴얼에서 자료를 찾고 싶으신가요? 질문을 입력해주세요.\n아래 비서를 선택하시면, 비서와 대화할 수 있습니다.'}
              rows={3} aria-label="메시지 입력"
            />
            <div className="flex items-center justify-between px-4 pb-3">
              <div className="flex min-w-0 flex-wrap items-center gap-1">
                <AttachmentUploadButtons knowledgeCount={knowledgeCount} templateCount={templateCount} onSelect={handleFileSelect} />
                {attachedFiles.length > 0 && (
                  <span className="text-[11px] font-semibold text-[#4F46E5] ml-0.5">지식 {knowledgeCount} · 서식 {templateCount}</span>
                )}

                {/* 비서 선택 */}
                <div className="relative" ref={dropdownRef}>
                  <button type="button" onClick={() => setAssistantOpen(v => !v)}
                    className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11.5px] font-semibold transition-all border ${
                      selectedAssistant
                        ? 'bg-[#EEEEFF] border-[#C7C3F7] text-[#4F46E5]'
                        : assistantOpen
                          ? 'bg-[#F4F3FC] border-[#C7C3F7] text-[#4F46E5]'
                          : 'bg-transparent border-transparent text-[#A8A6C0] hover:text-[#4F46E5] hover:bg-[#F4F3FC]'
                    }`}>
                    <Users className="w-3.5 h-3.5 shrink-0" strokeWidth={1.8} />
                    <span>{selectedAssistant ?? '비서 선택'}</span>
                    <ChevronDown className="w-3 h-3 shrink-0 transition-transform" style={{ transform: assistantOpen ? 'rotate(180deg)' : 'none' }} />
                  </button>
                  {assistantOpen && (
                    <div className="absolute bottom-full left-0 mb-2 w-48 bg-white rounded-xl border border-[#E4E2F0] shadow-lg overflow-hidden z-30">
                      {[...(assistantOrder && assistantOrder.length > 0 ? assistantOrder : MODES)].reverse().map(a => (
                        <button key={a} type="button"
                          onClick={() => { setSelectedAssistant(selectedAssistant === a ? null : a); setAssistantOpen(false); }}
                          className={`w-full flex items-center gap-2 px-3 py-2.5 text-left text-[12.5px] font-medium transition-colors ${
                            selectedAssistant === a ? 'bg-[#EEEEFF] text-[#4F46E5]' : 'text-[#1A1826] hover:bg-[#F9F8FF]'
                          }`}>
                          {selectedAssistant === a
                            ? <CheckCircle2 className="w-3.5 h-3.5 text-[#4F46E5] shrink-0" strokeWidth={2} />
                            : <div className="w-3.5 h-3.5 shrink-0" />}
                          {a}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <Tooltip label="메시지 전송 (Enter)">
                <button type="button" aria-label="전송" onClick={doSubmit}
                  className="w-8 h-8 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] flex items-center justify-center text-white transition-colors shadow-sm shadow-[#4F46E5]/25">
                  <ArrowUp className="w-4 h-4" strokeWidth={2} />
                </button>
              </Tooltip>
            </div>
          </div>
        </div>



        {/* 비서 탭 */}
        <div className="w-full max-w-[960px] mt-8">
          {/* 탭 헤더 */}
          <div role="tablist" aria-label="비서 목록"
            className="flex items-center gap-1 mb-4 overflow-x-auto bg-[#F4F3FC] rounded-xl p-1"
            style={{ scrollbarWidth: 'none' }}>
            {([ 
              { key: 'official', label: '공식 비서' },
              { key: 'favorites', label: '즐겨찾는 비서' },
              { key: 'mine',     label: '내가 만든 비서' },
              { key: 'popular',  label: '많이 쓰는 비서' },
            ] as const).map(tab => (
              <button key={tab.key} type="button"
                onClick={() => setActiveTab(tab.key)}
                role="tab"
                aria-selected={activeTab === tab.key}
                className={`min-w-max flex-1 whitespace-nowrap px-2 py-1.5 rounded-lg text-[11px] sm:text-[13px] font-semibold transition-all duration-150 ${
                  activeTab === tab.key
                    ? 'bg-[#FAFAFE] text-[#4F46E5] shadow-sm'
                    : 'text-[#6B6882] hover:text-[#4F46E5]'
                }`}>
                {tab.label}
                {tab.key === 'official' && (
                  <span className="ml-1.5 inline-flex items-center px-1 py-0.5 rounded-full bg-[#4F46E5] text-white align-middle">
                    <Star className="w-2.5 h-2.5" />
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* 일반 탭은 최대 8개, 즐겨찾기는 전체 표시 */}
          {(() => {
            const list =
              activeTab === 'official' ? OFFICIAL_ASSISTANTS :
              activeTab === 'favorites' ? getFavoriteAssistantItems(favorites) :
              activeTab === 'mine'     ? MY_ASSISTANTS :
              POPULAR_ASSISTANTS;
            const visible = activeTab === 'favorites' ? list : list.slice(0, 8);
            return (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3" style={{ minHeight: 260 }}>
                {activeTab === 'favorites' && list.length === 0 ? (
                  <div className="col-span-full flex min-h-[260px] flex-col items-center justify-center rounded-xl border border-dashed border-[#DCD9EC] bg-white px-4 text-center">
                    <Star className="mb-2 h-6 w-6 text-[#D4930A]" strokeWidth={1.8} />
                    <p className="text-sm font-semibold text-[#1A1826]">즐겨찾는 비서가 없습니다</p>
                    <p className="mt-1 text-xs text-[#8A87A3]">비서마켓에서 비서를 즐겨찾기에 추가해 보세요.</p>
                    {onNavigate && (
                      <button type="button" onClick={() => onNavigate('market')}
                        className="mt-3 rounded-lg bg-[#EEEEFF] px-3 py-1.5 text-xs font-semibold text-[#4F46E5] transition-colors hover:bg-[#E4E2FF]">
                        비서마켓 둘러보기
                      </button>
                    )}
                  </div>
                ) : visible.map((s) => (
                  <div key={s.label} className="relative">
                    {activeTab === 'official' && s.isNew && (
                      <span className="absolute -top-1.5 -right-1.5 z-10 px-1.5 py-0.5 rounded-full bg-[#EF4444] text-white text-[10px] font-bold leading-none">
                        NEW
                      </span>
                    )}
                    <ShortcutCard {...s}
                      onClick={() => onStartWithAssistant?.({ name: s.label, starters: s.starters, desc: s.desc })}
                    />
                  </div>
                ))}
              </div>
            );
          })()}
        </div>

      </div>
    </div>
  );
}