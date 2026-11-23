import { useState, useEffect } from 'react';
import { X, ChevronLeft, ChevronRight, MessageSquare, Sparkles, Bot, Check, Plus, Search, FileText, BookmarkCheck, Settings, Moon, LogOut, BookOpen, ArrowUp, Users, Database } from 'lucide-react';

/* ─── 미니 화면 안내 말풍선 ──────────────────────────────── */
function ScreenBubble({
  children,
  color = '#4F46E5',
  tail = 'bottom-left',
  className = '',
}: {
  children: React.ReactNode;
  color?: string;
  tail?: 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right' | 'left' | 'right';
  className?: string;
}) {
  const tails: Record<string, string> = {
    'bottom-left':  'after:absolute after:bottom-[-12px] after:left-6 after:border-[8px] after:border-transparent after:border-t-[color:var(--bubble-color)]',
    'bottom-right': 'after:absolute after:bottom-[-12px] after:right-6 after:border-[8px] after:border-transparent after:border-t-[color:var(--bubble-color)]',
    'top-left':     'after:absolute after:top-[-12px]    after:left-6 after:border-[8px] after:border-transparent after:border-b-[color:var(--bubble-color)]',
    'top-right':    'after:absolute after:top-[-12px]    after:right-6 after:border-[8px] after:border-transparent after:border-b-[color:var(--bubble-color)]',
    'left':         'after:absolute after:left-[-12px]   after:top-1/2 after:-translate-y-1/2 after:border-[8px] after:border-transparent after:border-r-[color:var(--bubble-color)]',
    'right':        'after:absolute after:right-[-12px]  after:top-1/2 after:-translate-y-1/2 after:border-[8px] after:border-transparent after:border-l-[color:var(--bubble-color)]',
  };
  return (
    <div
      className={`relative inline-flex items-center rounded-xl px-2 py-1.5 text-[8px] font-bold leading-snug text-white shadow-lg ${tails[tail]} ${className}`}
      style={{ backgroundColor: color, ['--bubble-color' as string]: color }}
    >
      {children}
    </div>
  );
}

/* ─── 현재 화면 구조를 반영한 미니 앱 프레임 ─── */
function AppFrame({ children, title = '' }: { children: React.ReactNode; title?: string }) {
  const showMarketShortcut = title !== '비서마켓' && title !== '나만의 비서 만들기';
  return (
    <div className="flex h-full w-full overflow-hidden rounded-xl border border-[#E4E2F0] bg-white shadow-xl">
      <aside className="flex w-[126px] shrink-0 flex-col border-r border-[#E4E2F0] bg-[#F9F8FF]">
        <div className="flex h-8 items-center gap-1.5 border-b border-[#E4E2F0] px-2">
          <div className="flex h-4 w-4 items-center justify-center rounded bg-[#4F46E5] text-[7px] font-black text-white">J</div>
          <span className="text-[9px] font-bold text-[#1A1826]">JPDC AI</span>
          <Search className="ml-auto h-2.5 w-2.5 text-[#A8A6C0]" strokeWidth={2} />
        </div>
        <div className="space-y-1 px-2 pt-2">
          <div className="flex items-center gap-1 rounded-md bg-[#4F46E5] px-1.5 py-1 text-white">
            <Plus className="h-2.5 w-2.5" strokeWidth={2.5} />
            <span className="text-[8px] font-bold">새 대화 시작</span>
          </div>
          <div className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[#6B6882]">
            <BookmarkCheck className="h-2.5 w-2.5 text-[#A8A6C0]" strokeWidth={1.8} />
            <span className="text-[8px] font-semibold">저장목록</span>
          </div>
        </div>
        <div className="flex-1 overflow-hidden px-2 pt-2">
          <p className="mb-1 text-[7px] font-semibold uppercase tracking-widest text-[#A8A6C0]">오늘</p>
          <div className="rounded-md bg-[#EEEEFF] px-1.5 py-1 text-[7px] leading-snug text-[#4F46E5]">업무 지침을 찾아줘…</div>
          <div className="px-1.5 py-1 text-[7px] leading-snug text-[#6B6882]">월별 생산량을 알려줘…</div>
          <p className="mb-1 mt-2 text-[7px] font-semibold uppercase tracking-widest text-[#A8A6C0]">어제</p>
          <div className="px-1.5 py-1 text-[7px] leading-snug text-[#6B6882]">비서: 회의록 문장정리</div>
        </div>
        <div className="px-2 pb-1.5">
          <div className="flex items-center gap-1 rounded-md border border-[#E4E2F0] px-1.5 py-1 text-[7px] font-semibold text-[#6B6882]">
            <BookOpen className="h-2.5 w-2.5" /> 이용 매뉴얼
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-[#E4E2F0] px-2 py-2">
          <div className="flex items-center gap-1">
            <div className="flex h-4 w-4 items-center justify-center rounded-full bg-[#4F46E5] text-[7px] font-bold text-white">김</div>
            <span className="text-[7px] font-semibold text-[#1A1826]">김동현</span>
          </div>
          <div className="flex items-center gap-1 text-[#A8A6C0]">
            <Moon className="h-2.5 w-2.5" />
            <Settings className="h-2.5 w-2.5" />
            <LogOut className="h-2.5 w-2.5" />
          </div>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-white">
        <div className="flex h-8 shrink-0 items-center gap-1 border-b border-[#E4E2F0] px-2">
          <ChevronLeft className="h-2.5 w-2.5 shrink-0 text-[#A8A6C0]" />
          <span className="min-w-0 truncate text-[8px] font-semibold text-[#1A1826]">{title}</span>
          <div className="ml-auto flex shrink-0 items-center gap-1">
            <span className="rounded bg-[#4F46E5] px-1 py-0.5 text-[6.5px] font-semibold text-white">✦ 브리핑</span>
            <span className="rounded border border-[#E4E2F0] px-1 py-0.5 text-[6.5px] font-semibold text-[#6B6882]">알림</span>
            {showMarketShortcut && <span className="rounded border border-[#E4E2F0] px-1 py-0.5 text-[6.5px] font-semibold text-[#6B6882]">비서마켓</span>}
          </div>
        </div>
        <div className="relative min-h-0 flex-1 overflow-hidden">{children}</div>
      </div>
    </div>
  );
}

function MiniComposer() {
  return (
    <div className="rounded-lg border border-[#E4E2F0] bg-white px-2 py-1.5 shadow-sm">
      <p className="mb-1 text-[7px] leading-snug text-[#A8A6C0]">
        내부 지침 및 매뉴얼에서 자료를 찾고 싶으신가요?
      </p>
      <div className="flex items-center gap-1">
        <span className="rounded border border-[#E4E2F0] px-1 py-0.5 text-[6px] font-semibold text-[#4F46E5]">지식 첨부</span>
        <span className="rounded border border-amber-200 px-1 py-0.5 text-[6px] font-semibold text-amber-800">서식 첨부</span>
        <span className="ml-auto flex items-center gap-0.5 text-[6px] text-[#8A87A3]"><Users className="h-2 w-2" /> 비서 선택</span>
        <span className="flex h-4 w-4 items-center justify-center rounded bg-[#4F46E5] text-white"><ArrowUp className="h-2.5 w-2.5" /></span>
      </div>
    </div>
  );
}

/* ─── 비주얼 1: 홈 화면과 주요 메뉴 ─── */
function ChatVisual() {
  return (
    <AppFrame>
      <div className="flex h-full flex-col items-center justify-center gap-2 px-3 py-2">
        <div className="text-center leading-tight">
          <p className="text-[18px] font-bold text-[#1A1826]">무엇을</p>
          <p className="text-[18px] font-bold text-[#5B4BEA]">만들어볼까요?</p>
        </div>
        <div className="flex items-center gap-1 rounded-full border border-[#E4E2F0] px-2 py-1 text-[7px] font-semibold text-[#6B6882]">
          <Sparkles className="h-2.5 w-2.5 text-[#D4930A]" /> 이용 안내
          <span className="text-[#C7C3F7]">·</span> 일반대화 · 데이터질의 · 비서
        </div>
        <div className="w-full max-w-[350px]">
          <MiniComposer />
        </div>
        <div className="w-full max-w-[350px] rounded-lg bg-[#F4F3FC] p-1">
          <div className="grid grid-cols-3 gap-1 text-center text-[7px] font-semibold">
            <span className="rounded bg-white py-1 text-[#4F46E5] shadow-sm">공식 비서</span>
            <span className="py-1 text-[#6B6882]">내가 만든 비서</span>
            <span className="py-1 text-[#6B6882]">많이 쓰는 비서</span>
          </div>
        </div>
        <div className="flex w-full max-w-[350px] gap-1.5">
          {['회의록 정리', '번역', '문서 요약'].map(item => (
            <div key={item} className="flex-1 rounded-lg border border-[#E4E2F0] p-2 text-center text-[7px] font-semibold text-[#6B6882]">
              <Sparkles className="mx-auto mb-1 h-3 w-3 text-[#7C6FF7]" />{item}
            </div>
          ))}
        </div>
      </div>
    </AppFrame>
  );
}

/* ─── 비주얼 2: 내부 지침·매뉴얼 질의 ─── */
function RagVisual() {
  return (
    <AppFrame title="대화">
      <div className="flex h-full flex-col gap-1.5 px-2.5 py-2">
        <div className="flex justify-end">
          <div className="max-w-[78%] rounded-xl rounded-tr-sm bg-[#4F46E5] px-2.5 py-1.5 text-[8px] leading-snug text-white">
            도외 출장 일비랑 식비는 얼마야?
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-hidden rounded-lg border border-[#E4E2F0] bg-white p-2">
          <div className="mb-1 flex items-center gap-1 text-[7px] font-bold text-[#4F46E5]">
            <BookOpen className="h-2.5 w-2.5" /> 지침 질의
          </div>
          <p className="text-[7.5px] leading-relaxed text-[#4B4A63]">
            출장 지역과 직급에 따라 일비와 식비 기준이 달라집니다. 관련 지침의 해당 항목을 확인해 보세요.
          </p>
          <div className="mt-1.5 rounded-md bg-[#F9F8FF] px-1.5 py-1">
            <p className="mb-0.5 text-[6px] font-bold text-[#8A87A3]">참고 문서</p>
            <p className="text-[7px] text-[#4F46E5]">국내여비 업무 처리 지침 · 제4조</p>
          </div>
          <div className="mt-1.5 flex items-center gap-1">
            <span className="rounded bg-[#F4F3FC] px-1 py-0.5 text-[6px] font-semibold text-[#6B6882]">관련 비서</span>
            <span className="rounded border border-[#E4E2F0] px-1.5 py-1 text-[6.5px] text-[#4B4A63]">출장 안내 비서</span>
          </div>
        </div>
        <MiniComposer />
      </div>
    </AppFrame>
  );
}

/* ─── 비주얼 3: 운영 데이터 질의와 조회 해석 ─── */
function TagVisual() {
  return (
    <AppFrame title="대화">
      <div className="flex h-full flex-col gap-1.5 px-2.5 py-2">
        <div className="flex justify-end">
          <div className="max-w-[82%] rounded-xl rounded-tr-sm bg-[#4F46E5] px-2.5 py-1.5 text-[7px] leading-snug text-white">
            2026년 3월 삼다수 2L 팔레트 판매량 상위 5개 알려줘
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-hidden rounded-lg border border-[#E4E2F0] bg-white p-2">
          <div className="mb-1 flex items-center gap-1 text-[7px] font-bold text-[#5B4BEA]">
            <Database className="h-2.5 w-2.5" /> 운영 데이터 질의
          </div>
          <div className="rounded-md border border-[#C7C3F7] bg-[#F8F7FF] px-1.5 py-1">
            <p className="text-[6px] font-bold text-[#4F46E5]">조회 해석</p>
            <p className="mt-0.5 text-[7px] leading-snug text-[#4B4A63]">
              2026년 3월 · 삼다수 2L · 팔레트 기준 판매량 상위 5개를 조회합니다.
            </p>
          </div>
          <div className="mt-1 flex flex-wrap gap-1">
            {['연도 2026', '월 3월', '제품 삼다수 2L', '기준 팔레트', '상위 5개'].map(item => (
              <span key={item} className="rounded-full bg-[#F4F3FC] px-1.5 py-0.5 text-[6px] font-medium text-[#6B6882]">{item}</span>
            ))}
          </div>
          <div className="mt-1.5 overflow-hidden rounded-md border border-[#E4E2F0]">
            <div className="grid grid-cols-3 bg-[#F9F8FF] px-1.5 py-1 text-[6px] font-bold text-[#6B6882]">
              <span>제품</span><span>판매량</span><span>순위</span>
            </div>
            {['삼다수 2L · 1위', '삼다수 2L · 2위'].map(row => (
              <div key={row} className="grid grid-cols-3 border-t border-[#F0EEF8] px-1.5 py-1 text-[6px] text-[#4B4A63]">
                <span>삼다수 2L</span><span>예시 데이터</span><span>{row.slice(-2)}</span>
              </div>
            ))}
          </div>
        </div>
        <MiniComposer />
      </div>
    </AppFrame>
  );
}

/* ─── 비주얼 4: 비서 만들기 ─── */
function CreateVisual() {
  const [step, setStep] = useState(0);
  const labels = ['만들기 위치', '역할 입력', '초안 저장'];

  return (
    <AppFrame title={step === 0 ? '비서마켓' : '나만의 비서 만들기'}>
      <div className="relative h-full">
        <div className="h-full overflow-hidden px-3 pb-7 pt-2">
          {step === 0 && (
            <>
              <div className="flex items-center gap-2 overflow-hidden border-b border-[#E4E2F0] pb-1 text-[6px] font-semibold text-[#6B6882]">
                {['전체 비서', '추천·통계', '공개전 테스트 요청 비서', '내가 만든 모든 비서'].map((tab, i) => (
                  <span key={tab} className={`shrink-0 pb-1 ${i === 3 ? 'border-b-2 border-[#4F46E5] text-[#4F46E5]' : ''}`}>{tab}</span>
                ))}
              </div>
              <div className="mt-2 flex items-center gap-1.5">
                <div className="flex min-w-0 flex-1 items-center gap-1 rounded-md border border-[#E4E2F0] px-2 py-1.5 text-[6.5px] text-[#A8A6C0]">
                  <Search className="h-2.5 w-2.5" /> 비서 검색
                </div>
                <div className="flex shrink-0 items-center gap-1 rounded-md bg-[#4F46E5] px-2 py-1.5 text-[6.5px] font-bold text-white">
                  <Plus className="h-2.5 w-2.5" /> 나만의 비서 만들기
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {['회의록 문장정리', '내부 보고서 요약'].map(name => (
                  <div key={name} className="rounded-lg border border-[#E4E2F0] p-2">
                    <div className="mb-1 flex h-5 w-5 items-center justify-center rounded bg-[#F4F3FC] text-[#7C6FF7]"><Bot className="h-3 w-3" /></div>
                    <p className="text-[7px] font-bold text-[#1A1826]">{name}</p>
                    <p className="mt-1 text-[6px] text-[#A8A6C0]">내 비서 · 수정 · 복제</p>
                  </div>
                ))}
              </div>
              <div className="pointer-events-none absolute right-3" style={{ top: 'calc(38% - 1cm)' }}>
                <ScreenBubble color="#16A34A" tail="top-right" className="text-[8px]">이 탭에서 만들기를 시작</ScreenBubble>
              </div>
            </>
          )}
          {step === 1 && (
            <div className="mx-auto flex h-full max-w-[330px] flex-col justify-center gap-2">
              <div className="text-[7px] font-bold text-[#4F46E5]">1단계 · 한 줄 요청</div>
              <div className="rounded-lg bg-[#4F46E5] px-2.5 py-2 text-[7px] leading-snug text-white">
                회의록에서 결정사항과 담당자별 할 일을 정리하는 비서를 만들어줘.
              </div>
              <div className="flex gap-1.5">
                <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EEF0FF]"><Sparkles className="h-3 w-3 text-[#4F46E5]" /></div>
                <div className="rounded-lg border border-[#E4E2F0] bg-[#F9F8FF] px-2 py-1.5 text-[7px] leading-snug text-[#4B4A63]">
                  요청한 역할에 맞춰 비서 초안을 만들게요. 필요한 내용을 더 구체적으로 적어도 됩니다.
                </div>
              </div>
              <div className="rounded-lg border border-[#E4E2F0] px-2 py-2 text-[7px] text-[#A8A6C0]">
                만들고 싶은 비서를 한 줄로 설명해 주세요…
              </div>
            </div>
          )}
          {step === 2 && (
            <div className="mx-auto flex h-full max-w-[340px] flex-col justify-center gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[7px] font-bold text-[#4F46E5]">2단계 · 확인·수정</span>
                <span className="rounded bg-[#4F46E5] px-2 py-1 text-[6px] font-bold text-white">저장</span>
              </div>
              {[
                ['비서 이름', '회의록 액션아이템 정리'],
                ['설명', '회의 내용에서 결정사항과 담당자별 할 일을 정리합니다.'],
                ['지침', '회의 내용을 읽고 결정사항, 담당자, 기한을 구분해 정리하세요.'],
              ].map(([label, value]) => (
                <div key={label} className="rounded-md border border-[#E4E2F0] px-2 py-1.5">
                  <p className="mb-0.5 text-[6px] font-bold text-[#8A87A3]">{label}</p>
                  <p className="line-clamp-1 text-[7px] text-[#4B4A63]">{value}</p>
                </div>
              ))}
              <p className="text-[6px] text-[#A8A6C0]">저장 전에 초안을 확인하고 필요한 내용을 수정하세요.</p>
            </div>
          )}
        </div>
        <div className="absolute bottom-1.5 left-0 right-0 flex items-center justify-center gap-3">
          <button type="button" aria-label="이전 만들기 단계" disabled={step === 0} onClick={() => setStep(value => value - 1)}
            className="flex h-5 w-5 items-center justify-center rounded-full border border-[#E4E2F0] bg-white text-[#4F46E5] disabled:opacity-30">
            <ChevronLeft className="h-3 w-3" />
          </button>
          <div className="flex items-center gap-1.5">
            {labels.map((label, i) => (
              <button key={label} type="button" onClick={() => setStep(i)} aria-label={label}
                className={`h-1.5 rounded-full transition-all ${i === step ? 'w-5 bg-[#4F46E5]' : 'w-1.5 bg-[#D8D6E8]'}`} />
            ))}
          </div>
          <button type="button" aria-label="다음 만들기 단계" disabled={step === labels.length - 1} onClick={() => setStep(value => value + 1)}
            className="flex h-5 w-5 items-center justify-center rounded-full border border-[#E4E2F0] bg-white text-[#4F46E5] disabled:opacity-30">
            <ChevronRight className="h-3 w-3" />
          </button>
        </div>
      </div>
    </AppFrame>
  );
}

/* ─── 비주얼 5: 비서 찾기와 대화 시작 ─── */
function UseVisual() {
  const [step, setStep] = useState(0);
  const labels = ['비서 찾기', '상세 확인'];

  return (
    <AppFrame title="비서마켓">
      <div className="relative h-full">
        <div className="h-full overflow-hidden px-3 pb-7 pt-2">
          {step === 0 ? (
            <>
              <div className="flex items-center gap-2 overflow-hidden border-b border-[#E4E2F0] pb-1 text-[6px] font-semibold text-[#6B6882]">
                {['전체 비서', '추천·통계', '공개전 테스트 요청 비서', '내가 만든 모든 비서'].map((tab, i) => (
                  <span key={tab} className={`shrink-0 pb-1 ${i === 0 ? 'border-b-2 border-[#4F46E5] text-[#4F46E5]' : ''}`}>{tab}</span>
                ))}
              </div>
              <div data-testid="assistant-market-search" className="relative mt-2 flex items-center gap-1.5 rounded-md border border-[#E4E2F0] px-2 py-1.5 text-[6.5px] text-[#A8A6C0]">
                <Search className="h-2.5 w-2.5" /> 비서 이름, 기능, 카테고리로 검색
                <div data-testid="assistant-market-search-callout" className="pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ left: 'calc(50% - 3cm)' }}>
                  <ScreenBubble color="#16A34A" tail="top-left" className="whitespace-nowrap text-[8px]">상단의 비서마켓에서 찾기</ScreenBubble>
                </div>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                {['회의록 문장정리', '문서 요약 비서', '번역 비서'].map(name => (
                  <div key={name} className="rounded-lg border border-[#E4E2F0] p-1.5">
                    <div className="mb-1 flex h-5 w-5 items-center justify-center rounded bg-[#F4F3FC]"><Bot className="h-3 w-3 text-[#7C6FF7]" /></div>
                    <p className="line-clamp-1 text-[6.5px] font-bold text-[#1A1826]">{name}</p>
                    <p className="mt-1 text-[6px] text-[#A8A6C0]">상세 보기</p>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="relative flex h-full items-center justify-center rounded-lg bg-[#F4F3FC]/70 p-4">
              <div className="w-full max-w-[270px] rounded-xl border border-[#E4E2F0] bg-white p-3 shadow-lg">
                <div className="mb-2 flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F4F3FC]"><Bot className="h-4 w-4 text-[#4F46E5]" /></div>
                  <div>
                    <p className="text-[8px] font-bold text-[#1A1826]">회의록 문장정리</p>
                    <p className="text-[6px] text-[#A8A6C0]">회의 내용을 체계적으로 정리</p>
                  </div>
                </div>
                <p className="mb-2 text-[7px] leading-snug text-[#6B6882]">비서 설명과 예시 질문을 확인한 뒤 대화를 시작할 수 있습니다.</p>
                <div className="rounded-md bg-[#4F46E5] px-2 py-1.5 text-center text-[7px] font-bold text-white">💬 채팅 시작</div>
              </div>
            </div>
          )}
        </div>
        <div className="absolute bottom-1.5 left-0 right-0 flex items-center justify-center gap-3">
          <button type="button" aria-label="이전 비서 사용 단계" disabled={step === 0} onClick={() => setStep(value => value - 1)}
            className="flex h-5 w-5 items-center justify-center rounded-full border border-[#E4E2F0] bg-white text-[#16A34A] disabled:opacity-30">
            <ChevronLeft className="h-3 w-3" />
          </button>
          <div className="flex items-center gap-1.5">
            {labels.map((label, i) => (
              <button key={label} type="button" onClick={() => setStep(i)} aria-label={label}
                className={`h-1.5 rounded-full transition-all ${i === step ? 'w-5 bg-[#16A34A]' : 'w-1.5 bg-[#D8D6E8]'}`} />
            ))}
          </div>
          <button type="button" aria-label="다음 비서 사용 단계" disabled={step === labels.length - 1} onClick={() => setStep(value => value + 1)}
            className="flex h-5 w-5 items-center justify-center rounded-full border border-[#E4E2F0] bg-white text-[#16A34A] disabled:opacity-30">
            <ChevronRight className="h-3 w-3" />
          </button>
        </div>
      </div>
    </AppFrame>
  );
}

/* ─── 스텝 정의 ─────────────────────────────────────────── */
interface StepDef {
  icon: React.ElementType;
  iconColor: string;
  iconBg: string;
  title: string;
  subtitle: string;
  tips: string[];
  visual: React.ReactNode;
}

const STEPS: StepDef[] = [
  {
    icon: MessageSquare,
    iconColor: '#4F46E5',
    iconBg: '#EEF0FF',
    title: '홈 화면과 주요 메뉴',
    subtitle: '대화를 시작하고 자주 쓰는 메뉴를 찾아보세요',
    tips: [
      '왼쪽에는 새 대화 시작, 저장목록, 대화 기록이 있습니다.',
      '화면 위쪽에는 브리핑, 알림, 비서마켓이 있습니다.',
      '사이드바 아래에서 이용 매뉴얼과 개인 설정을 열 수 있습니다.',
      '홈 입력창 아래에서 지식·서식 파일을 첨부하거나 비서를 선택할 수 있어요.',
    ],
    visual: <ChatVisual />,
  },
  {
    icon: FileText,
    iconColor: '#0891B2',
    iconBg: '#ECFEFF',
    title: '사내 지침 검색',
    subtitle: '평소처럼 질문하면 관련 문서와 함께 답변합니다',
    tips: [
      '질의 유형을 따로 고르지 않고 질문을 입력하면 내부 지침·매뉴얼을 검색합니다.',
      '답변에 표시된 참고 문서와 출처를 함께 확인하세요.',
      '파일이 필요하면 지식 첨부(최대 10개)와 서식 첨부(최대 1개)를 구분해 선택합니다.',
      '예시 질의 → 도외 출장 일비랑 식비는 얼마야? / 직무관련자한테 받을 수 있는 선물 한도는?',
    ],
    visual: <RagVisual />,
  },
  {
    icon: Database,
    iconColor: '#7C3AED',
    iconBg: '#F5F3FF',
    title: '운영 데이터 조회',
    subtitle: '질문에서 읽어낸 조회 조건을 답변에서 확인하세요',
    tips: [
      '월별 생산량이나 생산 일지처럼 업무 데이터를 자연어로 질문합니다.',
      '답변의 조회 해석에서 연도·월·제품·용량·기준·순위 조건을 확인하세요.',
      '조건이 의도와 다르면 질문을 구체적으로 바꾸어 다시 요청하세요.',
      '예시 질의 → 2026년 3월 삼다수 2L를 팔레트 기준으로 판매량 상위 5개 알려줘',
    ],
    visual: <TagVisual />,
  },
  {
    icon: Sparkles,
    iconColor: '#EF4444',
    iconBg: '#FEF2F2',
    title: '나만의 비서 만들기',
    subtitle: '비서마켓에서 만들기를 열고 초안을 확인하세요',
    tips: [
      '화면 위쪽의 비서마켓을 열고 내가 만든 모든 비서 탭으로 이동합니다.',
      '+ 나만의 비서 만들기를 누른 뒤 만들고 싶은 역할을 한 문장으로 입력합니다.',
      'AI가 만든 초안을 확인하고 이름·설명·지침을 수정한 뒤 저장합니다.',
    ],
    visual: <CreateVisual />,
  },
  {
    icon: Bot,
    iconColor: '#16A34A',
    iconBg: '#F0FDF4',
    title: '비서 사용하기',
    subtitle: '홈 화면 또는 비서마켓에서 원하는 비서를 선택하세요',
    tips: [
      '홈 입력창의 비서 선택 메뉴나 공식·내가 만든·많이 쓰는 비서 목록에서 고를 수 있습니다.',
      '전체 목록을 보려면 화면 위쪽의 비서마켓을 열고 비서 카드를 선택하세요.',
      '상세 정보에서 채팅 시작을 누르면 해당 비서와 대화가 시작됩니다.',
    ],
    visual: <UseVisual />,
  },
];

/* ─── 메인 모달 ─────────────────────────────────────────── */
export default function OnboardingModal({ onClose }: { onClose: () => void }) {
  const [current, setCurrent] = useState(0);
  const step = STEPS[current];
  const isLast = current === STEPS.length - 1;

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && current < STEPS.length - 1) setCurrent(c => c + 1);
      if (e.key === 'ArrowLeft' && current > 0) setCurrent(c => c - 1);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [current, onClose]);

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/55 backdrop-blur-[2px]" onClick={onClose} />

      <div className="relative bg-white rounded-3xl shadow-2xl shadow-black/25 border border-[#E4E2F0] w-full max-w-2xl overflow-hidden flex flex-col"
        style={{ maxHeight: '92vh' }}>

        {/* 닫기 */}
        <button type="button" onClick={onClose}
          className="absolute top-4 right-4 z-10 w-8 h-8 rounded-xl flex items-center justify-center text-[#A8A6C0] hover:text-[#4F46E5] hover:bg-[#EEF0FF] transition-colors">
          <X className="w-4 h-4" strokeWidth={2} />
        </button>

        {/* 헤더 */}
        <div className="px-6 pt-6 pb-0 shrink-0">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: step.iconBg }}>
              <step.icon className="w-5 h-5" strokeWidth={1.8} style={{ color: step.iconColor }} />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[#A8A6C0] uppercase tracking-widest">
                {current + 1} / {STEPS.length}
              </p>
              <h2 className="text-lg font-bold text-[#1A1826] leading-tight">{step.title}</h2>
            </div>
          </div>
          <p className="text-sm text-[#6B6882] ml-12">{step.subtitle}</p>

          {/* 진행 바 */}
          <div className="flex gap-1.5 mt-4">
            {STEPS.map((_, i) => (
              <button key={i} type="button" onClick={() => setCurrent(i)}
                className="h-1 rounded-full transition-all duration-300 cursor-pointer"
                style={{
                  flex: i === current ? 3 : 1,
                  backgroundColor: i <= current ? step.iconColor : '#E4E2F0',
                  opacity: i > current ? 0.4 : 1,
                }} />
            ))}
          </div>
        </div>

        {/* 현재 화면 안내 */}
        <div className="mx-6 mt-4 rounded-2xl overflow-hidden shrink-0 shadow-lg" style={{ height: 300 }}>
          {step.visual}
        </div>

        {/* 팁 */}
        <div className="px-6 pt-4 pb-2 flex-1 overflow-y-auto" style={{ scrollbarWidth: 'none' }}>
          <ul className="space-y-2">
            {step.tips.map((tip, i) => {
              if (tip.startsWith('예시 질의 →')) {
                const queries = tip.replace('예시 질의 → ', '').split(' / ');
                return (
                  <li key={i} className="mt-1 rounded-xl border p-3 space-y-1.5"
                    style={{ borderColor: `${step.iconColor}33`, backgroundColor: `${step.iconColor}0D` }}>
                    <p className="text-[10px] font-bold uppercase tracking-wide mb-1" style={{ color: step.iconColor }}>예시 질의</p>
                    {queries.map((q, qi) => (
                      <div key={qi} className="flex items-center gap-2 rounded-lg px-3 py-1.5 bg-white shadow-sm border"
                        style={{ borderColor: `${step.iconColor}22` }}>
                        <span className="text-base leading-none" style={{ color: step.iconColor }}>💬</span>
                        <p className="text-[12.5px] font-medium text-[#2D2B45] leading-snug">{q}</p>
                      </div>
                    ))}
                  </li>
                );
              }
              return (
                <li key={i} className="flex gap-2.5 items-start">
                  <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-px text-[10px] font-bold text-white"
                    style={{ backgroundColor: step.iconColor }}>
                    {i + 1}
                  </div>
                  <p className="text-sm text-[#4B4A63] leading-snug">{tip}</p>
                </li>
              );
            })}
          </ul>
        </div>

        {/* 네비게이션 */}
        <div className="px-6 py-4 border-t border-[#F0EEF8] flex items-center justify-between shrink-0">
          <button type="button"
            onClick={() => current > 0 ? setCurrent(c => c - 1) : onClose()}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-[#6B6882] hover:text-[#4F46E5] hover:bg-[#F4F3FC] transition-colors">
            {current > 0 ? <><ChevronLeft className="w-4 h-4" strokeWidth={2} />이전</> : <>건너뛰기</>}
          </button>

          <div className="flex gap-1.5">
            {STEPS.map((_, i) => (
              <button key={i} type="button" onClick={() => setCurrent(i)}
                className="rounded-full transition-all duration-200"
                style={{
                  width: i === current ? 20 : 6,
                  height: 6,
                  backgroundColor: i === current ? step.iconColor : '#E4E2F0',
                }} />
            ))}
          </div>

          <button type="button"
            onClick={() => isLast ? onClose() : setCurrent(c => c + 1)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold text-white transition-colors"
            style={{ backgroundColor: step.iconColor }}>
            {isLast ? <>시작하기 <Check className="w-4 h-4" strokeWidth={2.5} /></> : <>다음 <ChevronRight className="w-4 h-4" strokeWidth={2} /></>}
          </button>
        </div>
      </div>
    </div>
  );
}
