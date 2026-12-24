import { useEffect, useState } from '@doubao-dev/framework';
import { Button, TextArea } from '@doubao-dev/framework/components';
import './index.css';
import { grade, type GradeResult } from '../../core/grader';
import { composePaper } from '../../core/paper';
import { loadState, saveState, type QuizAttempt } from '../../core/store';
import type { Question, Quiz } from '../../core/types';
import examQuestions from '../../data/exam-english.json';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
type Mode = 'all' | 'wrong' | 'flagged';
type Tab = 'import' | 'quiz';

export default function HomePage() {
  const [loaded, setLoaded] = useState(false);
  const [quizzes, setQuizzes] = useState<Record<string, Quiz>>({});
  const [names, setNames] = useState<string[]>([]);
  const [wrongMap, setWrongMap] = useState<Record<string, number[]>>({});
  const [flaggedMap, setFlaggedMap] = useState<Record<string, number[]>>({});
  const [current, setCurrent] = useState('');
  const [mode, setMode] = useState<Mode>('all');
  const [idx, setIdx] = useState(0);
  const [answer, setAnswer] = useState('');
  const [result, setResult] = useState<GradeResult | null>(null);
  const [tab, setTab] = useState<Tab>('import');
  const [siteKeyword, setSiteKeyword] = useState('');
  const [link, setLink] = useState('');

  useEffect(() => {
    void (async () => {
      const state = await loadState();
      let quizNames = Object.keys(state.quizzes).filter(
        (n) => state.quizzes[n].questions.length > 0
      );
      // 本地预览兜底：端侧缓存为空时，用内置示例试卷展示题目卡片。
      // 真机入库由对话侧整理好题目后调用 import_quiz，不依赖此兜底。
      if (quizNames.length === 0) {
        const demo: Quiz = {
          name: '农学专业英语 期末卷',
          questions: examQuestions as Question[],
          source_refs: []
        };
        state.quizzes[demo.name] = demo;
        quizNames = [demo.name];
      }
      setQuizzes(state.quizzes);
      setNames(quizNames);
      setWrongMap(state.wrong);
      setFlaggedMap(state.flagged ?? {});
      setCurrent(quizNames[0] ?? '');
      setLoaded(true);
    })();
  }, []);

  useEffect(() => {
    setIdx(0);
    setAnswer('');
    setResult(null);
  }, [current, mode]);

  const quiz = current ? quizzes[current] : undefined;
  const wrongIds = wrongMap[current] ?? [];
  const flaggedIds = flaggedMap[current] ?? [];

  const ordered = quiz ? composePaper(quiz.questions) : [];
  const questions: Question[] = ordered.filter((q) => {
    if (mode === 'wrong') return wrongIds.includes(q.id);
    if (mode === 'flagged') return flaggedIds.includes(q.id);
    return true;
  });

  const q = questions[idx];

  async function persist(nextWrong: number[], attempt: QuizAttempt) {
    const state = await loadState();
    state.wrong[current] = nextWrong;
    state.attempts = [...state.attempts, attempt].slice(-500);
    await saveState(state);
  }

  async function persistFlag(nextFlagged: number[]) {
    const state = await loadState();
    state.flagged = state.flagged ?? {};
    state.flagged[current] = nextFlagged;
    await saveState(state);
  }

  function pickSingle(letter: string) {
    setAnswer(letter);
    setResult(null);
  }

  function toggleMultiple(letter: string) {
    const cur = answer.split(/[,，、]/).filter(Boolean);
    const next = cur.includes(letter)
      ? cur.filter((x) => x !== letter)
      : [...cur, letter];
    setAnswer(next.sort().join(','));
    setResult(null);
  }

  function gradeCurrent() {
    if (!q) return;
    const res = grade(q, answer);
    setResult(res);
    let nextWrong = wrongIds;
    if (res.passed === false && !wrongIds.includes(q.id)) {
      nextWrong = [...wrongIds, q.id];
    } else if (res.passed === true && wrongIds.includes(q.id)) {
      nextWrong = wrongIds.filter((x) => x !== q.id);
    }
    setWrongMap((prev) => ({ ...prev, [current]: nextWrong }));
    void persist(nextWrong, {
      quiz: current,
      qid: q.id,
      user_answer: answer,
      passed: res.passed,
      kind: q.type,
      at: new Date().toISOString()
    });
  }

  function toggleFlag() {
    if (!q) return;
    const next = flaggedIds.includes(q.id)
      ? flaggedIds.filter((x) => x !== q.id)
      : [...flaggedIds, q.id];
    setFlaggedMap((prev) => ({ ...prev, [current]: next }));
    void persistFlag(next);
  }

  function goQuiz(name: string) {
    setCurrent(name);
    setTab('quiz');
  }

  if (!loaded) {
    return (
      <view className="screen">
        <text className="brand">出题酱</text>
      </view>
    );
  }

  const correctText = Array.isArray(q?.answer)
    ? q.answer.join('、')
    : q?.answer ?? '—';

  return (
    <view className="screen">
      <view className="topbar">
        <text className="brand">📚 出题酱</text>
        <view className="tabs">
          <Button
            text="导入"
            type={tab === 'import' ? 'primary' : 'default'}
            onClick={() => setTab('import')}
          />
          <Button
            text="做题"
            type={tab === 'quiz' ? 'primary' : 'default'}
            onClick={() => setTab('quiz')}
          />
        </view>
      </view>

      {tab === 'import' ? (
        <view className="pane">
          <view className="hero-card">
            <text className="hero-title">把复习资料发给豆包</text>
            <text className="hero-desc">
              文档、课件、真题都可以，直接在对话框发给我，我会帮你整理成题目。
            </text>
          </view>

          <view className="field-card">
            <text className="field-label">粘贴网址或课程链接</text>
            <input
              className="field"
              placeholder="把网页地址贴到这里"
              value={link}
              onInput={(e) => setLink((e.detail as { value: string }).value ?? '')}
            />
            <Button text="找资料" type="primary" onClick={() => undefined} />
          </view>

          <view className="field-card">
            <text className="field-label">按学校或课程找资料</text>
            <input
              className="field"
              placeholder="例如：安徽农业大学 生物化学"
              value={siteKeyword}
              onInput={(e) => setSiteKeyword((e.detail as { value: string }).value ?? '')}
            />
            <Button text="搜索" type="default" onClick={() => undefined} />
          </view>

          <view className="imported-card">
            <text className="field-label">已经导入的题目</text>
            {names.length === 0 ? (
              <text className="muted">还没有导入的题目，先发一份资料过来吧。</text>
            ) : (
              <view className="imported-list">
                {names.map((name) => (
                  <view
                    key={name}
                    className={`imported-item ${name === current ? 'active' : ''}`}
                    onClick={() => goQuiz(name)}
                  >
                    <text className="imported-name">{name}</text>
                    <text className="imported-count">
                      {quizzes[name].questions.length} 题
                    </text>
                  </view>
                ))}
              </view>
            )}
          </view>
        </view>
      ) : (
        <view className="pane">
          {names.length === 0 || !quiz ? (
            <view className="empty-card">
              <text className="empty-title">还没有题目</text>
              <text className="muted">先回到「导入」，把复习资料发给豆包。</text>
              <Button text="去导入" type="primary" onClick={() => setTab('import')} />
            </view>
          ) : (
            <view className="quiz-wrap">
              <view className="quiz-head">
                <text className="quiz-name">{quiz.name}</text>
                <view className="mode-row">
                  <Button
                    text="全部"
                    type={mode === 'all' ? 'primary' : 'plain'}
                    onClick={() => setMode('all')}
                  />
                  <Button
                    text={`错题 ${wrongIds.length}`}
                    type={mode === 'wrong' ? 'primary' : 'plain'}
                    onClick={() => setMode('wrong')}
                  />
                  <Button
                    text={`没看懂 ${flaggedIds.length}`}
                    type={mode === 'flagged' ? 'primary' : 'plain'}
                    onClick={() => setMode('flagged')}
                  />
                </view>
              </view>

              {!q ? (
                <view className="empty-card">
                  <text className="empty-title">
                    {mode === 'wrong' ? '没有错题，继续保持' : '这里还没有标记没看懂的题'}
                  </text>
                </view>
              ) : (
                <view className="card">
                  <view className="meta">
                    <text className="badge">{typeLabel(q.type)}</text>
                    <text className="progress">
                      第 {idx + 1} 题 / 共 {questions.length} 题
                    </text>
                  </view>

                  <text className="stem">{q.title}</text>

                  {(q.type === 'single' || q.type === 'multiple') && (
                    <view className="options">
                      {(q.options ?? []).map((opt, i) => {
                        const letter = LETTERS[i] ?? String(i + 1);
                        const active = answer.split(/[,，、]/).includes(letter);
                        return (
                          <view
                            key={letter}
                            className={`option ${active ? 'option-active' : ''}`}
                            onClick={() =>
                              q.type === 'single' ? pickSingle(letter) : toggleMultiple(letter)
                            }
                          >
                            <text className="option-letter">{letter}</text>
                            <text className="option-text">{opt}</text>
                          </view>
                        );
                      })}
                    </view>
                  )}

                  {q.type === 'judge' && (
                    <view className="judge-row">
                      <Button
                        text="对"
                        type={answer === '对' ? 'primary' : 'default'}
                        onClick={() => pickSingle('对')}
                      />
                      <Button
                        text="错"
                        type={answer === '错' ? 'primary' : 'default'}
                        onClick={() => pickSingle('错')}
                      />
                    </view>
                  )}

                  {(q.type === 'fill' || q.type === 'subjective') && (
                    <TextArea
                      className="input"
                      placeholder={q.type === 'subjective' ? '写下你的想法，对照要点看看' : '填写答案'}
                      maxlength={500}
                      onInput={(e) =>
                        setAnswer((e.detail as { value: string }).value ?? '')
                      }
                    />
                  )}

                  <view className="action-row">
                    <Button text="提交批改" type="primary" onClick={gradeCurrent} />
                    <Button
                      text={flaggedIds.includes(q.id) ? '已标记没看懂' : '标记没看懂'}
                      type={flaggedIds.includes(q.id) ? 'primary' : 'default'}
                      onClick={toggleFlag}
                    />
                  </view>

                  {result && (
                    <view className="result">
                      <text className={result.passed === true ? 'ok' : result.passed === false ? 'bad' : 'warn'}>
                        {result.passed === true ? '✓ 答对了' : result.passed === false ? '✗ 答错了' : '对照要点自己看看'}
                      </text>
                      <view className="result-line">
                        <text className="label">正确答案：</text>
                        <text>{correctText}</text>
                      </view>
                      {(q.score_points ?? []).length > 0 && (
                        <view className="result-line">
                          <text className="label">答题要点：</text>
                          <text>{q.score_points.join('；')}</text>
                        </view>
                      )}
                      {q.explain ? (
                        <view className="result-line">
                          <text className="label">解析：</text>
                          <text>{q.explain}</text>
                        </view>
                      ) : null}
                    </view>
                  )}

                  {q.model_grade && (
                    <view className="result ai-grade">
                      <view className="result-line">
                        <text className="label">AI 评定：</text>
                        <text>
                          {q.model_grade.score !== null ? `${q.model_grade.score} 分` : '未给分'}
                          {q.model_grade.passed === true ? '（通过）' : q.model_grade.passed === false ? '（未通过）' : ''}
                        </text>
                      </view>
                      <view className="result-line">
                        <text className="label">评语：</text>
                        <text>{q.model_grade.comment}</text>
                      </view>
                    </view>
                  )}
                </view>
              )}

              <view className="nav">
                <Button
                  text="上一题"
                  disabled={idx === 0}
                  onClick={() => {
                    setIdx((v) => Math.max(0, v - 1));
                    setAnswer('');
                    setResult(null);
                  }}
                />
                <Button
                  text="下一题"
                  disabled={idx >= questions.length - 1}
                  onClick={() => {
                    setIdx((v) => Math.min(questions.length - 1, v + 1));
                    setAnswer('');
                    setResult(null);
                  }}
                />
              </view>
            </view>
          )}
        </view>
      )}
    </view>
  );
}

function typeLabel(type: Question['type']): string {
  switch (type) {
    case 'single': return '单选';
    case 'multiple': return '多选';
    case 'judge': return '判断';
    case 'fill': return '填空';
    case 'subjective': return '简答';
    default: return '题目';
  }
}
