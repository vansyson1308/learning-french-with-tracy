#!/usr/bin/env bash
# pt-vi (lexicon, objectives, units, syllabus, concept cards, paradigm tables, reception, speech, writing, conversations,
# lessons): regenerate the drafts and ingest them through the toolkit. Byte-deterministic: run it twice, the outputs are identical. Offline.
# EVERYTHING lands in the staged layer (content/pt/_drafts/staged/) until `author.ts promote`, the source registry and
# the pt-en profile included, so src/content, the goldens and `content:validate` stay untouched while the course is
# built; `bun scripts/course-draft.ts validate --target pt` checks the course with the staged layer overlaid.
# Run from anywhere: bash content/pt/_drafts/_generators/pt-pipeline.sh
set -euo pipefail
export PATH="$HOME/.bun/bin:$PATH"
cd "$(dirname "$0")/../../../.."
G=content/pt/_drafts/_generators
STAGED=content/pt/_drafts/staged

# A step stops the pipeline only for a record that failed the schema; validator errors are expected while layers are
# missing (reception, speech, ...): course-draft.ts validate --target pt reports them.
ingest() {
  bun scripts/author.ts ingest "$1" --target pt --native vi > /dev/null || true
  grep -q "failed: 0 ·" "content/pt/_drafts/$1/REPORT.md" || { echo "ingest $1: a record failed the schema, see content/pt/_drafts/$1/REPORT.md" >&2; return 1; }
}

python3 -I "$G/pt-lex.py" .
# Full replacement, so a record the generators dropped does not linger. The draft pack is rebuilt from the units.
rm -f "$STAGED"/content/pt/{assessment,pedagogy,reception,speech,writing,interaction,stories,exam}/* "$STAGED/content/courses/pt-vi.json" content/pt/_drafts/pack.json
python3 -I "$G/pt-objectives.py" .
python3 -I "$G/pt-units.py" .
# Concept cards and paradigm tables; also writes the staged source registry (original-portuguese-course).
python3 -I "$G/pt-concepts.py" .
ingest objectives
# Claim policy, attainment and RESEARCH.md, checked against the ingested objectives.
python3 -I "$G/pt-policy.py" .
ingest units
ingest concepts
# The layers. Each generator adds its records to the layer files (pt_layers.put), so they start empty.
rm -f content/pt/_drafts/{readings,listening,speech,writing,scenarios}/OUTPUT.jsonl
for step in reception-s3 speech-s4 writing-s5 scenarios-s6; do python3 -I "$G/pt-$step.py" .; done
# The lessons, in the order of the course: a section reads which words the earlier ones taught.
for n in 1 2 3 4 5 6; do python3 -I "$G/pt-lessons-s$n.py" .; done
cat content/pt/_drafts/lessons/parts/s[1-6].jsonl > content/pt/_drafts/lessons/OUTPUT.jsonl
# The checkpoints, the placement check and what is kept for them.
rm -f content/pt/_drafts/{checkpoints,placement}/OUTPUT.jsonl
python3 -I "$G/pt-assessment.py" .
# The exam track with its own inputs.
python3 -I "$G/pt-exam-acesso.py" .
for step in readings listening speech writing scenarios lessons checkpoints placement exam; do ingest "$step"; done
bun scripts/course-draft.ts syllabus --target pt
python3 -I "$G/pt-lex.py" . split
# Every A1 lexeme taught and met at least twice, or the pipeline stops.
python3 -I "$G/pt-lessons-check.py" .
# The stories, graded by the syllabus, and the voices of the audio.
python3 -I "$G/pt-stories.py" .
bun scripts/stories.ts check --lang pt --staged > /dev/null || { bun scripts/stories.ts check --lang pt --staged | grep ERROR >&2; exit 1; }
# No broken sentence among the accepted answers that nobody has read.
python3 -I "$G/pt-nonsense.py" .
