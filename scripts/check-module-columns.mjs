import postgres from "postgres";

const q = postgres(process.env.LEARNING_DATABASE_URL, { max: 1, prepare: false });
const cols = await q`
  select column_name, data_type, is_nullable, column_default
  from information_schema.columns
  where table_name = 'learning_modules'
    and column_name in (
      'prerequisites', 'glossary', 'cybersecurity_angle', 'dos_and_donts',
      'practical_checklist', 'organisation_action', 'module_summary',
      'summary', 'lesson_content', 'key_concepts', 'practical_example',
      'case_study', 'learning_objectives', 'video_url', 'video_provider', 'video_script'
    )
  order by column_name
`;
console.log(cols);
await q.end({ timeout: 5 });
