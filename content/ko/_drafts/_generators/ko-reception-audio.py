"""ko-vi reception voice manifest (P4e promote step), after zh-reception-audio.py: ko has no clean recorded voice
(content/audio/voice-casts.json: no-clean-voice, D-11), so the manifest declares no voice and `storyAudio.bundled: false`
(the block ko-stories-seed.py writes to _drafts/stories/story-audio.json). Without this file every story would count as
bundled. An `audio.ts plan --lang ko --mode generate` stops on it ("no voices"), which is right until a voice is approved.

Staged (content/ko/_drafts/staged/content/ko/reception/audio-source-manifest.json); it moves with `author.ts promote`.
Run after ko-stories-seed.py. usage: python -I ko-reception-audio.py <repo root>
"""
import json, os, sys

ROOT = sys.argv[1]
cast = json.load(open(f"{ROOT}/content/audio/voice-casts.json", encoding="utf-8"))["languages"]["ko"]
if cast["status"] != "no-clean-voice":
    sys.exit(f"ko voice cast is {cast['status']}: write its voices and pins here, as zh-reception-audio.py does")
story_audio = json.load(open(f"{ROOT}/content/ko/_drafts/stories/story-audio.json", encoding="utf-8"))["storyAudio"]
manifest = {"version": 2, "pipelineVersion": 3, "storyPipelineVersion": 4, "storyAudio": story_audio,
            "note": "Korean has no bundled voice: no candidate passed the voice lineage gate (D-11, content/audio/voice-casts.json). Listening, dictation, speech models, partner lines and stories are read by the device's ko-KR voice (profile deviceVoiceScoredListening, QC 2026-11-05 §2). Google Cloud TTS is prepared and off until the owner decides B2.",
            "engines": "content/audio/engines.json", "voices": [], "excludedVoices": []}
out = f"{ROOT}/content/ko/_drafts/staged/content/ko/reception/audio-source-manifest.json"
os.makedirs(os.path.dirname(out), exist_ok=True)
with open(out, "w", encoding="utf-8", newline="\n") as f:
    f.write(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n")
print("ko reception manifest: no voice, story audio not bundled")
