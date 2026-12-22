#!/usr/bin/env bash
# pt-vi, P3d-pt session 1 (lexicon, objectives, units, syllabus, concept cards, paradigm tables): regenerate the drafts
# and ingest them through the toolkit. Byte-deterministic: run it twice, the outputs are identical. Offline.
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
  grep -q "failed: 0 ·" "content/pt/_drafts/$1/REPORT.md"
}

python3 -I "$G/pt-lex.py" .
# Full replacement, so a record the generators dropped does not linger. The draft pack is rebuilt from the units.
rm -f "$STAGED"/content/pt/assessment/* "$STAGED"/content/pt/pedagogy/* "$STAGED/content/courses/pt-vi.json" content/pt/_drafts/pack.json
python3 -I "$G/pt-objectives.py" .
python3 -I "$G/pt-units.py" .
# Concept cards and paradigm tables; also writes the staged source registry (original-portuguese-course).
python3 -I "$G/pt-concepts.py" .
ingest objectives
# Claim policy, attainment and RESEARCH.md, checked against the ingested objectives.
python3 -I "$G/pt-policy.py" .
ingest units
ingest concepts
# The lessons step will write the staged course pack; until every lesson has exercises the draft pack is it.
mkdir -p "$STAGED/content/courses"
cp content/pt/_drafts/pack.json "$STAGED/content/courses/pt-vi.json"
bun scripts/course-draft.ts syllabus --target pt
python3 -I "$G/pt-lex.py" . split
