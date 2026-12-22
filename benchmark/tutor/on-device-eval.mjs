import { getLlama, LlamaChatSession, QwenChatWrapper } from "node-llama-cpp"; import { readFileSync, writeFileSync } from "fs";
const G=process.env.G; const [model,out]=process.argv.slice(2); const NAME={de:"tiếng Đức",en:"tiếng Anh",es:"tiếng Tây Ban Nha",fr:"tiếng Pháp",it:"tiếng Ý",ja:"tiếng Nhật",ko:"tiếng Hàn",zh:"tiếng Trung"};
const items=[]; for(const l of Object.keys(NAME)){ const t=JSON.parse(readFileSync(`${G}/content/${l}/grammar/taxonomy.json`,"utf8")); for(const r of t.rules.slice(0,6)){ const e=r.examples[0]; items.push({l,rule:r.id,title:r.title.vi,ref:r.explain.vi,wrong:e.wrong,right:e.right,vi:e.native.vi}); } }
const llama=await getLlama({gpu:false,maxThreads:2}); const m=await llama.loadModel({modelPath:model}); const ctx=await m.createContext({contextSize:1024});
const grammar=await llama.createGrammarForJsonSchema({type:"object",properties:{explanation_vi:{type:"string"},example_right:{type:"string"}}});
const res=[]; const seq=ctx.getSequence();
for(const x of items){ await seq.clearHistory(); const s=new LlamaChatSession({contextSequence:seq,chatWrapper:new QwenChatWrapper({thoughts:"discourage"}),systemPrompt:"Bạn là giáo viên ngoại ngữ cho người Việt mới học. Trả lời ngắn, đúng, bằng tiếng Việt."});
 const t0=Date.now(); let a; try{ a=await s.prompt(`Người học ${NAME[x.l]} muốn nói: "${x.vi}"\nHọ viết: ${x.wrong}\nCâu đúng: ${x.right}\nGiải thích trong một hoặc hai câu tiếng Việt vì sao câu của họ sai, rồi cho một câu ${NAME[x.l]} khác dùng đúng luật đó.`,{grammar,maxTokens:220,temperature:0}); }catch(e){a=String(e)}
 res.push({...x,ms:Date.now()-t0,a}); writeFileSync(out,JSON.stringify(res,null,1)); }
process.exit(0);
