/**
 * Round-trip save check for all 15-section module fields.
 * Usage: node --env-file=.env.local scripts/smoke-module-save.mjs
 */
import postgres from "postgres";

const q = postgres(process.env.LEARNING_DATABASE_URL, { max: 1, prepare: false });

const marker = `smoke-${Date.now()}`;
const sample = {
  prerequisites: `<p>Prereq ${marker}</p>`,
  glossary: `<p>Glossary ${marker}</p>`,
  summary: `<p>Intro ${marker}</p>`,
  learning_objectives: JSON.stringify([`Objective ${marker}`]),
  lesson_content: `<p>Rules ${marker}</p>`,
  key_concepts: JSON.stringify([`Concept ${marker}`]),
  practical_example: `<p>Example ${marker}</p>`,
  cybersecurity_angle: `<p>Cyber ${marker}</p>`,
  dos_and_donts: `<p>Do ${marker}</p>`,
  practical_checklist: JSON.stringify([`Check ${marker}`]),
  case_study: `<p>Case ${marker}</p>`,
  organisation_action: `<p>Org ${marker}</p>`,
  module_summary: `<p>Summary ${marker}</p>`,
  key_takeaways: JSON.stringify([`Takeaway ${marker}`]),
  video_script: `Transcript ${marker}`,
};

try {
  const rows = await q`select id, title from learning_modules order by updated_at desc nulls last limit 1`;
  if (!rows[0]) {
    console.error("No modules found to smoke-test.");
    process.exit(1);
  }
  const id = rows[0].id;
  console.log(`Updating module ${id} (${rows[0].title})`);

  await q`
    update learning_modules set
      prerequisites = ${sample.prerequisites},
      glossary = ${sample.glossary},
      summary = ${sample.summary},
      learning_objectives = ${sample.learning_objectives}::jsonb,
      lesson_content = ${sample.lesson_content},
      key_concepts = ${sample.key_concepts}::jsonb,
      practical_example = ${sample.practical_example},
      cybersecurity_angle = ${sample.cybersecurity_angle},
      dos_and_donts = ${sample.dos_and_donts},
      practical_checklist = ${sample.practical_checklist}::jsonb,
      case_study = ${sample.case_study},
      organisation_action = ${sample.organisation_action},
      module_summary = ${sample.module_summary},
      key_takeaways = ${sample.key_takeaways}::jsonb,
      video_script = ${sample.video_script},
      updated_at = now()
    where id = ${id}
  `;

  const [read] = await q`
    select prerequisites, glossary, summary, learning_objectives, lesson_content,
           key_concepts, practical_example, cybersecurity_angle, dos_and_donts,
           practical_checklist, case_study, organisation_action, module_summary,
           key_takeaways, video_script
    from learning_modules where id = ${id}
  `;

  const checks = [
    ["prerequisites", read.prerequisites.includes(marker)],
    ["glossary", read.glossary.includes(marker)],
    ["summary", read.summary.includes(marker)],
    ["learning_objectives", JSON.stringify(read.learning_objectives).includes(marker)],
    ["lesson_content", read.lesson_content.includes(marker)],
    ["key_concepts", JSON.stringify(read.key_concepts).includes(marker)],
    ["practical_example", read.practical_example.includes(marker)],
    ["cybersecurity_angle", read.cybersecurity_angle.includes(marker)],
    ["dos_and_donts", read.dos_and_donts.includes(marker)],
    ["practical_checklist", JSON.stringify(read.practical_checklist).includes(marker)],
    ["case_study", read.case_study.includes(marker)],
    ["organisation_action", read.organisation_action.includes(marker)],
    ["module_summary", read.module_summary.includes(marker)],
    ["key_takeaways", JSON.stringify(read.key_takeaways).includes(marker)],
    ["video_script", read.video_script.includes(marker)],
  ];

  const failed = checks.filter(([, ok]) => !ok);
  if (failed.length) {
    console.error("FAILED fields:", failed.map(([name]) => name).join(", "));
    process.exit(1);
  }
  console.log(`OK — all ${checks.length} section fields round-tripped for module ${id}`);
} finally {
  await q.end({ timeout: 5 });
}
