export default {
  name: '出题酱',
  description: '导入复习资料，本地刷题、自动批改、错题专练。',
  pages: ['pages/home/index'],
  widgets: [{ entry: 'widgets/quiz-card/index', id: 'quiz_card' }],
  tools: [
    { entry: 'tools/import-quiz/index', name: 'import_quiz' },
    { entry: 'tools/list-quiz/index', name: 'list_quiz' },
    { entry: 'tools/compose-paper/index', name: 'compose_paper' },
    { entry: 'tools/summarize-paper/index', name: 'summarize_paper' },
    { entry: 'tools/match-sources/index', name: 'match_sources' },
    { entry: 'tools/fetch-source/index', name: 'fetch_source' },
    { entry: 'tools/submit-model-score/index', name: 'submit_model_score' }
  ]
};
