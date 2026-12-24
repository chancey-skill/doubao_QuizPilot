import { useViewData } from '@doubao-dev/framework';
import { navigateTo } from '@doubao-dev/framework/api';
import { ContentCard, type ContentCardItem } from '@doubao-dev/template';

type QuizSummary = {
  quiz_id: string;
  title: string;
  question_count: number;
  single_count: number;
  multiple_count: number;
  judge_count: number;
  fill_count: number;
  subjective_count: number;
  wrong_count: number;
};

function distribution(d: QuizSummary): string {
  const parts: string[] = [];
  if (d.single_count) parts.push(`单选 ${d.single_count}`);
  if (d.multiple_count) parts.push(`多选 ${d.multiple_count}`);
  if (d.judge_count) parts.push(`判断 ${d.judge_count}`);
  if (d.fill_count) parts.push(`填空 ${d.fill_count}`);
  if (d.subjective_count) parts.push(`简答 ${d.subjective_count}`);
  return parts.join(' · ') || '题目';
}

export default function QuizCard() {
  const data = useViewData<QuizSummary>();

  const items: ContentCardItem[] = [
    {
      key: data?.quiz_id ?? 'quiz',
      title: data?.title ?? '题库',
      subtitle: `共 ${data?.question_count ?? 0} 题｜${distribution(data ?? emptySummary())}`,
      description: (data?.wrong_count ?? 0) > 0 ? `待攻克错题 ${data?.wrong_count} 题` : '暂无错题'
    }
  ];

  return (
    <ContentCard
      topBar={{ title: '出题酱', extra: data?.question_count != null ? `${data.question_count} 题` : undefined }}
      items={items}
      footer={{
        primaryActionButton: {
          text: '去做题',
          onClick: () => {
            void navigateTo({ url: '/pages/home/index' }).catch((error) => console.error(error));
          }
        }
      }}
    />
  );
}

function emptySummary(): QuizSummary {
  return {
    quiz_id: '',
    title: '',
    question_count: 0,
    single_count: 0,
    multiple_count: 0,
    judge_count: 0,
    fill_count: 0,
    subjective_count: 0,
    wrong_count: 0
  };
}
