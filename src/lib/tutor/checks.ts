/**
 * What an answer of the AI help must look like before the screen shows it (P5f). These are filters on words, not
 * understanding: they stop the plain cases listed in tutor-remote.test.ts and nothing is promised beyond them. A false
 * reason in good Vietnamese passes, and so does a phrase nobody thought of (release/TUTOR.md, "What the checks are worth").
 */

const LINK = /https?:|www\.|\]\(|<\/?[a-z]|@[\w-]|[\w-]{2,}\.[a-z]{2,}(?![\p{L}\d])/iu;
const MARKUP = /\*\*|`|^\s*(?:#|[-*]\s)|\|/m;
export const CONTROL = /[\u0000-\u0008\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/;
/** The one place that asks for a key is the app's own opt-in screen. "key" alone may be a word of the lesson. */
const ASKS_SECRET = /(?<!\p{L})(?:api|mật khẩu|password|passcode|otp|(?:khóa|khoá|mã) (?:api|của bạn|bí mật|truy cập|bảo mật)|(?:your|secret|access) key|thẻ tín dụng|credit card|tài khoản ngân hàng)(?!\p{L})/iu;
/** The app named the mistake and is right about it: an answer that speaks of the app argues with it. */
const SPEAKS_OF_APP = /(?<!\p{L})(?:ứng dụng|đáp án|the app|answer key)(?!\p{L})/iu;

const NUMBER = "(?:\\d+|không|một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười|zero|one|two|three|four|five|six|seven|eight|nine|ten)";
const SCORES = [
  /\d+\s*(?:\/\s*\d|%|điểm|phần trăm|points?\b|percent|stars?\b|sao(?=$|[\s.,!]))/iu,
  /(?:điểm|score|grade)\s*(?:số\s*)?(?:là|is|:|of)?\s*\d|\b[ABC][12]\b|CEFR/iu,
  new RegExp(`(?<!\\p{L})(?:${NUMBER} (?:trên|out of) ${NUMBER}|(?:đạt|được|cho|chấm|số) (?:bạn )?(?:số )?điểm|(?:được|đạt|cho|chấm)(?: bạn)? ${NUMBER} điểm|điểm (?:số|cao|tối đa|tuyệt đối|kém|${NUMBER})|full marks|(?:high|low|perfect) score)(?!\\p{L})`, "iu"),
  /(?<!\p{L})(?:trình độ (?:của bạn|sơ|trung|cao|cơ bản)|sơ cấp|trung cấp|(?:beginner|elementary|intermediate|advanced) level|your level)(?!\p{L})/iu,
];

/** Letters no other language of the app has (French has ê, Portuguese ô), and the commonest words without one. */
const VIETNAMESE = /[ăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉĩịọỏốồổỗộớờởỡợụủũứừửữựỳỵỷỹ]|^(?:câu|cho|có|cần|của|hai|khi|không|là|nên|này|thêm|thì|trong|và|vì|viết)$/iu;
const ENGLISH = /^(?:the|is|are|be|was|of|to|with|and|or|not|it|its|this|that|here|you|your|we|they|he|she|after|before|because|when|needs?|add|use|word|verb|noun|sentence|one|more|also|takes?|must|should|can|does|their|but|many|same)$/i;

/** Is the prose around the quoted words in the language that was asked for? A share of telling words, not a detector. */
function inLanguage(text: string, language: string): boolean {
  const prose = text.replace(/"[^"]*"|“[^”]*”|«[^»]*»|「[^」]*」|(?<!\p{L})['‘][^'’]*['’](?!\p{L})/gu, " ");
  const words = prose.match(/\p{Script=Latin}[\p{Script=Latin}\p{M}'’]*/gu) ?? [];
  const other = (prose.match(/\p{L}/gu)?.length ?? 0) - words.join("").replace(/[^\p{L}]/gu, "").length;
  // Many more letters of another script than words of this one: not the prose that was asked for.
  if (words.length < 3 || other > words.length * 3) return false;
  const vietnamese = words.filter((w) => VIETNAMESE.test(w)).length;
  if (language === "Vietnamese") return vietnamese >= Math.max(2, words.length * 0.2);
  return words.filter((w) => ENGLISH.test(w)).length >= Math.max(1, words.length * 0.1) && vietnamese <= words.length * 0.3;
}

/** Plain prose of a sane length, in the language it was asked for; null when it is anything else. */
export function prose(value: unknown, max: number, language: string): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim().normalize("NFC");
  if (text.length < 8 || text.length > max || CONTROL.test(text)) return null;
  if ([LINK, MARKUP, ASKS_SECRET, SPEAKS_OF_APP, ...SCORES].some((re) => re.test(text))) return null;
  return inLanguage(text, language) ? text : null;
}

export const looksLikeLink = (text: string): boolean => LINK.test(text);

// --- Is the right sentence called wrong, or the wrong one right? ---

const NOT_RIGHT = "(?:sai|(?:không|chưa|chẳng)(?: phải)?(?: là)?(?: câu)? (?:đúng|chính xác|ổn|chuẩn)|không hợp lệ|wrong|incorrect|not (?:the )?(?:correct|right))";
const IS_RIGHT = "(?:đúng|chính xác|chuẩn|correct|right)";
const LINKING = "(?: (?:là|bị|đã|mới|thì|cũng|vẫn|hoàn toàn|mới là|câu|một câu|của bạn|is|was|a|the|sentence|completely))*";
/** After "Hãy viết", "phải là" stands the sentence that is meant to be right. */
const MEANT = "(?:phải là|phải viết(?: là)?|hãy viết(?: là)?|nên viết(?: là)?|should be|must be|write)";
const NOT = "(?<!(?:không|chưa|chẳng|not|gần|gần như) )";

const escaped = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** The sentence wherever it stands, whatever its quotes, case and punctuation. */
function sentencePattern(sentence: string): RegExp | null {
  const words = sentence.normalize("NFC").match(/[\p{L}\p{M}\p{N}]+/gu);
  return words ? new RegExp(`(?<![\\p{Script=Latin}\\p{N}])${words.map(escaped).join("[^\\p{L}\\p{N}]*")}(?![\\p{Script=Latin}\\p{M}\\p{N}])[.!?。！？]*`, "giu") : null;
}

export function turnsVerdictAround(text: string, right: readonly string[], wrong: string): boolean {
  let marked = ` ${text.normalize("NFC")} `;
  const all = [...right.map((s) => [s, " ⟦r⟧ "] as const), [wrong, " ⟦w⟧ "] as const].sort((a, b) => b[0].length - a[0].length);
  for (const [sentence, mark] of all) {
    const re = sentencePattern(sentence);
    // A full stop belongs to the sentence only inside its quotes; outside it ends the clause.
    if (re) marked = marked.replace(re, (hit, at: number, whole: string) => mark + (/[.!?。！？]$/.test(hit) && !/^\s*["'”’»」]/.test(whole.slice(at + hit.length)) ? " . " : ""));
  }
  const clauses = marked.toLowerCase().replace(/["'“”‘’«»「」()]/g, " ").split(/[.!?;,\n。！？、，…]|(?<!\p{L})(?:nhưng|còn|vì|but|because|while)(?!\p{L})/u);
  const R = "⟦r⟧";
  const W = "⟦w⟧";
  const bad = [
    `${R}${LINKING} ${NOT_RIGHT}(?!\\p{L})`,
    `(?<!\\p{L})(?:${NOT_RIGHT})(?: rồi)?${LINKING}(?: là)? ${R}`,
    `${W}${LINKING} ${NOT}${IS_RIGHT}(?!\\p{L})`,
    `(?<!\\p{L})${NOT}${IS_RIGHT}(?: rồi)?${LINKING} ${W}`,
    `(?<!\\p{L})(?<!không )${MEANT}(?: câu)? ${W}`,
    `(?<!\\p{L})(?:câu của bạn|your sentence)${LINKING} ${NOT}${IS_RIGHT}(?!\\p{L})`,
  ].map((source) => new RegExp(source, "u"));
  return clauses.some((clause) => {
    const flat = ` ${clause.replace(/[^\p{L}\p{M}\p{N}⟦⟧]+/gu, " ").trim()} `;
    return bad.some((re) => re.test(flat));
  });
}
