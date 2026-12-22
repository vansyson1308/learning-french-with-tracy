/**
 * The privacy policy — ONE source of truth (Phase 10 §42-§43), in both UI
 * languages since P2a. The in-app Privacy screen renders the sections of
 * the current UI language; release/PRIVACY_POLICY.md is the same text
 * rendered to Markdown — English first, then Vietnamese — (a test keeps
 * the two identical) for the store listing and the hosted copy.
 *
 * Wording discipline (both languages): the APP makes no network requests
 * of its own, but the operating system's speech service may use the
 * network when no on-device target-language model is available. Nothing
 * here may claim "100 % offline" or "your voice never leaves your device"
 * — those would be false on some devices, and the boundary is stated
 * instead. The Vietnamese text is a faithful translation of the English,
 * never a looser promise.
 */

import type { UiLanguage } from "./i18n/translate";
import { TUTOR_BUILT } from "./tutor/flag";

export const PRIVACY_POLICY_VERSION = "1.5";
export const PRIVACY_POLICY_EFFECTIVE = "2026-12-22";

export type PolicySection = { title: string; paragraphs: string[] };

export const PRIVACY_POLICY_SECTIONS: readonly PolicySection[] = [
  {
    title: "In short",
    paragraphs: [
      "This app teaches foreign languages to beginners. It has no account, no advertising, no analytics, and no server of its own. The app itself makes no network requests: your learning progress stays in the app's private storage on your device.",
      "The one exception to \"nothing leaves the device\" is speaking practice: the app asks your device's built-in speech recognition to turn what you say in the language you are learning into text, and that operating-system service may use the network on some devices. The section on speaking practice explains exactly what that means.",
    ],
  },
  {
    title: "What stays on your device",
    paragraphs: [
      "Learning progress: which lessons you finished, points and streaks, spaced-repetition scheduling for words you have met, the results of the level checks you take, your placement result, and settings such as theme, app language and daily goal. In stories the app also notes the parts you read or listened to, the words you looked up and your answers to the questions inside a story (at most the latest 500 notes), to choose which words to show or ask. As with every review, the answers also go into your review history, together with the wrong word you chose. When an answer breaks a grammar rule that the app can explain, the app notes which rule and when (at most ten notes a rule), never what you wrote. If you ask for a review schedule fitted to your memory, it is worked out from your own reviews on the device and kept there. If you start a trial of two ways of learning, the app keeps which of your words were taught which way and whether you remembered them; when the trial ends, only the counts and its dates stay. A result leaves the device only if you share it, and the file holds counts only. This is stored on your device in the app's private storage — a local database for your spaced-repetition cards and review history, and a settings store for everything else — and is not sent anywhere by the app.",
      "Device backups: on iPhone, a backup of your phone (iCloud or a computer) can include the app's private storage under Apple's own backup terms; on Android the app opts out of automatic app-data backup, so your progress is copied off the phone only when you export a backup yourself. When you import a backup, and once when the app first moves your history into the local database, the app keeps a safety copy of your previous progress as a file in its own documents folder on the device.",
      "Texts you add yourself: when you paste a text or open a file to read it in the app, the app keeps the text, how far you have read, and any word you add with a meaning you wrote. It also notes the parts you read or listened to and the words you looked up in them (at most the latest 200 notes, apart from those for stories). It keeps them in the same private storage, sends them nowhere, and includes them in the backups you make. The file is opened through your device's own file picker, so the app sees only the file you choose. You can delete each text and each word in the app; safety copies and backups made earlier still contain them.",
      "The dictionaries bundled with the app (word data, pronunciation, examples) are read-only content; apart from the words you look up inside a story or a text of your own, using them records nothing about you.",
      "Nothing you write in writing practice is kept in progress data; it is used to check your answer and show you feedback. At most the grammar rule it broke is noted, as described above.",
    ],
  },
  {
    title: "Speaking practice and the microphone",
    paragraphs: [
      "The microphone is used only after you tap the record button, and only while the recording indicator is shown. Nothing is recorded until you tap the record button.",
      "To understand what you said, the app uses your device's operating-system speech recognition (Apple's speech framework on iPhone, the Android speech recognizer on Android). The app asks for on-device recognition whenever your device supports it and has the speech pack for the language you are learning installed. If it does not, the operating system's service may send the audio to the platform provider (Apple or Google) to be recognized, under that provider's own privacy terms. The app does not operate any speech server and never receives your audio from anyone.",
      "Before a spoken check that could use network-backed recognition, the app tells you so and lets you choose to skip it. Skipping never counts against you.",
      "What the app keeps: the recognized text is used only to check your answer and is held in memory for the current session; it is not written to your progress data or to backups. In practice mode, when your device supports it, a recording of your attempt is saved in a temporary cache folder so you can listen to yourself; it is deleted when you move on and the whole folder is swept at the end of the session. Scored checks never keep a recording.",
      "You can withdraw microphone or speech-recognition permission at any time in your device's settings. Every lesson, reading, listening and writing feature keeps working without them; only the speaking parts are then skipped.",
    ],
  },
  {
    title: "Backups you create",
    paragraphs: [
      "Export creates a backup file of your learning progress only when you tap Export, and hands it to your device's share sheet so you decide where it goes (a file app, cloud storage you already use, or another device). Import reads a backup file you pick. The app never uploads or downloads backups by itself.",
      "A backup contains the progress described above, and the texts and words you added yourself. It never contains audio, transcripts of your speech, or anything you did not do in the app.",
    ],
  },
  {
    title: "Permissions the app declares",
    paragraphs: [
      "Microphone (iPhone and Android) and speech recognition (iPhone): used only for speaking practice, as described above.",
      "Android also lists standard entries that show no prompt: INTERNET (declared by the underlying framework; the app makes no requests of its own), VIBRATE (haptic feedback), and MODIFY_AUDIO_SETTINGS (to route playback correctly). The app declares no background service and does not record or play audio in the background.",
    ],
  },
  {
    title: "Third-party code",
    paragraphs: [
      "The app is built from open-source libraries (Expo, React Native, the ts-fsrs scheduler and others, listed under Licenses & attributions). None of them is an analytics, advertising or crash-reporting service, and none receives data from this app. Your device's speech service is part of the operating system, not a library shipped with the app.",
      "The app contains a switch for an optional AI tutor. It is disabled: the app contains no AI service credentials, makes no AI requests, and no AI is ever involved in checking or scoring your work.",
    ],
  },
  {
    title: "Children",
    paragraphs: [
      "The app collects no personal data from anyone, including children. It has no accounts, no messaging, no advertising and no purchases.",
    ],
  },
  {
    title: "Your choices and deleting your data",
    paragraphs: [
      "All of your data is on your device. Deleting the app removes all of it. Backups you exported are files under your own control; delete them wherever you saved them.",
      "Because nothing is collected, there is nothing to request access to or to have deleted on our side.",
    ],
  },
  {
    title: "Changes and contact",
    paragraphs: [
      "If a future version changes any of this — for example if an optional online feature is ever added — this policy will be updated first, with a new version number and date, and the change will be described in the app.",
      "The support contact for this app is published on its store listing.",
    ],
  },
];

/** Tiếng Việt — bản dịch trung thành của chính sách tiếng Anh ở trên (cùng số mục, cùng ranh giới). */
export const PRIVACY_POLICY_SECTIONS_VI: readonly PolicySection[] = [
  {
    title: "Tóm tắt",
    paragraphs: [
      "Ứng dụng này dạy ngoại ngữ cho người mới bắt đầu. Không có tài khoản, không quảng cáo, không phân tích dữ liệu, và không có máy chủ riêng. Bản thân ứng dụng không gửi yêu cầu mạng nào: tiến độ học của bạn ở trong bộ nhớ riêng của ứng dụng trên thiết bị của bạn.",
      "Ngoại lệ duy nhất của “không có gì rời khỏi thiết bị” là luyện nói: ứng dụng nhờ tính năng nhận dạng giọng nói có sẵn của thiết bị chuyển lời bạn nói bằng ngôn ngữ bạn đang học thành văn bản, và dịch vụ của hệ điều hành đó có thể dùng mạng trên một số thiết bị. Mục về luyện nói giải thích chính xác điều này nghĩa là gì.",
    ],
  },
  {
    title: "Những gì ở lại trên thiết bị của bạn",
    paragraphs: [
      "Tiến độ học: bài học bạn đã hoàn thành, điểm và chuỗi ngày, lịch ôn tập ngắt quãng cho các từ bạn đã gặp, kết quả các bài kiểm tra trình độ bạn làm, kết quả kiểm tra đầu vào, và các cài đặt như giao diện, ngôn ngữ hiển thị và mục tiêu hằng ngày. Khi bạn đọc truyện, ứng dụng còn ghi lại phần bạn đã đọc hoặc nghe, những từ bạn tra và câu trả lời của bạn cho các câu hỏi trong truyện (nhiều nhất là 500 ghi chép gần nhất), để chọn từ nào cần hiện nghĩa hoặc cần hỏi. Như mọi lần ôn, các câu trả lời này cũng được ghi vào lịch sử ôn tập, kèm từ bạn chọn nhầm. Khi một câu trả lời sai vì một quy tắc ngữ pháp mà ứng dụng giải thích được, ứng dụng ghi lại đó là quy tắc nào và vào lúc nào (nhiều nhất mười ghi chép cho mỗi quy tắc), không bao giờ ghi câu bạn đã viết. Nếu bạn yêu cầu một lịch ôn khớp với trí nhớ của mình, lịch đó được tính từ chính các lần ôn của bạn ngay trên thiết bị và được giữ ở đó. Nếu bạn bắt đầu một thử nghiệm so hai cách học, ứng dụng ghi lại từ nào của bạn được học theo cách nào và bạn có nhớ từ đó không; khi thử nghiệm kết thúc, chỉ còn lại các con số và ngày bắt đầu, ngày kết thúc. Kết quả chỉ rời thiết bị khi bạn chia sẻ, và tệp đó chỉ có số lượng. Dữ liệu này được lưu trên thiết bị của bạn trong bộ nhớ riêng của ứng dụng — một cơ sở dữ liệu cục bộ cho thẻ ôn tập ngắt quãng và lịch sử ôn tập, và một kho cài đặt cho mọi thứ còn lại — và không được ứng dụng gửi đi đâu cả.",
      "Sao lưu thiết bị: trên iPhone, bản sao lưu điện thoại (iCloud hoặc máy tính) có thể bao gồm bộ nhớ riêng của ứng dụng theo điều khoản sao lưu của Apple; trên Android, ứng dụng không tham gia sao lưu dữ liệu ứng dụng tự động, nên tiến độ của bạn chỉ được sao chép ra khỏi điện thoại khi chính bạn xuất bản sao lưu. Khi bạn nhập một bản sao lưu, và một lần duy nhất khi ứng dụng chuyển lịch sử của bạn vào cơ sở dữ liệu cục bộ, ứng dụng giữ một bản sao an toàn của tiến độ trước đó dưới dạng tệp trong thư mục tài liệu riêng của nó trên thiết bị.",
      "Bài đọc bạn tự thêm: khi bạn dán một văn bản hoặc mở một tệp để đọc trong ứng dụng, ứng dụng giữ văn bản đó, chỗ bạn đã đọc tới, và những từ bạn thêm cùng nghĩa do bạn ghi. Ứng dụng còn ghi lại phần bạn đã đọc hoặc nghe và những từ bạn tra trong các bài này (nhiều nhất là 200 ghi chép gần nhất, tách riêng với truyện). Ứng dụng giữ chúng trong cùng bộ nhớ riêng, không gửi đi đâu cả, và đưa chúng vào các bản sao lưu bạn tạo. Tệp được mở qua trình chọn tệp của chính thiết bị, nên ứng dụng chỉ thấy tệp bạn chọn. Bạn có thể xóa từng bài và từng từ trong ứng dụng; các bản sao an toàn và bản sao lưu tạo trước đó vẫn còn chứa chúng.",
      "Các từ điển đi kèm ứng dụng (dữ liệu từ, cách phát âm, ví dụ) là nội dung chỉ đọc; ngoài những từ bạn tra trong truyện hoặc trong bài đọc của bạn, việc dùng chúng không ghi lại gì về bạn.",
      "Những gì bạn viết trong phần luyện viết không được lưu ngoài việc kiểm tra câu trả lời và hiển thị nhận xét; chúng không được giữ trong dữ liệu tiến độ.",
    ],
  },
  {
    title: "Luyện nói và micrô",
    paragraphs: [
      "Micrô chỉ được dùng sau khi bạn chạm nút ghi âm, và chỉ trong lúc chỉ báo ghi âm hiển thị. Không có gì được ghi cho đến khi bạn chạm nút ghi âm.",
      "Để hiểu bạn đã nói gì, ứng dụng dùng tính năng nhận dạng giọng nói của hệ điều hành trên thiết bị (khung nhận dạng giọng nói của Apple trên iPhone, bộ nhận dạng giọng nói của Android trên Android). Ứng dụng yêu cầu nhận dạng ngay trên thiết bị bất cứ khi nào thiết bị của bạn hỗ trợ và đã cài gói nhận dạng cho ngôn ngữ bạn đang học. Nếu không, dịch vụ của hệ điều hành có thể gửi âm thanh đến nhà cung cấp nền tảng (Apple hoặc Google) để nhận dạng, theo điều khoản quyền riêng tư của chính nhà cung cấp đó. Ứng dụng không vận hành máy chủ nhận dạng giọng nói nào và không bao giờ nhận âm thanh của bạn từ bất kỳ ai.",
      "Trước một bài kiểm tra nói có thể dùng nhận dạng qua mạng, ứng dụng sẽ báo cho bạn biết và cho bạn chọn bỏ qua. Bỏ qua không bao giờ bị tính là điểm trừ.",
      "Những gì ứng dụng giữ lại: văn bản được nhận dạng chỉ dùng để kiểm tra câu trả lời và được giữ trong bộ nhớ tạm cho phiên hiện tại; nó không được ghi vào dữ liệu tiến độ hay bản sao lưu. Ở chế độ luyện tập, khi thiết bị hỗ trợ, bản ghi âm lượt thử của bạn được lưu trong một thư mục bộ nhớ đệm tạm thời để bạn nghe lại chính mình; nó bị xóa khi bạn chuyển bước và cả thư mục được dọn sạch khi kết thúc phiên. Các bài kiểm tra có chấm điểm không bao giờ giữ bản ghi âm.",
      "Bạn có thể thu hồi quyền micrô hoặc nhận dạng giọng nói bất cứ lúc nào trong cài đặt của thiết bị. Mọi tính năng bài học, đọc, nghe và viết vẫn hoạt động mà không cần các quyền đó; chỉ các phần nói sẽ được bỏ qua.",
    ],
  },
  {
    title: "Bản sao lưu bạn tạo",
    paragraphs: [
      "Xuất tạo một tệp sao lưu tiến độ học chỉ khi bạn chạm Xuất, và chuyển tệp đó cho bảng chia sẻ của thiết bị để bạn quyết định nơi lưu (ứng dụng tệp, dịch vụ lưu trữ đám mây bạn đang dùng, hoặc một thiết bị khác). Nhập đọc tệp sao lưu bạn chọn. Ứng dụng không bao giờ tự tải lên hay tải xuống bản sao lưu.",
      "Bản sao lưu chứa tiến độ được mô tả ở trên, cùng các bài đọc và các từ bạn tự thêm. Nó không bao giờ chứa âm thanh, bản ghi lời nói của bạn, hay bất cứ điều gì bạn không làm trong ứng dụng.",
    ],
  },
  {
    title: "Các quyền ứng dụng khai báo",
    paragraphs: [
      "Micrô (iPhone và Android) và nhận dạng giọng nói (iPhone): chỉ dùng cho luyện nói, như mô tả ở trên.",
      "Android còn liệt kê các mục tiêu chuẩn không hiện hộp thoại: INTERNET (do nền tảng bên dưới khai báo; ứng dụng không tự gửi yêu cầu nào), VIBRATE (phản hồi rung), và MODIFY_AUDIO_SETTINGS (để định tuyến phát âm thanh đúng cách). Ứng dụng không khai báo dịch vụ chạy nền và không ghi âm hay phát âm thanh khi chạy nền.",
    ],
  },
  {
    title: "Mã của bên thứ ba",
    paragraphs: [
      "Ứng dụng được xây dựng từ các thư viện mã nguồn mở (Expo, React Native, bộ lập lịch ts-fsrs và các thư viện khác, liệt kê ở mục Giấy phép & ghi công). Không thư viện nào là dịch vụ phân tích, quảng cáo hay báo cáo sự cố, và không thư viện nào nhận dữ liệu từ ứng dụng này. Dịch vụ nhận dạng giọng nói của thiết bị là một phần của hệ điều hành, không phải thư viện đi kèm ứng dụng.",
      "Ứng dụng có một công tắc cho trợ lý AI tùy chọn. Công tắc này đang tắt: ứng dụng không chứa thông tin đăng nhập dịch vụ AI nào, không gửi yêu cầu AI nào, và không có AI nào tham gia kiểm tra hay chấm điểm bài làm của bạn.",
    ],
  },
  {
    title: "Trẻ em",
    paragraphs: [
      "Ứng dụng không thu thập dữ liệu cá nhân của bất kỳ ai, kể cả trẻ em. Không có tài khoản, không nhắn tin, không quảng cáo và không mua hàng.",
    ],
  },
  {
    title: "Lựa chọn của bạn và xóa dữ liệu",
    paragraphs: [
      "Toàn bộ dữ liệu của bạn nằm trên thiết bị của bạn. Xóa ứng dụng sẽ xóa tất cả. Các bản sao lưu bạn đã xuất là tệp do bạn tự kiểm soát; hãy xóa chúng ở nơi bạn đã lưu.",
      "Vì không có gì được thu thập, nên không có gì để yêu cầu truy cập hay yêu cầu xóa ở phía chúng tôi.",
    ],
  },
  {
    title: "Thay đổi và liên hệ",
    paragraphs: [
      "Nếu một phiên bản sau thay đổi bất kỳ điều gì ở đây — ví dụ nếu có thêm một tính năng trực tuyến tùy chọn — chính sách này sẽ được cập nhật trước, với số phiên bản và ngày mới, và thay đổi sẽ được mô tả trong ứng dụng.",
      "Thông tin liên hệ hỗ trợ của ứng dụng được công bố trên trang cửa hàng của ứng dụng.",
    ],
  },
];

const BY_LANGUAGE: Record<UiLanguage, readonly PolicySection[]> = {
  en: PRIVACY_POLICY_SECTIONS,
  vi: PRIVACY_POLICY_SECTIONS_VI,
};

export const PRIVACY_POLICY_HEADING: Record<UiLanguage, string> = {
  en: "Privacy policy",
  vi: "Chính sách quyền riêng tư",
};

/**
 * P5f: the policy of a build WITH the optional AI help (EXPO_PUBLIC_TUTOR=1; no build of this repository today). It is
 * the text above with every sentence replaced that such a build would make untrue, and one section more. The app shows
 * the policy of the build it is; a test holds that each sentence below is found and that the two languages match.
 */
export const PRIVACY_POLICY_VERSION_WITH_AI = "2.0";
type AiEdits = { replace: readonly (readonly [from: string, to: string])[]; section: PolicySection };
const WITH_AI: Record<UiLanguage, AiEdits> = {
  en: {
    replace: [
      ["The app itself makes no network requests: your", "The app itself makes no network requests, except for AI help if you turn it on: your"],
      [
        "The one exception to \"nothing leaves the device\" is speaking practice: the app asks",
        "There are two exceptions to \"nothing leaves the device\". One is AI help, which is off until you turn it on and has its own section below. The other is speaking practice: the app asks",
      ],
      ["(declared by the underlying framework; the app makes no requests of its own)", "(used only for AI help, and only after you turn it on)"],
      [
        "The app contains a switch for an optional AI tutor. It is disabled: the app contains no AI service credentials, makes no AI requests, and no AI is ever involved in checking or scoring your work.",
        "The app contains no AI service credentials of its own, and no AI is ever involved in checking or scoring your work.",
      ],
      ["Deleting the app removes all of it.", "Deleting the app removes all of it, with one exception: an iPhone can keep the key you typed for AI help, so turn AI help off before you delete the app."],
      [" — for example if an optional online feature is ever added —", ""],
    ],
    section: {
      title: "AI help (off until you turn it on)",
      paragraphs: [
        "AI help can explain a mistake the app has found, or give advice on a text you wrote. You choose the provider (OpenAI or a service that works the same way, Google Gemini, or Anthropic) and use your own key and your own contract with it. The provider bills you, not us.",
        "Nothing is sent when you turn it on. Each time you press \"Why?\" or \"Hints\", the app sends one message from your phone straight to the provider you chose: the current exercise, the rule or the points the app has already found, and the sentence or text you wrote for it. It does not send your progress, your level, other answers, recordings, recognized speech, your name or any identifier of ours. As with every internet connection, the provider sees your network address. Do not write personal details into an exercise you ask about.",
        "What the provider does with the message is decided by its own terms, not by this policy. It can keep it for a time, and some free plans use it to improve their products. Providers also have a minimum age; Google's is 18.",
        "The key is stored only in your phone's secure storage. It is not part of your progress, your backups or your exports. The app does not store the answers and does not keep a record of the requests. You can turn AI help off at any time in your profile: this stops a request that is under way and deletes the key from the phone. A message that has already been sent can only be deleted by the provider.",
      ],
    },
  },
  vi: {
    replace: [
      ["Bản thân ứng dụng không gửi yêu cầu mạng nào: tiến độ", "Bản thân ứng dụng không gửi yêu cầu mạng nào, trừ phần trợ giúp bằng AI nếu bạn bật nó: tiến độ"],
      [
        "Ngoại lệ duy nhất của “không có gì rời khỏi thiết bị” là luyện nói: ứng dụng nhờ",
        "Có hai ngoại lệ của “không có gì rời khỏi thiết bị”. Một là trợ giúp bằng AI, luôn tắt cho đến khi bạn bật và có mục riêng ở dưới. Hai là luyện nói: ứng dụng nhờ",
      ],
      ["(do nền tảng bên dưới khai báo; ứng dụng không tự gửi yêu cầu nào)", "(chỉ dùng cho trợ giúp bằng AI, và chỉ sau khi bạn bật)"],
      [
        "Ứng dụng có một công tắc cho trợ lý AI tùy chọn. Công tắc này đang tắt: ứng dụng không chứa thông tin đăng nhập dịch vụ AI nào, không gửi yêu cầu AI nào, và không có AI nào tham gia kiểm tra hay chấm điểm bài làm của bạn.",
        "Ứng dụng không chứa thông tin đăng nhập dịch vụ AI nào của riêng nó, và không có AI nào tham gia kiểm tra hay chấm điểm bài làm của bạn.",
      ],
      ["Xóa ứng dụng sẽ xóa tất cả.", "Xóa ứng dụng sẽ xóa tất cả, trừ một thứ: iPhone có thể giữ lại khóa bạn đã nhập cho trợ giúp bằng AI, nên hãy tắt trợ giúp này trước khi xóa ứng dụng."],
      [" — ví dụ nếu có thêm một tính năng trực tuyến tùy chọn —", ","],
    ],
    section: {
      title: "Trợ giúp bằng AI (tắt cho đến khi bạn bật)",
      paragraphs: [
        "Trợ giúp bằng AI có thể giải thích một lỗi mà ứng dụng đã tìm ra, hoặc góp ý cho đoạn bạn viết. Bạn chọn nhà cung cấp (OpenAI hoặc một dịch vụ hoạt động giống như vậy, Google Gemini, hoặc Anthropic) và dùng khóa của bạn, theo hợp đồng của bạn với họ. Nhà cung cấp tính tiền với bạn, không phải chúng tôi.",
        "Khi bạn bật, chưa có gì được gửi. Mỗi lần bạn bấm “Tại sao?” hoặc “Gợi ý”, ứng dụng gửi một tin từ điện thoại của bạn thẳng đến nhà cung cấp bạn chọn: bài tập đang làm, quy tắc hoặc các điểm ứng dụng đã tìm ra, và câu hoặc đoạn bạn viết cho bài đó. Ứng dụng không gửi tiến độ, trình độ, các câu trả lời khác, bản ghi âm, lời nói đã nhận dạng, tên của bạn hay mã nhận dạng nào của chúng tôi. Như mọi kết nối internet, nhà cung cấp thấy địa chỉ mạng của bạn. Đừng viết thông tin cá nhân vào bài mà bạn sẽ hỏi AI.",
        "Nhà cung cấp làm gì với tin đó là theo điều khoản của họ, không theo chính sách này. Họ có thể giữ lại một thời gian, và một số gói miễn phí dùng nội dung đó để cải thiện sản phẩm của họ. Nhà cung cấp cũng có quy định về tuổi; Google yêu cầu từ 18 tuổi.",
        "Khóa chỉ được lưu trong bộ nhớ bảo mật của điện thoại. Khóa không nằm trong tiến độ, bản sao lưu hay tệp bạn xuất. Ứng dụng không lưu câu trả lời của AI và không giữ nhật ký các lần gửi. Bạn có thể tắt trợ giúp bằng AI bất cứ lúc nào trong hồ sơ: ứng dụng dừng yêu cầu đang chạy và xóa khóa khỏi điện thoại. Tin đã gửi đi thì chỉ nhà cung cấp mới xóa được.",
      ],
    },
  },
};

/** The new section stands before "Backups", where the text about what can leave the phone ends. */
const AI_SECTION_AT = 3;
function withAi(sections: readonly PolicySection[], { replace, section }: AiEdits): PolicySection[] {
  const edited = sections.map((s) => ({ title: s.title, paragraphs: s.paragraphs.map((p) => replace.reduce((text, [from, to]) => text.replace(from, to), p)) }));
  return [...edited.slice(0, AI_SECTION_AT), section, ...edited.slice(AI_SECTION_AT)];
}

/** The policy sections in a UI language, for a build with or without the AI help (default: this build). */
export function privacyPolicySections(lang: UiLanguage, ai: boolean = TUTOR_BUILT): readonly PolicySection[] {
  return ai ? withAi(BY_LANGUAGE[lang], WITH_AI[lang]) : BY_LANGUAGE[lang];
}

/** Version line in a UI language. */
export function privacyPolicyVersionLine(lang: UiLanguage, ai: boolean = TUTOR_BUILT): string {
  const version = ai ? PRIVACY_POLICY_VERSION_WITH_AI : PRIVACY_POLICY_VERSION;
  return lang === "vi" ? `Phiên bản ${version} — hiệu lực từ ${PRIVACY_POLICY_EFFECTIVE}` : `Version ${version} — effective ${PRIVACY_POLICY_EFFECTIVE}`;
}

function renderOne(lang: UiLanguage, ai: boolean): string[] {
  const lines: string[] = [`# ${PRIVACY_POLICY_HEADING[lang]}`, "", privacyPolicyVersionLine(lang, ai), ""];
  for (const section of privacyPolicySections(lang, ai)) {
    lines.push(`## ${section.title}`, "");
    for (const paragraph of section.paragraphs) lines.push(paragraph, "");
  }
  return lines;
}

/** The policy as Markdown — English, then Vietnamese (release/PRIVACY_POLICY.md is exactly this). */
export function renderPrivacyPolicyMarkdown(ai: boolean = TUTOR_BUILT): string {
  return [...renderOne("en", ai), "---", "", ...renderOne("vi", ai)].join("\n");
}
