import { useEffect, useMemo, useState } from 'react';
import type { ChangeEvent, FormEvent, ReactNode, SyntheticEvent, KeyboardEvent as ReactKeyboardEvent, MouseEvent as ReactMouseEvent } from 'react';
import { createSeedData } from './data';
import type { AppData, CardKind, CardStatus, ClinicalCase, ClinicalTest, FlashcardItem, KnowledgeCard, QuizQuestion, Rating, ReviewRecord } from './types';

const STORAGE_KEY = 'medirecall_app_v1';
const MATCH_PAIRS = [
  { id: 'muscle-supra', left: 'Cơ trên gai', right: 'Dạng vai · Jobe / Empty Can' },
  { id: 'muscle-infra', left: 'Cơ dưới gai', right: 'Xoay ngoài · Thần kinh trên vai' },
  { id: 'muscle-teres-minor', left: 'Cơ tròn bé', right: 'Xoay ngoài · Thần kinh nách' },
  { id: 'muscle-subscap', left: 'Cơ dưới vai', right: 'Xoay trong · Belly-Press / Lift-off' },
];
const uid = () => (globalThis.crypto?.randomUUID?.() ?? `id-${Date.now()}-${Math.random().toString(36).slice(2)}`);
const shuffle = <T,>(items: T[]) => [...items].sort(() => Math.random() - 0.5);
const formatDate = (timestamp: number) => new Date(timestamp).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
const formatTime = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
const typeLabel = (kind: CardKind) => ({ muscle: 'Cơ / gân', test: 'Nghiệm pháp', concept: 'Khái niệm' })[kind];

function loadData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedData();
    const parsed = JSON.parse(raw) as AppData;
    if (!parsed || !Array.isArray(parsed.courses) || !Array.isArray(parsed.lessons) || !Array.isArray(parsed.cards)) return createSeedData();
    return { ...createSeedData(), ...parsed, reviews: parsed.reviews ?? {}, sessions: parsed.sessions ?? [], settings: parsed.settings ?? { dailyTarget: 15 } };
  } catch {
    return createSeedData();
  }
}

function toFlashcards(cards: KnowledgeCard[]): FlashcardItem[] {
  const result: FlashcardItem[] = [];
  cards.forEach((card) => {
    const fields: Array<[string, string, string, string]> = [
      ['origin', 'Nguyên ủy', `Nguyên ủy của ${card.title} ở đâu?`, card.origin],
      ['insertion', 'Bám tận', `${card.title} bám tận ở đâu?`, card.insertion],
      ['pathway', 'Đường đi', `Mô tả đường đi của gân ${card.title}.`, card.pathway],
      ['function', 'Chức năng', `Chức năng chính của ${card.title} là gì?`, card.function],
      ['innervation', 'Thần kinh', `${card.title} nhận chi phối thần kinh nào?`, card.innervation],
    ];
    fields.forEach(([key, topic, question, answer]) => {
      if (answer.trim()) result.push({ id: `${card.id}:${key}`, cardId: card.id, lessonId: card.lessonId, title: card.title, topic, question, answer, });
    });
    card.tests.forEach((test) => {
      const key = `test-${test.id}`;
      result.push({
        id: `${card.id}:${key}`, cardId: card.id, lessonId: card.lessonId, title: card.title, topic: test.name,
        question: `Nghiệm pháp ${test.name}: tư thế, cách thực hiện và dấu hiệu dương tính là gì?`,
        answer: `Mục tiêu: ${test.target}\nTư thế: ${test.position}\nCách thực hiện: ${test.procedure}\nDấu hiệu dương tính: ${test.positiveFinding}\nÝ nghĩa: ${test.interpretation}\nGiới hạn: ${test.limitations}`,
      });
    });
  });
  return result;
}

function getReviewRecord(data: AppData, id: string): ReviewRecord {
  return data.reviews[id] ?? { dueAt: 0, intervalDays: 0, ease: 2.5, reviewCount: 0 };
}

function App() {
  const [data, setData] = useState<AppData>(loadData);
  const [view, setView] = useState('dashboard');
  const [activeLessonId, setActiveLessonId] = useState(data.lessons[0]?.id ?? '');
  const [lessonTab, setLessonTab] = useState('overview');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState('');
  const [modal, setModal] = useState<{ type: string; id?: string; courseId?: string } | null>(null);
  const [reviewItems, setReviewItems] = useState<FlashcardItem[]>([]);
  const [reviewIndex, setReviewIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [quizItems, setQuizItems] = useState<QuizQuestion[]>([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizSelected, setQuizSelected] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);
  const [gameMode, setGameMode] = useState<'menu' | 'match' | 'speed' | 'case'>('menu');
  const [matchLeft, setMatchLeft] = useState<string | null>(null);
  const [matchDone, setMatchDone] = useState<string[]>([]);
  const [matchWrong, setMatchWrong] = useState(0);
  const [matchRightOrder, setMatchRightOrder] = useState<string[]>(() => shuffle(MATCH_PAIRS.map((pair) => pair.id)));
  const [speedSeconds, setSpeedSeconds] = useState(60);
  const [speedIndex, setSpeedIndex] = useState(0);
  const [speedScore, setSpeedScore] = useState(0);
  const [speedQuestions, setSpeedQuestions] = useState<QuizQuestion[]>([]);
  const [speedDone, setSpeedDone] = useState(false);
  const [caseIndex, setCaseIndex] = useState(0);
  const [caseSelected, setCaseSelected] = useState<number | null>(null);
  const [studySeconds, setStudySeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }
    catch { notify('Không thể lưu dữ liệu. Hãy xuất JSON để sao lưu.'); }
  }, [data]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!timerRunning) return;
    const timer = window.setInterval(() => setStudySeconds((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [timerRunning]);

  useEffect(() => {
    if (gameMode !== 'speed' || speedDone) return;
    const timer = window.setInterval(() => setSpeedSeconds((s) => {
      if (s <= 1) { window.clearInterval(timer); setSpeedDone(true); return 0; }
      return s - 1;
    }), 1000);
    return () => window.clearInterval(timer);
  }, [gameMode, speedDone]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (view !== 'review' || !reviewItems.length) return;
      if (event.code === 'Space') { event.preventDefault(); setRevealed(true); }
      if (revealed && ['1', '2', '3', '4'].includes(event.key)) rateCurrent(({ '1': 'again', '2': 'hard', '3': 'good', '4': 'easy' } as Record<string, Rating>)[event.key]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [view, reviewItems, reviewIndex, revealed, data]);

  const notify = (message: string) => setToast(message);
  const activeLesson = data.lessons.find((lesson) => lesson.id === activeLessonId);
  const lessonCards = data.cards.filter((card) => card.lessonId === activeLessonId);
  const allFlashcards = useMemo(() => toFlashcards(data.cards), [data.cards]);
  const dueFlashcards = useMemo(() => allFlashcards.filter((item) => getReviewRecord(data, item.id).dueAt <= Date.now()), [allFlashcards, data.reviews]);
  const mastered = allFlashcards.filter((item) => getReviewRecord(data, item.id).intervalDays >= 7).length;
  const mastery = allFlashcards.length ? Math.round((mastered / allFlashcards.length) * 100) : 0;
  const reviewCurrent = reviewItems[reviewIndex];
  const quizCurrent = quizItems[quizIndex];
  const cases = data.cases.filter((item) => item.lessonId === activeLessonId);
  const currentCase = cases[caseIndex % Math.max(cases.length, 1)];

  function navigate(next: string) {
    setView(next);
    if (next !== 'games') setGameMode('menu');
  }

  function startReview(lessonId?: string) {
    const pool = toFlashcards(data.cards.filter((card) => !lessonId || card.lessonId === lessonId));
    const due = shuffle(pool.filter((item) => getReviewRecord(data, item.id).dueAt <= Date.now()));
    if (!due.length) { notify('Chưa có thẻ nào đến hạn. Bạn có thể học trước hoặc làm quiz.'); setView('review'); setReviewItems([]); return; }
    setReviewItems(due); setReviewIndex(0); setRevealed(false); setView('review');
  }

  function rateCurrent(rating: Rating) {
    const current = reviewCurrent;
    if (!current) return;
    const previous = getReviewRecord(data, current.id);
    const next: ReviewRecord = { ...previous, reviewCount: previous.reviewCount + 1, lastReviewed: Date.now() };
    if (rating === 'again') { next.dueAt = Date.now() + 10 * 60 * 1000; next.intervalDays = 0; next.ease = Math.max(1.3, previous.ease - 0.2); }
    if (rating === 'hard') { next.intervalDays = Math.max(1, Math.round(previous.intervalDays ? previous.intervalDays * 1.2 : 1)); next.dueAt = Date.now() + next.intervalDays * 86400000; next.ease = Math.max(1.3, previous.ease - 0.15); }
    if (rating === 'good') { next.intervalDays = Math.max(3, Math.round(previous.intervalDays ? previous.intervalDays * previous.ease : 3)); next.dueAt = Date.now() + next.intervalDays * 86400000; next.ease = Math.min(3.2, previous.ease + 0.05); }
    if (rating === 'easy') { next.intervalDays = Math.max(7, Math.round(previous.intervalDays ? previous.intervalDays * previous.ease * 1.3 : 7)); next.dueAt = Date.now() + next.intervalDays * 86400000; next.ease = Math.min(3.2, previous.ease + 0.15); }
    setData((currentData) => ({ ...currentData, reviews: { ...currentData.reviews, [current.id]: next } }));
    if (reviewIndex + 1 >= reviewItems.length) {
      setData((currentData) => ({ ...currentData, sessions: [{ id: uid(), date: Date.now(), type: 'flashcard', count: reviewItems.length }, ...currentData.sessions] }));
      setReviewItems([]); setReviewIndex(0); setRevealed(false); notify('Hoàn thành lượt ôn tập. Rất tốt!');
    } else { setReviewIndex((index) => index + 1); setRevealed(false); }
  }

  function startQuiz(lessonId?: string) {
    const pool = data.questions.filter((question) => !lessonId || question.lessonId === lessonId);
    if (!pool.length) { notify('Cụm bài này chưa có câu hỏi.'); return; }
    setQuizItems(shuffle(pool).slice(0, Math.min(10, pool.length)));
    setQuizIndex(0); setQuizSelected(null); setQuizScore(0); setQuizDone(false); setView('quiz');
  }

  function answerQuiz(index: number) {
    if (quizSelected !== null || !quizCurrent) return;
    setQuizSelected(index);
    if (index === quizCurrent.answerIndex) setQuizScore((score) => score + 1);
  }

  function nextQuiz() {
    if (quizIndex + 1 >= quizItems.length) {
      setQuizDone(true);
      setData((currentData) => ({ ...currentData, sessions: [{ id: uid(), date: Date.now(), type: 'quiz', count: quizItems.length, correct: quizScore }, ...currentData.sessions] }));
    } else { setQuizIndex((index) => index + 1); setQuizSelected(null); }
  }

  function openModal(type: string, id?: string, courseId?: string) { setModal({ type, id, courseId }); }
  function closeModal() { setModal(null); }

  function saveCourse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    const title = String(form.get('title') ?? '').trim(); const description = String(form.get('description') ?? '').trim();
    if (!title) return notify('Hãy nhập tên môn học.');
    if (modal?.id) setData((current) => ({ ...current, courses: current.courses.map((item) => item.id === modal.id ? { ...item, title, description } : item) }));
    else setData((current) => ({ ...current, courses: [...current.courses, { id: uid(), title, description }] }));
    closeModal(); notify('Đã lưu môn học.');
  }

  function saveLesson(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    const title = String(form.get('title') ?? '').trim(); const description = String(form.get('description') ?? '').trim(); const courseId = String(form.get('courseId') ?? '');
    if (!title || !courseId) return notify('Hãy nhập tên cụm bài và chọn môn học.');
    if (modal?.id) setData((current) => ({ ...current, lessons: current.lessons.map((item) => item.id === modal.id ? { ...item, title, description, courseId } : item) }));
    else { const id = uid(); setData((current) => ({ ...current, lessons: [...current.lessons, { id, courseId, title, description, createdAt: Date.now() }] })); setActiveLessonId(id); }
    closeModal(); notify('Đã lưu cụm bài học.');
  }

  function parseTests(value: string): ClinicalTest[] {
    return value.split('\n').map((line, index) => line.trim()).filter(Boolean).map((line, index) => {
      const parts = line.split('|').map((part) => part.trim());
      return { id: `test-${index}-${uid()}`, name: parts[0] || 'Nghiệm pháp', target: parts[1] || '', position: parts[2] || '', procedure: parts[3] || '', positiveFinding: parts[4] || '', interpretation: parts[5] || '', limitations: parts[6] || '' };
    });
  }

  function serializeTests(tests: ClinicalTest[]) {
    return tests.map((item) => [item.name, item.target, item.position, item.procedure, item.positiveFinding, item.interpretation, item.limitations].join(' | ')).join('\n');
  }

  function saveCard(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    const text = (key: string) => String(form.get(key) ?? '').trim();
    const title = text('title'); if (!title) return notify('Hãy nhập tên thẻ kiến thức.');
    const card: KnowledgeCard = {
      id: modal?.id ?? uid(), lessonId: text('lessonId'), title, kind: text('kind') as CardKind,
      origin: text('origin'), insertion: text('insertion'), pathway: text('pathway'), function: text('function'), innervation: text('innervation'),
      tests: parseTests(text('tests')), memoryHook: text('memoryHook'), commonConfusion: text('commonConfusion'), source: text('source'),
      status: text('status') as CardStatus, notes: text('notes'), imageUrl: text('imageUrl'),
    };
    setData((current) => ({ ...current, cards: modal?.id ? current.cards.map((item) => item.id === modal.id ? card : item) : [...current.cards, card] }));
    closeModal(); notify('Đã lưu thẻ kiến thức.');
  }

  function saveQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    const options = String(form.get('options') ?? '').split('\n').map((item) => item.trim()).filter(Boolean);
    const answerIndex = Number(form.get('answerIndex')) - 1;
    if (!String(form.get('prompt') ?? '').trim() || options.length < 2 || answerIndex < 0 || answerIndex >= options.length) return notify('Kiểm tra câu hỏi, lựa chọn và số thứ tự đáp án đúng.');
    const question: QuizQuestion = { id: modal?.id ?? uid(), lessonId: String(form.get('lessonId')), prompt: String(form.get('prompt')).trim(), options, answerIndex, explanation: String(form.get('explanation') ?? '').trim(), relatedCardIds: [] };
    setData((current) => ({ ...current, questions: modal?.id ? current.questions.map((item) => item.id === modal.id ? question : item) : [...current.questions, question] }));
    closeModal(); notify('Đã lưu câu hỏi.');
  }

  function deleteLesson(id: string) {
    if (!window.confirm('Xóa cụm bài này và toàn bộ thẻ/câu hỏi/ca lâm sàng liên quan?')) return;
    setData((current) => ({ ...current, lessons: current.lessons.filter((item) => item.id !== id), cards: current.cards.filter((item) => item.lessonId !== id), questions: current.questions.filter((item) => item.lessonId !== id), cases: current.cases.filter((item) => item.lessonId !== id) }));
    if (activeLessonId === id) setActiveLessonId(data.lessons.find((item) => item.id !== id)?.id ?? '');
    notify('Đã xóa cụm bài.');
  }

  function deleteCard(id: string) {
    if (!window.confirm('Bạn chắc chắn muốn xóa thẻ kiến thức này?')) return;
    setData((current) => ({ ...current, cards: current.cards.filter((item) => item.id !== id) })); notify('Đã xóa thẻ.');
  }

  function exportData() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob); const anchor = document.createElement('a');
    anchor.href = url; anchor.download = `medirecall-backup-${new Date().toISOString().slice(0, 10)}.json`; anchor.click(); URL.revokeObjectURL(url); notify('Đã xuất bản sao lưu JSON.');
  }

  function importData(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AppData;
        if (!Array.isArray(parsed.courses) || !Array.isArray(parsed.lessons) || !Array.isArray(parsed.cards) || !Array.isArray(parsed.questions)) throw new Error('invalid');
        if (!window.confirm('Nhập dữ liệu sẽ thay thế dữ liệu hiện tại. Bạn đã sao lưu dữ liệu cũ chưa? Tiếp tục?')) return;
        setData({ ...createSeedData(), ...parsed, reviews: parsed.reviews ?? {}, sessions: parsed.sessions ?? [], settings: parsed.settings ?? { dailyTarget: 15 } });
        setView('dashboard'); notify('Đã nhập dữ liệu thành công.');
      } catch { notify('File JSON không hợp lệ hoặc không phải bản sao lưu MediRecall.'); }
    };
    reader.readAsText(file); event.target.value = '';
  }

  function saveCase(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    const options = String(form.get('options') ?? '').split('\n').map((item) => item.trim()).filter(Boolean);
    const answerIndex = Number(form.get('answerIndex')) - 1;
    const title = String(form.get('title') ?? '').trim();
    const prompt = String(form.get('prompt') ?? '').trim();
    if (!title || !prompt || options.length < 2 || answerIndex < 0 || answerIndex >= options.length) return notify('Kiểm tra tên ca, câu hỏi, lựa chọn và đáp án đúng.');
    const item: ClinicalCase = { id: modal?.id ?? uid(), lessonId: String(form.get('lessonId')), title, scenario: String(form.get('scenario') ?? '').trim(), prompt, options, answerIndex, explanation: String(form.get('explanation') ?? '').trim(), relatedCardIds: [] };
    setData((current) => ({ ...current, cases: modal?.id ? current.cases.map((entry) => entry.id === modal.id ? item : entry) : [...current.cases, item] }));
    setCaseIndex(0); setCaseSelected(null); closeModal(); notify('Đã lưu ca lâm sàng.');
  }

  function deleteCase(id: string) {
    if (!window.confirm('Xóa ca lâm sàng này?')) return;
    setData((current) => ({ ...current, cases: current.cases.filter((item) => item.id !== id) }));
    setCaseIndex(0); setCaseSelected(null); notify('Đã xóa ca lâm sàng.');
  }

  function deleteCourse(id: string) {
    if (!window.confirm('Xóa môn học này cùng tất cả cụm bài, thẻ, câu hỏi và ca lâm sàng bên trong?')) return;
    const lessonIds = data.lessons.filter((item) => item.courseId === id).map((item) => item.id);
    setData((current) => ({ ...current, courses: current.courses.filter((item) => item.id !== id), lessons: current.lessons.filter((item) => item.courseId !== id), cards: current.cards.filter((item) => !lessonIds.includes(item.lessonId)), questions: current.questions.filter((item) => !lessonIds.includes(item.lessonId)), cases: current.cases.filter((item) => !lessonIds.includes(item.lessonId)) }));
    if (lessonIds.includes(activeLessonId)) setActiveLessonId('');
    notify('Đã xóa môn học.');
  }

  function startMatch() { setGameMode('match'); setMatchLeft(null); setMatchDone([]); setMatchWrong(0); setMatchRightOrder(shuffle(MATCH_PAIRS.map((pair) => pair.id))); }
  function matchSelectRight(id: string) {
    if (!matchLeft || matchDone.includes(id)) return;
    if (matchLeft === id) { setMatchDone((done) => [...done, id]); notify('Ghép đúng!'); }
    else { setMatchWrong((wrong) => wrong + 1); notify('Chưa đúng, hãy thử lại.'); }
    setMatchLeft(null);
  }

  function startSpeed() {
    if (!data.questions.length) return notify('Chưa có câu hỏi để chơi.');
    setSpeedQuestions(shuffle(data.questions)); setSpeedSeconds(60); setSpeedIndex(0); setSpeedScore(0); setSpeedDone(false); setGameMode('speed');
  }
  function answerSpeed(index: number) {
    const question = speedQuestions[speedIndex % speedQuestions.length];
    if (index === question.answerIndex) setSpeedScore((score) => score + 1);
    setSpeedIndex((value) => value + 1);
  }

  function startCases() { setGameMode('case'); setCaseIndex(0); setCaseSelected(null); }
  function answerCase(index: number) { if (caseSelected !== null || !currentCase) return; setCaseSelected(index); }
  function nextCase() { setCaseIndex((index) => index + 1); setCaseSelected(null); }

  function renderHeader(eyebrow: string, title: string, description: string, action?: ReactNode) {
    return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action && <div className="heading-actions">{action}</div>}</div>;
  }

  function renderDashboard() {
    return <>
      {renderHeader('BẮT ĐẦU HỌC', 'Học chủ động, nhớ lâu hơn', 'Biến kiến thức y khoa thành những đơn vị nhỏ, dễ truy hồi và dễ ôn tập.', <button className="button primary" onClick={() => startReview()}>↻ Ôn tập ({dueFlashcards.length})</button>)}
      <div className="stats-grid">
        <Stat icon="▣" label="Thẻ đến hạn ôn" value={dueFlashcards.length} hint="Theo lịch ôn tập của bạn" />
        <Stat icon="▤" label="Thẻ ghi nhớ" value={allFlashcards.length} hint="Được tạo từ kiến thức đã nhập" />
        <Stat icon="◔" label="Đã thành thạo" value={`${mastery}%`} hint={`${mastered} thẻ có khoảng ôn ≥ 7 ngày`} />
        <Stat icon="✦" label="Phiên học" value={data.sessions.length} hint="Số phiên học đã hoàn thành" />
      </div>
      <div className="two-columns">
        <section className="panel"><div className="panel-title-row"><div><h2>Tiếp tục học</h2><p>Các cụm bài học của bạn</p></div><button className="button ghost small" onClick={() => navigate('library')}>Xem tất cả →</button></div>
          <div className="lesson-list">{data.lessons.map((lesson) => {
            const cards = data.cards.filter((card) => card.lessonId === lesson.id);
            const flashcards = toFlashcards(cards);
            const learned = flashcards.filter((item) => getReviewRecord(data, item.id).intervalDays >= 7).length;
            const percent = flashcards.length ? Math.round(learned / flashcards.length * 100) : 0;
            const due = flashcards.filter((item) => getReviewRecord(data, item.id).dueAt <= Date.now()).length;
            return <div className="lesson-row" key={lesson.id}><div className="lesson-row-main"><strong>{lesson.title}</strong><span>{cards.length} chủ đề · {due} thẻ đến hạn</span><div className="progress"><span style={{ width: `${percent}%` }} /></div></div><button className="button small" onClick={() => { setActiveLessonId(lesson.id); navigate('lesson'); }}>Mở bài</button></div>;
          })}{!data.lessons.length && <Empty text="Chưa có cụm bài học. Hãy tạo bài đầu tiên." />}</div>
        </section>
        <section className="panel"><h2>Lộ trình ghi nhớ</h2><p>Mục tiêu học mỗi ngày: {data.settings.dailyTarget} phút</p><div className="progress-label"><b>Mức độ thành thạo</b><b>{mastery}%</b></div><div className="progress large"><span style={{ width: `${mastery}%` }} /></div><div className="divider" /><div className="split-stat"><div><b>{dueFlashcards.length}</b><span>Thẻ cần ôn</span></div><button className="button primary" onClick={() => startReview()}>Bắt đầu ôn</button></div><div className="divider" /><div className="split-stat"><div><b>{data.questions.length}</b><span>Câu hỏi kiểm tra</span></div><button className="button ghost" onClick={() => startQuiz()}>Làm quiz</button></div></section>
      </div>
      <section className="panel"><h2>Chọn cách học</h2><div className="quick-grid"><QuickAction icon="▣" title="Flashcard" text="Tự nhớ trước khi lật đáp án." onClick={() => startReview()} /><QuickAction icon="☑" title="Kiểm tra nhanh" text="Trắc nghiệm và giải thích ngay." onClick={() => startQuiz()} /><QuickAction icon="♧" title="Game ghi nhớ" text="Nối cặp, thử thách và ca lâm sàng." onClick={() => navigate('games')} /></div></section>
      <p className="disclaimer">Công cụ hỗ trợ học tập, không thay thế giáo trình, hướng dẫn lâm sàng hoặc đánh giá của người hướng dẫn.</p>
    </>;
  }

  function renderLibrary() {
    return <>
      {renderHeader('THƯ VIỆN', 'Kho bài học', 'Tổ chức kiến thức theo môn học → cụm bài → thẻ ghi nhớ.', <button className="button primary" onClick={() => openModal('course')}>＋ Tạo môn học</button>)}
      {data.courses.map((course) => {
        const lessons = data.lessons.filter((lesson) => lesson.courseId === course.id);
        return <section className="panel" key={course.id}><div className="panel-title-row"><div><h2>{course.title}</h2><p>{course.description} · {lessons.length} cụm bài</p><div className="inline-actions"><button className="text-button" onClick={() => openModal('course', course.id)}>Sửa môn học</button><button className="text-button danger-text" onClick={() => deleteCourse(course.id)}>Xóa môn học</button></div></div><button className="button primary small" onClick={() => openModal('lesson', undefined, course.id)}>＋ Thêm cụm bài</button></div>
          <div className="lesson-list">{lessons.map((lesson) => <div className="lesson-row" key={lesson.id}><div className="lesson-row-main"><strong>{lesson.title}</strong><span>{data.cards.filter((card) => card.lessonId === lesson.id).length} thẻ kiến thức · {data.questions.filter((question) => question.lessonId === lesson.id).length} câu hỏi</span></div><div className="inline-actions"><button className="button small" onClick={() => { setActiveLessonId(lesson.id); setLessonTab('overview'); navigate('lesson'); }}>Mở bài →</button><button className="button ghost small" onClick={() => openModal('lesson', lesson.id)}>Sửa</button><button className="button danger small" onClick={() => deleteLesson(lesson.id)}>Xóa</button></div></div>)}{!lessons.length && <Empty text="Môn học này chưa có cụm bài. Hãy thêm cụm bài đầu tiên." />}</div>
          <div className="course-actions"><button className="text-button" onClick={() => openModal('course', course.id)}>Sửa thông tin môn học</button></div>
        </section>;
      })}
      {!data.courses.length && <Empty text="Chưa có môn học nào. Tạo môn học để bắt đầu." />}
    </>;
  }

  function renderLesson() {
    if (!activeLesson) return <Empty text="Chưa chọn cụm bài học." action={<button className="button primary" onClick={() => navigate('library')}>Mở kho bài học</button>} />;
    const tabs = [{ id: 'overview', label: 'Tổng quan' }, { id: 'anatomy', label: 'Giải phẫu' }, { id: 'function', label: 'Chức năng' }, { id: 'tests', label: 'Nghiệm pháp' }, { id: 'flashcards', label: 'Flashcards' }, { id: 'quiz', label: 'Câu hỏi' }];
    const visibleCards = lessonTab === 'anatomy' ? lessonCards.filter((card) => card.kind === 'muscle') : lessonTab === 'tests' ? lessonCards.filter((card) => card.tests.length) : lessonTab === 'function' ? lessonCards.filter((card) => card.function) : lessonCards;
    return <>
      {renderHeader('CỤM BÀI HỌC', activeLesson.title, activeLesson.description, <><button className="button primary" onClick={() => startReview(activeLesson.id)}>↻ Ôn cụm bài</button><button className="button" onClick={() => openModal('card')}>＋ Thêm thẻ</button></>)}
      <div className="lesson-metrics"><div><b>{lessonCards.length}</b><span>Thẻ kiến thức</span></div><div><b>{toFlashcards(lessonCards).filter((item) => getReviewRecord(data, item.id).dueAt <= Date.now()).length}</b><span>Thẻ đến hạn</span></div><div><b>{data.questions.filter((item) => item.lessonId === activeLesson.id).length}</b><span>Câu hỏi</span></div></div>
      <div className="tab-list">{tabs.map((tab) => <button key={tab.id} className={lessonTab === tab.id ? 'selected' : ''} onClick={() => setLessonTab(tab.id)}>{tab.label}</button>)}</div>
      {lessonTab === 'overview' && <>
        <section className="panel"><div className="panel-title-row"><div><h2>Bản đồ kiến thức</h2><p>Học mỗi cơ theo sáu câu hỏi cốt lõi.</p></div><span className="tag warning">Mẫu học tập – cần đối chiếu giáo trình</span></div>
          <div className="six-grid">{['Ở đâu?','Đi như thế nào?','Làm gì?','Ai chi phối?','Khám thế nào?','Kết quả nói lên điều gì?'].map((item, index) => <div className="six-item" key={item}><span>{String(index + 1).padStart(2, '0')}</span><b>{item}</b><small>{['Nguyên ủy và bám tận','Đường đi gân','Chức năng vận động','Thần kinh và rễ','Tư thế và cách làm test','Dương tính, ý nghĩa, giới hạn'][index]}</small></div>)}</div>
        </section>
        <section className="panel"><h2>Hình minh họa</h2><p>Hình tham khảo được thêm từ nội dung bạn gửi. Có thể thay bằng hình giải phẫu khác khi cập nhật bài học.</p><img className="reference-image" src="/shoulder-reference.webp" alt="Hình tham khảo giải phẫu nhóm cơ vai" onError={(event: SyntheticEvent<HTMLImageElement>) => { event.currentTarget.style.display = 'none'; }} /><p className="caption">Ảnh tham khảo nhóm cơ vai do người học cung cấp.</p></section>
        <div className="cards-grid">{lessonCards.map((card) => <KnowledgeCardPreview key={card.id} card={card} onEdit={() => openModal('card', card.id)} onDelete={() => deleteCard(card.id)} onStudy={() => startReview(card.lessonId)} />)}</div>
      </>}
      {(lessonTab === 'anatomy' || lessonTab === 'function' || lessonTab === 'tests') && <div className="cards-grid">{visibleCards.map((card) => <KnowledgeCardPreview key={card.id} card={card} onEdit={() => openModal('card', card.id)} onDelete={() => deleteCard(card.id)} onStudy={() => startReview(card.lessonId)} showMode={lessonTab} />)}{!visibleCards.length && <Empty text="Chưa có nội dung trong mục này." />}</div>}
      {lessonTab === 'flashcards' && <section className="panel"><h2>Flashcard trong cụm bài</h2><p>Ứng dụng tự tạo câu hỏi truy hồi từ sáu trường kiến thức của từng cơ và từng nghiệm pháp.</p><div className="progress-label"><b>Tổng thẻ</b><b>{toFlashcards(lessonCards).length}</b></div><button className="button primary" onClick={() => startReview(activeLesson.id)}>Bắt đầu lượt ôn</button><div className="divider" />{toFlashcards(lessonCards).slice(0, 12).map((item) => <div className="simple-row" key={item.id}><div><b>{item.title}</b><span>{item.topic} · {getReviewRecord(data, item.id).intervalDays ? `Ôn lại sau ${getReviewRecord(data, item.id).intervalDays} ngày` : 'Chưa có lịch ôn'}</span></div><span className="tag">Flashcard</span></div>)}</section>}
      {lessonTab === 'quiz' && <section className="panel"><div className="panel-title-row"><div><h2>Ngân hàng câu hỏi</h2><p>{data.questions.filter((item) => item.lessonId === activeLesson.id).length} câu hỏi có giải thích.</p></div><div className="inline-actions"><button className="button" onClick={() => openModal('question')}>＋ Thêm câu hỏi</button><button className="button primary" onClick={() => startQuiz(activeLesson.id)}>Làm kiểm tra →</button></div></div>{data.questions.filter((item) => item.lessonId === activeLesson.id).map((question) => <div className="question-preview" key={question.id}><b>{question.prompt}</b><span>{question.explanation}</span><div className="inline-actions"><button className="text-button" onClick={() => openModal('question', question.id)}>Sửa</button><button className="text-button danger-text" onClick={() => { if (window.confirm('Xóa câu hỏi này?')) setData((current) => ({ ...current, questions: current.questions.filter((item) => item.id !== question.id) })); }}>Xóa</button></div></div>)}</section>}
      <p className="disclaimer">“Viêm quanh khớp vai” là thuật ngữ bao quát nhiều tình trạng. Không dùng một nghiệm pháp riêng lẻ để kết luận chẩn đoán; cần kết hợp bệnh sử, AROM, PROM, sức cơ và đánh giá lâm sàng.</p>
    </>;
  }

  function renderReview() {
    if (!reviewItems.length || !reviewCurrent) return <>{renderHeader('ACTIVE RECALL', 'Bạn đã hoàn thành lượt ôn!', 'Hiện chưa có thẻ nào trong lượt ôn. Bạn có thể học trước hoặc làm bài kiểm tra.')}<section className="panel empty-state"><div className="empty-icon">✦</div><h2>Không còn thẻ trong lượt ôn</h2><p>Hãy quay lại khi đến lịch ôn tiếp theo hoặc mở cụm bài để học trước.</p><button className="button primary" onClick={() => navigate('library')}>Mở kho bài học</button></section></>;
    const record = getReviewRecord(data, reviewCurrent.id);
    return <>{renderHeader('ACTIVE RECALL', 'Ôn tập bằng flashcard', `Thẻ ${reviewIndex + 1}/${reviewItems.length} · Hãy tự trả lời trước khi xem đáp án.`, <button className="button ghost" onClick={() => { setReviewItems(shuffle(reviewItems)); setReviewIndex(0); setRevealed(false); }}>Trộn thẻ</button>)}
      <div className="progress large"><span style={{ width: `${(reviewIndex / reviewItems.length) * 100}%` }} /></div>
      <section className="flashcard"><div className="flashcard-meta"><span className="tag">{reviewCurrent.topic}</span><span>{reviewCurrent.title}</span></div><div className="flashcard-body"><div className="eyebrow">CÂU HỎI</div><h2>{reviewCurrent.question}</h2>{revealed ? <div className="flashcard-answer"><b>Đáp án</b><p>{reviewCurrent.answer}</p></div> : <button className="button primary" onClick={() => setRevealed(true)}>Hiện đáp án</button>}</div><div className="flashcard-footer"><span>Đã ôn {record.reviewCount} lần · Khoảng ôn hiện tại: {record.intervalDays} ngày</span><span>Phím tắt: Space · 1–4</span></div></section>
      {revealed && <div className="rating-grid"><button className="rating again" onClick={() => rateCurrent('again')}><b>1 · Chưa nhớ</b><span>Ôn lại sau 10 phút</span></button><button className="rating hard" onClick={() => rateCurrent('hard')}><b>2 · Khó</b><span>Ôn lại sau khoảng 1 ngày</span></button><button className="rating good" onClick={() => rateCurrent('good')}><b>3 · Tốt</b><span>Ôn lại sau khoảng 3 ngày</span></button><button className="rating easy" onClick={() => rateCurrent('easy')}><b>4 · Dễ</b><span>Ôn lại sau khoảng 7 ngày</span></button></div>}
    </>;
  }

  function renderQuiz() {
    if (!quizItems.length) return <>{renderHeader('KIỂM TRA', 'Kiểm tra kiến thức', 'Luyện truy hồi kiến thức bằng câu hỏi trắc nghiệm có giải thích.')}<section className="panel empty-state"><div className="empty-icon">☑</div><p>Chọn cụm bài học để bắt đầu kiểm tra.</p><button className="button primary" onClick={() => navigate('library')}>Chọn cụm bài</button></section></>;
    if (quizDone) return <>{renderHeader('KẾT QUẢ', 'Hoàn thành bài kiểm tra', `Bạn trả lời đúng ${quizScore}/${quizItems.length} câu (${Math.round(quizScore / quizItems.length * 100)}%).`)}<section className="panel result-panel"><div className="result-score">{Math.round(quizScore / quizItems.length * 100)}%</div><p>{quizScore / quizItems.length >= 0.8 ? 'Rất tốt! Hãy ôn lại những câu sai để củng cố.' : 'Hãy xem lại giải thích, sau đó thử lại để tăng độ bền ghi nhớ.'}</p><div className="inline-actions centered"><button className="button primary" onClick={() => startQuiz()}>Làm lại bài</button><button className="button" onClick={() => navigate('dashboard')}>Về tổng quan</button></div></section></>;
    if (!quizCurrent) return null;
    return <>{renderHeader('KIỂM TRA', 'Tự đánh giá kiến thức', `Câu ${quizIndex + 1}/${quizItems.length} · Điểm hiện tại: ${quizScore}`, <button className="button ghost" onClick={() => navigate('dashboard')}>Thoát</button>)}<div className="progress large"><span style={{ width: `${(quizIndex / quizItems.length) * 100}%` }} /></div><section className="panel quiz-panel"><span className="tag">CÂU {quizIndex + 1}</span><h2>{quizCurrent.prompt}</h2><div className="option-list">{quizCurrent.options.map((option, index) => <button key={option} className={`option ${quizSelected !== null && index === quizCurrent.answerIndex ? 'correct' : ''} ${quizSelected === index && index !== quizCurrent.answerIndex ? 'incorrect' : ''}`} disabled={quizSelected !== null} onClick={() => answerQuiz(index)}><b>{String.fromCharCode(65 + index)}.</b> {option}</button>)}</div>{quizSelected !== null && <><div className="feedback"><b>{quizSelected === quizCurrent.answerIndex ? '✓ Chính xác!' : '✕ Chưa chính xác.'}</b><p>{quizCurrent.explanation}</p></div><button className="button primary" onClick={nextQuiz}>{quizIndex + 1 === quizItems.length ? 'Xem kết quả' : 'Câu tiếp theo →'}</button></>}</section></>;
  }

  function renderGames() {
    if (gameMode === 'match') return <>{renderHeader('GAME 01', 'Nối cặp kiến thức', 'Chọn một cơ ở cột trái, sau đó chọn mô tả phù hợp ở cột phải.', <button className="button ghost" onClick={() => setGameMode('menu')}>← Quay lại</button>)}<section className="panel"><div className="panel-title-row"><b>Đã ghép {matchDone.length}/{MATCH_PAIRS.length}</b><span className="tag warning">{matchWrong} lần ghép sai</span></div><div className="match-grid"><div><div className="eyebrow">NHÓM CƠ</div>{MATCH_PAIRS.map((pair) => <button key={pair.id} className={`match-item ${matchLeft === pair.id ? 'selected' : ''} ${matchDone.includes(pair.id) ? 'done' : ''}`} disabled={matchDone.includes(pair.id)} onClick={() => setMatchLeft(pair.id)}>{pair.left}</button>)}</div><div><div className="eyebrow">CHỨC NĂNG / KHÁM</div>{matchRightOrder.map((id) => MATCH_PAIRS.find((pair) => pair.id === id)!).map((pair) => <button key={pair.id} className={`match-item ${matchDone.includes(pair.id) ? 'done' : ''}`} disabled={matchDone.includes(pair.id)} onClick={() => matchSelectRight(pair.id)}>{pair.right}</button>)}</div></div>{matchDone.length === MATCH_PAIRS.length && <div className="feedback"><b>Hoàn thành!</b><p>Bạn đã ghép đúng tất cả các cặp với {matchWrong} lần nhầm.</p><button className="button primary" onClick={startMatch}>Chơi lại</button></div>}</section></>;
    if (gameMode === 'speed') {
      if (speedDone) return <>{renderHeader('KẾT QUẢ', 'Hết giờ!', `Bạn trả lời đúng ${speedScore} câu trong 60 giây.`, <button className="button" onClick={() => setGameMode('menu')}>Quay lại</button>)}<section className="panel result-panel"><div className="result-score">{speedScore}</div><p>Số câu trả lời đúng</p><button className="button primary" onClick={startSpeed}>Chơi lại</button></section></>;
      const question = speedQuestions[speedIndex % Math.max(speedQuestions.length, 1)];
      return <>{renderHeader('GAME 02', 'Thử thách 60 giây', 'Trả lời càng nhiều câu càng tốt. Đọc giải thích sau lượt chơi.', <><span className="timer">{formatTime(speedSeconds)}</span><button className="button ghost" onClick={() => setGameMode('menu')}>Thoát</button></>)}<section className="panel quiz-panel"><div className="panel-title-row"><span className="tag">Câu {speedIndex + 1}</span><b>Điểm: {speedScore}</b></div><h2>{question?.prompt}</h2><div className="option-list">{question?.options.map((option, index) => <button className="option" key={`${speedIndex}-${option}`} onClick={() => answerSpeed(index)}>{String.fromCharCode(65 + index)}. {option}</button>)}</div></section></>;
    }
    if (gameMode === 'case') {
      if (!currentCase) return <Empty text="Chưa có ca lâm sàng trong cụm bài này." action={<><button className="button primary" onClick={() => openModal('case')}>＋ Thêm ca lâm sàng</button><button className="button" onClick={() => setGameMode('menu')}>Quay lại</button></>} />;
      return <>{renderHeader('GAME 03', 'Ca lâm sàng', 'Đọc tình huống, lựa chọn nghiệm pháp phù hợp và giải thích vì sao.', <><button className="button" onClick={() => openModal('case')}>＋ Thêm ca</button>{currentCase && <><button className="button ghost" onClick={() => openModal('case', currentCase.id)}>Sửa ca</button><button className="button danger" onClick={() => deleteCase(currentCase.id)}>Xóa ca</button></>}<button className="button ghost" onClick={() => setGameMode('menu')}>← Quay lại</button></>)}<section className="panel quiz-panel"><span className="tag">{currentCase.title}</span><div className="case-box">{currentCase.scenario}</div><h2>{currentCase.prompt}</h2><div className="option-list">{currentCase.options.map((option, index) => <button key={option} className={`option ${caseSelected !== null && index === currentCase.answerIndex ? 'correct' : ''} ${caseSelected === index && index !== currentCase.answerIndex ? 'incorrect' : ''}`} disabled={caseSelected !== null} onClick={() => answerCase(index)}>{String.fromCharCode(65 + index)}. {option}</button>)}</div>{caseSelected !== null && <><div className="feedback"><b>{caseSelected === currentCase.answerIndex ? 'Chính xác!' : 'Chưa đúng.'}</b><p>{currentCase.explanation}</p></div><button className="button primary" onClick={nextCase}>Ca tiếp theo →</button></>}</section></>;
    }
    return <>{renderHeader('HỌC QUA TRÒ CHƠI', 'Trò chơi ghi nhớ', 'Đổi cách truy hồi kiến thức để tránh học thuộc theo một thứ tự cố định.')}<div className="game-grid"><GameTile icon="⇄" title="Nối cặp kiến thức" text="Ghép cơ chóp xoay với chức năng, thần kinh hoặc nghiệm pháp." onClick={startMatch} /><GameTile icon="⏱" title="Thử thách 60 giây" text="Trả lời nhanh các câu hỏi ngẫu nhiên để luyện phản xạ truy hồi." onClick={startSpeed} /><GameTile icon="✚" title="Ca lâm sàng" text="Đọc tình huống, chọn nghiệm pháp và giải thích kết quả." onClick={startCases} /></div><section className="panel"><h2>Gợi ý cách chơi hiệu quả</h2><ul className="help-list"><li>Đừng nhìn đáp án trước khi tự chọn.</li><li>Trộn các nhóm cơ và nghiệm pháp để tập phân biệt.</li><li>Sau mỗi lượt, ôn lại những thẻ trả lời sai.</li></ul></section></>;
  }

  function renderProgress() {
    const weak = allFlashcards.filter((item) => { const record = getReviewRecord(data, item.id); return record.reviewCount > 0 && record.intervalDays < 3; }).sort((a, b) => getReviewRecord(data, a.id).intervalDays - getReviewRecord(data, b.id).intervalDays).slice(0, 8);
    return <>{renderHeader('THEO DÕI', 'Tiến độ học tập', 'Theo dõi mức độ thành thạo và xác định những nội dung cần ôn lại.')}<div className="stats-grid"><Stat icon="▤" label="Tổng flashcard" value={allFlashcards.length} /><Stat icon="✦" label="Đã thành thạo" value={mastered} /><Stat icon="◷" label="Phiên học" value={data.sessions.length} /><Stat icon="☑" label="Câu hỏi" value={data.questions.length} /></div><section className="panel"><h2>Mức độ thành thạo theo cụm bài</h2>{data.lessons.map((lesson) => { const flashcards = toFlashcards(data.cards.filter((card) => card.lessonId === lesson.id)); const count = flashcards.filter((item) => getReviewRecord(data, item.id).intervalDays >= 7).length; const percent = flashcards.length ? Math.round(count / flashcards.length * 100) : 0; return <div className="bar-line" key={lesson.id}><b>{lesson.title}</b><div className="progress"><span style={{ width: `${percent}%` }} /></div><strong>{percent}%</strong></div>; })}</section><section className="panel"><h2>Những nội dung cần củng cố</h2>{weak.map((item) => <div className="simple-row" key={item.id}><div><b>{item.title}</b><span>{item.topic} · Đã ôn {getReviewRecord(data, item.id).reviewCount} lần</span></div><button className="button small" onClick={() => { setReviewItems([item]); setReviewIndex(0); setRevealed(false); setView('review'); }}>Ôn thẻ</button></div>)}{!weak.length && <Empty text="Chưa có dữ liệu thẻ yếu. Hãy bắt đầu ôn tập để theo dõi." />}</section><section className="panel"><h2>Lịch sử học</h2>{data.sessions.slice(0, 12).map((session) => <div className="simple-row" key={session.id}><div><b>{session.type === 'flashcard' ? 'Ôn flashcard' : session.type === 'quiz' ? 'Kiểm tra' : session.type === 'case' ? 'Ca lâm sàng' : 'Trò chơi'}</b><span>{session.count} nội dung{session.correct !== undefined ? ` · ${session.correct} câu đúng` : ''}</span></div><span>{formatDate(session.date)}</span></div>)}{!data.sessions.length && <Empty text="Chưa có phiên học nào." />}</section></>;
  }

  function renderSettings() {
    return <>{renderHeader('CÁ NHÂN HÓA', 'Cài đặt & dữ liệu', 'Dữ liệu lưu trong trình duyệt hiện tại. Hãy xuất bản sao lưu định kỳ để tránh mất dữ liệu.')}<section className="panel"><h2>Mục tiêu học mỗi ngày</h2><div className="settings-row"><label htmlFor="dailyTarget">Số phút mục tiêu</label><input id="dailyTarget" type="number" min="5" max="240" defaultValue={data.settings.dailyTarget} /><button className="button primary" onClick={() => { const value = Math.max(5, Math.min(240, Number((document.getElementById('dailyTarget') as HTMLInputElement).value) || 15)); setData((current) => ({ ...current, settings: { dailyTarget: value } })); notify('Đã lưu mục tiêu học.'); }}>Lưu mục tiêu</button></div><div className="divider" /><h2>Đồng hồ học tập</h2><div className="timer-row"><strong className="timer">{formatTime(studySeconds)}</strong><button className="button primary" onClick={() => setTimerRunning(true)}>Bắt đầu</button><button className="button" onClick={() => setTimerRunning(false)}>Tạm dừng</button><button className="button ghost" onClick={() => { setTimerRunning(false); setStudySeconds(0); }}>Đặt lại</button></div></section><section className="panel"><h2>Sao lưu và khôi phục</h2><p>Xuất toàn bộ môn học, cụm bài, thẻ, câu hỏi, lịch ôn và tiến độ thành một file JSON.</p><div className="inline-actions"><button className="button primary" onClick={exportData}>↓ Xuất dữ liệu JSON</button><label className="button" htmlFor="import-data">↑ Nhập dữ liệu JSON</label><input id="import-data" type="file" accept="application/json,.json" hidden onChange={importData} /></div></section><section className="panel"><h2>Quản lý dữ liệu mẫu</h2><p>Khôi phục bài mẫu hoặc xóa toàn bộ dữ liệu trên trình duyệt hiện tại.</p><div className="inline-actions"><button className="button warning" onClick={() => { if (window.confirm('Khôi phục dữ liệu mẫu? Dữ liệu hiện tại sẽ bị thay thế.')) { setData(createSeedData()); setActiveLessonId('lesson-shoulder-cuff'); notify('Đã khôi phục dữ liệu mẫu.'); } }}>Khôi phục bài mẫu</button><button className="button danger" onClick={() => { if (window.confirm('Xóa toàn bộ dữ liệu MediRecall trên trình duyệt này? Hành động không thể hoàn tác.')) { setData({ version: 1, courses: [], lessons: [], cards: [], questions: [], cases: [], reviews: {}, sessions: [], settings: { dailyTarget: 15 } }); notify('Đã xóa dữ liệu.'); } }}>Xóa toàn bộ dữ liệu</button></div></section><section className="panel"><h2>Thông tin và lưu ý</h2><p>MediRecall là công cụ hỗ trợ học tập. Nội dung mẫu cần được đối chiếu với giáo trình, tài liệu của cơ sở đào tạo và người hướng dẫn lâm sàng. Nghiệm pháp không thay thế đánh giá tổng thể và không tự đưa ra chẩn đoán.</p><p className="disclaimer">Dữ liệu được lưu bằng LocalStorage. Nếu xóa dữ liệu trình duyệt hoặc đổi thiết bị, hãy nhập lại file sao lưu JSON. Bản hiện tại chưa đồng bộ dữ liệu giữa nhiều thiết bị.</p></section></>;
  }

  function renderSearch() {
    const term = search.trim().toLocaleLowerCase('vi');
    const results = data.cards.filter((card) => [card.title, card.origin, card.insertion, card.pathway, card.function, card.innervation, ...card.tests.map((test) => test.name)].join(' ').toLocaleLowerCase('vi').includes(term));
    return <>{renderHeader('TÌM KIẾM', `Kết quả cho “${search}”`, `${results.length} thẻ kiến thức phù hợp.`)}<div className="cards-grid">{results.map((card) => <KnowledgeCardPreview key={card.id} card={card} onEdit={() => openModal('card', card.id)} onDelete={() => deleteCard(card.id)} onStudy={() => startReview(card.lessonId)} />)}{!results.length && <Empty text="Không tìm thấy nội dung phù hợp." />}</div></>;
  }

  function renderModal() {
    if (!modal) return null;
    if (modal.type === 'course') {
      const course = data.courses.find((item) => item.id === modal.id);
      return <Modal title={course ? 'Sửa môn học' : 'Tạo môn học'} onClose={closeModal}><form onSubmit={saveCourse} className="form-grid"><Field label="Tên môn học" name="title" defaultValue={course?.title ?? ''} required /><Field label="Mô tả" name="description" defaultValue={course?.description ?? ''} full /><div className="modal-actions"><button type="button" className="button" onClick={closeModal}>Hủy</button><button className="button primary">Lưu</button></div></form></Modal>;
    }
    if (modal.type === 'lesson') {
      const lesson = data.lessons.find((item) => item.id === modal.id);
      return <Modal title={lesson ? 'Sửa cụm bài học' : 'Tạo cụm bài học'} onClose={closeModal}><form onSubmit={saveLesson} className="form-grid"><Field label="Tên cụm bài" name="title" defaultValue={lesson?.title ?? ''} required /><Field label="Mô tả" name="description" defaultValue={lesson?.description ?? ''} full textarea /><div className="field full"><label htmlFor="courseId">Môn học</label><select id="courseId" name="courseId" defaultValue={lesson?.courseId ?? modal.courseId ?? data.courses[0]?.id}>{data.courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select></div><div className="modal-actions"><button type="button" className="button" onClick={closeModal}>Hủy</button><button className="button primary">Lưu</button></div></form></Modal>;
    }
    if (modal.type === 'card') {
      const card = data.cards.find((item) => item.id === modal.id);
      return <Modal title={card ? 'Chỉnh sửa thẻ kiến thức' : 'Thêm thẻ kiến thức'} onClose={closeModal} wide><form onSubmit={saveCard} className="form-grid"><div className="form-section">THÔNG TIN CƠ BẢN</div><Field label="Tên cơ / gân / chủ đề" name="title" defaultValue={card?.title ?? ''} required /><div className="field"><label htmlFor="kind">Loại kiến thức</label><select id="kind" name="kind" defaultValue={card?.kind ?? 'muscle'}><option value="muscle">Cơ / gân</option><option value="test">Nghiệm pháp</option><option value="concept">Khái niệm</option></select></div><div className="field full"><label htmlFor="lessonId">Cụm bài học</label><select id="lessonId" name="lessonId" defaultValue={card?.lessonId ?? activeLessonId}>{data.lessons.map((lesson) => <option key={lesson.id} value={lesson.id}>{lesson.title}</option>)}</select></div><div className="form-section">SÁU CÂU HỎI CỐT LÕI</div><Field label="1. Nguyên ủy" name="origin" defaultValue={card?.origin ?? ''} textarea /><Field label="2. Bám tận" name="insertion" defaultValue={card?.insertion ?? ''} textarea /><Field label="3. Đường đi gân" name="pathway" defaultValue={card?.pathway ?? ''} full textarea /><Field label="4. Chức năng" name="function" defaultValue={card?.function ?? ''} full textarea /><Field label="5. Thần kinh chi phối" name="innervation" defaultValue={card?.innervation ?? ''} full textarea /><div className="form-section">6. NGHIỆM PHÁP – MỖI DÒNG MỘT TEST</div><div className="field full"><label htmlFor="tests">Định dạng: Tên | Mục tiêu | Tư thế | Cách thực hiện | Dấu hiệu dương tính | Ý nghĩa | Giới hạn</label><textarea id="tests" name="tests" rows={7} defaultValue={card ? card.tests.map((test) => [test.name, test.target, test.position, test.procedure, test.positiveFinding, test.interpretation, test.limitations].join(' | ')).join('\n') : ''} placeholder="Jobe / Empty Can | Cơ trên gai | Tay dạng 90 độ... | ..." /></div><div className="form-section">GHI NHỚ VÀ KIỂM CHỨNG</div><Field label="Mẹo nhớ" name="memoryHook" defaultValue={card?.memoryHook ?? ''} /><Field label="Điểm dễ nhầm" name="commonConfusion" defaultValue={card?.commonConfusion ?? ''} /><Field label="Nguồn / tài liệu" name="source" defaultValue={card?.source ?? 'Mẫu học tập – cần đối chiếu giáo trình.'} full /><div className="field"><label htmlFor="status">Trạng thái kiểm chứng</label><select id="status" name="status" defaultValue={card?.status ?? 'needs-verification'}><option value="draft">Bản nháp</option><option value="needs-verification">Cần đối chiếu giáo trình</option><option value="verified">Đã tự kiểm tra</option></select></div><Field label="URL hình minh họa" name="imageUrl" defaultValue={card?.imageUrl ?? ''} /><Field label="Ghi chú cá nhân" name="notes" defaultValue={card?.notes ?? ''} full textarea /><div className="modal-actions"><button type="button" className="button" onClick={closeModal}>Hủy</button><button className="button primary">Lưu thẻ</button></div></form></Modal>;
    }
    if (modal.type === 'question') {
      const question = data.questions.find((item) => item.id === modal.id);
      return <Modal title={question ? 'Sửa câu hỏi' : 'Thêm câu hỏi trắc nghiệm'} onClose={closeModal}><form onSubmit={saveQuestion} className="form-grid"><Field label="Nội dung câu hỏi" name="prompt" defaultValue={question?.prompt ?? ''} full textarea required /><Field label="Các lựa chọn – mỗi dòng một đáp án" name="options" defaultValue={question?.options.join('\n') ?? ''} full textarea required /><Field label="Số thứ tự đáp án đúng (bắt đầu từ 1)" name="answerIndex" defaultValue={String((question?.answerIndex ?? 0) + 1)} type="number" /><Field label="Giải thích đáp án" name="explanation" defaultValue={question?.explanation ?? ''} full textarea /><div className="field full"><label htmlFor="lessonId">Cụm bài học</label><select id="lessonId" name="lessonId" defaultValue={question?.lessonId ?? activeLessonId}>{data.lessons.map((lesson) => <option key={lesson.id} value={lesson.id}>{lesson.title}</option>)}</select></div><div className="modal-actions"><button type="button" className="button" onClick={closeModal}>Hủy</button><button className="button primary">Lưu câu hỏi</button></div></form></Modal>;
    }
    if (modal.type === 'case') {
      const caseItem = data.cases.find((item) => item.id === modal.id);
      return <Modal title={caseItem ? 'Sửa ca lâm sàng' : 'Thêm ca lâm sàng'} onClose={closeModal} wide><form onSubmit={saveCase} className="form-grid"><Field label="Tên ca lâm sàng" name="title" defaultValue={caseItem?.title ?? ''} required /><div className="field"><label htmlFor="lessonId">Cụm bài học</label><select id="lessonId" name="lessonId" defaultValue={caseItem?.lessonId ?? activeLessonId}>{data.lessons.map((lesson) => <option key={lesson.id} value={lesson.id}>{lesson.title}</option>)}</select></div><Field label="Tình huống bệnh nhân" name="scenario" defaultValue={caseItem?.scenario ?? ''} full textarea required /><Field label="Câu hỏi cần trả lời" name="prompt" defaultValue={caseItem?.prompt ?? ''} full textarea required /><Field label="Các lựa chọn – mỗi dòng một đáp án" name="options" defaultValue={caseItem?.options.join('\n') ?? ''} full textarea required /><Field label="Số thứ tự đáp án đúng (bắt đầu từ 1)" name="answerIndex" defaultValue={String((caseItem?.answerIndex ?? 0) + 1)} type="number" /><Field label="Giải thích / lập luận lâm sàng" name="explanation" defaultValue={caseItem?.explanation ?? ''} full textarea /><div className="modal-actions"><button type="button" className="button" onClick={closeModal}>Hủy</button><button className="button primary">Lưu ca</button></div></form></Modal>;
    }
    return null;
  }

  const currentScreen = view === 'dashboard' ? renderDashboard() : view === 'library' ? renderLibrary() : view === 'lesson' ? renderLesson() : view === 'review' ? renderReview() : view === 'quiz' ? renderQuiz() : view === 'games' ? renderGames() : view === 'progress' ? renderProgress() : view === 'settings' ? renderSettings() : renderSearch();

  return <div className="app-shell">
    <aside className="sidebar"><div className="brand"><div className="brand-icon">✚</div><div><b>MediRecall</b><small>SỔ TAY GHI NHỚ Y KHOA</small></div></div><div className="nav-group"><span className="nav-label">HỌC TẬP</span><NavButton active={view === 'dashboard'} icon="⌂" label="Tổng quan" onClick={() => navigate('dashboard')} /><NavButton active={view === 'library' || view === 'lesson' || view === 'search'} icon="▤" label="Kho bài học" onClick={() => navigate('library')} /><NavButton active={view === 'review'} icon="▣" label="Ôn tập hôm nay" onClick={() => startReview()} /><NavButton active={view === 'quiz'} icon="☑" label="Kiểm tra" onClick={() => startQuiz()} /><NavButton active={view === 'games'} icon="♧" label="Trò chơi ghi nhớ" onClick={() => navigate('games')} /><NavButton active={view === 'progress'} icon="◔" label="Tiến độ học" onClick={() => navigate('progress')} /></div><div className="nav-group"><span className="nav-label">CÁ NHÂN</span><NavButton active={view === 'settings'} icon="⚙" label="Cài đặt & dữ liệu" onClick={() => navigate('settings')} /></div><div className="sidebar-footer">Học chủ động · Ôn đúng lúc · Nhớ lâu hơn<br /><small>Phiên bản Vercel · React + TypeScript</small></div></aside>
    <main className="main-area"><header className="topbar"><div><b>{view === 'lesson' ? 'Chi tiết cụm bài học' : view === 'review' ? 'Ôn tập hôm nay' : view === 'quiz' ? 'Kiểm tra kiến thức' : view === 'games' ? 'Trò chơi ghi nhớ' : view === 'progress' ? 'Tiến độ học' : view === 'settings' ? 'Cài đặt & dữ liệu' : view === 'library' ? 'Kho bài học' : view === 'search' ? 'Tìm kiếm' : 'Tổng quan'}</b><span>Không chỉ đọc lại – hãy tự nhớ lại.</span></div><div className="top-actions"><input value={search} onChange={(event: ChangeEvent<HTMLInputElement>) => setSearch(event.target.value)} onKeyDown={(event: ReactKeyboardEvent<HTMLInputElement>) => { if (event.key === 'Enter' && search.trim()) navigate('search'); }} placeholder="⌕ Tìm kiến thức..." aria-label="Tìm kiến thức" /><button className="button primary" onClick={() => startReview()}>↻ <span className="hide-mobile">Ôn tập ngay</span></button></div></header><div className="content">{currentScreen}</div></main>
    <nav className="mobile-nav"><MobileNav active={view === 'dashboard'} icon="⌂" label="Tổng quan" onClick={() => navigate('dashboard')} /><MobileNav active={view === 'library' || view === 'lesson' || view === 'search'} icon="▤" label="Bài học" onClick={() => navigate('library')} /><MobileNav active={view === 'review'} icon="▣" label="Ôn tập" onClick={() => startReview()} /><MobileNav active={view === 'games'} icon="♧" label="Game" onClick={() => navigate('games')} /><MobileNav active={view === 'progress'} icon="◔" label="Tiến độ" onClick={() => navigate('progress')} /></nav>
    {modal && renderModal()}{toast && <div className="toast">{toast}</div>}
  </div>;
}

function Stat({ icon, label, value, hint }: { icon: string; label: string; value: ReactNode; hint?: string }) { return <div className="stat-card"><span className="stat-icon">{icon}</span><span className="stat-label">{label}</span><strong>{value}</strong>{hint && <small>{hint}</small>}</div>; }
function QuickAction({ icon, title, text, onClick }: { icon: string; title: string; text: string; onClick: () => void }) { return <button className="quick-action" onClick={onClick}><span>{icon}</span><b>{title}</b><small>{text}</small></button>; }
function GameTile({ icon, title, text, onClick }: { icon: string; title: string; text: string; onClick: () => void }) { return <section className="panel game-tile"><span className="game-icon">{icon}</span><h2>{title}</h2><p>{text}</p><button className="button primary full" onClick={onClick}>Bắt đầu</button></section>; }
function Empty({ text, action }: { text: string; action?: ReactNode }) { return <div className="empty-state"><div className="empty-icon">✦</div><p>{text}</p>{action}</div>; }
function NavButton({ active, icon, label, onClick }: { active: boolean; icon: string; label: string; onClick: () => void }) { return <button className={`nav-button ${active ? 'active' : ''}`} onClick={onClick}><span>{icon}</span>{label}</button>; }
function MobileNav({ active, icon, label, onClick }: { active: boolean; icon: string; label: string; onClick: () => void }) { return <button className={active ? 'active' : ''} onClick={onClick}><span>{icon}</span>{label}</button>; }
function Modal({ title, children, onClose, wide = false }: { title: string; children: ReactNode; onClose: () => void; wide?: boolean }) { return <div className="modal-backdrop" onMouseDown={(event: ReactMouseEvent<HTMLDivElement>) => { if (event.target === event.currentTarget) onClose(); }}><div className={`modal ${wide ? 'wide' : ''}`}><div className="modal-header"><h2>{title}</h2><button className="close-button" onClick={onClose}>×</button></div>{children}</div></div>; }
function Field({ label, name, defaultValue, full = false, textarea = false, type = 'text', required = false }: { label: string; name: string; defaultValue?: string; full?: boolean; textarea?: boolean; type?: string; required?: boolean }) { return <div className={`field ${full ? 'full' : ''}`}><label htmlFor={name}>{label}</label>{textarea ? <textarea id={name} name={name} defaultValue={defaultValue} rows={3} /> : <input id={name} name={name} type={type} defaultValue={defaultValue} required={required} />}</div>; }
function KnowledgeCardPreview({ card, onEdit, onDelete, onStudy, showMode }: { card: KnowledgeCard; onEdit: () => void; onDelete: () => void; onStudy: () => void; showMode?: string }) {
  return <article className="knowledge-card"><div className="knowledge-card-head"><div><span className="tag">{typeLabel(card.kind)}</span><span className={`tag ${card.status === 'verified' ? 'success' : 'warning'}`}>{card.status === 'verified' ? 'Đã kiểm tra' : card.status === 'draft' ? 'Bản nháp' : 'Cần đối chiếu'}</span></div><div className="inline-actions"><button className="icon-button" title="Sửa" onClick={onEdit}>✎</button><button className="icon-button danger-text" title="Xóa" onClick={onDelete}>×</button></div></div><h3>{card.title}</h3>{(!showMode || showMode === 'anatomy') && <><p><b>Nguyên ủy:</b> {card.origin || 'Chưa bổ sung'}</p><p><b>Bám tận:</b> {card.insertion || 'Chưa bổ sung'}</p><p><b>Đường đi:</b> {card.pathway || 'Chưa bổ sung'}</p></>}{(!showMode || showMode === 'function') && <p><b>Chức năng:</b> {card.function || 'Chưa bổ sung'}</p>}{(!showMode || showMode === 'tests') && card.tests.map((test) => <div className="test-summary" key={test.id}><b>{test.name}</b><span><b>Tư thế:</b> {test.position}</span><span><b>Cách làm:</b> {test.procedure}</span><span><b>Dương tính:</b> {test.positiveFinding}</span><span><b>Diễn giải:</b> {test.interpretation}</span></div>)}{card.memoryHook && <div className="memory-hook">✦ Mẹo nhớ: {card.memoryHook}</div>}<div className="knowledge-actions"><button className="button small" onClick={onStudy}>Ôn flashcard</button><button className="button ghost small" onClick={onEdit}>Chỉnh sửa</button></div></article>;
}

export default App;
