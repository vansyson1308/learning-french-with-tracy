/**
 * P5f: the privacy policy of a build WITH the optional AI help (EXPO_PUBLIC_TUTOR=1; no build of this repository today).
 * It is the text of ../privacy-policy.ts with every sentence replaced that such a build would make untrue, and one
 * section more. The app shows the policy of the build it is, and a normal build does not even contain this text. A test
 * holds that each sentence below is found and that the two languages match.
 */
import type { UiLanguage } from "../i18n/translate";
import type { PolicySection } from "../privacy-policy";

export const PRIVACY_POLICY_VERSION_WITH_AI = "2.0";
export type AiEdits = { replace: readonly (readonly [from: string, to: string])[]; section: PolicySection };
export const WITH_AI: Record<UiLanguage, AiEdits> = {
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
        "AI help can explain a mistake the app has found, or give advice on a text you wrote. You choose the provider (OpenAI or a service that works the same way, or Anthropic) and use your own key and your own contract with it. The provider bills you, not us.",
        "Nothing is sent when you turn it on. Each time you press \"Why?\" or \"Hints\", the app sends one message from your phone straight to the provider you chose: the current exercise, the rule or the points the app has already found, and the sentence or text you wrote for it. It does not send your progress, your level, other answers, recordings, recognized speech or any identifier of ours, and it does not add your name. What you write about yourself in the exercise is part of the message. As with every internet connection, the provider sees your network address. So use an invented name and no personal details in an exercise you ask about.",
        "What the provider does with the message is decided by its own terms, not by this policy. It can keep it for a time, and some free plans use it to improve their products. Providers also have rules about age and about private use, which you have to follow.",
        "The key is stored only in your phone's secure storage. It is not part of your progress, your backups or your exports. The app does not store the answers and does not keep a record of the requests. You can turn AI help off at any time in your profile: this stops a request that is under way and deletes the key from the phone. If the phone cannot delete it, the app says so and lets you try again. A message that has already been sent can only be deleted by the provider.",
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
        "Trợ giúp bằng AI có thể giải thích một lỗi mà ứng dụng đã tìm ra, hoặc góp ý cho đoạn bạn viết. Bạn chọn nhà cung cấp (OpenAI hoặc một dịch vụ hoạt động giống như vậy, hoặc Anthropic) và dùng khóa của bạn, theo hợp đồng của bạn với họ. Nhà cung cấp tính tiền với bạn, không phải chúng tôi.",
        "Khi bạn bật, chưa có gì được gửi. Mỗi lần bạn bấm “Tại sao?” hoặc “Gợi ý”, ứng dụng gửi một tin từ điện thoại của bạn thẳng đến nhà cung cấp bạn chọn: bài tập đang làm, quy tắc hoặc các điểm ứng dụng đã tìm ra, và câu hoặc đoạn bạn viết cho bài đó. Ứng dụng không gửi tiến độ, trình độ, các câu trả lời khác, bản ghi âm, lời nói đã nhận dạng hay mã nhận dạng nào của chúng tôi, và không tự thêm tên bạn. Những gì bạn viết về mình trong bài thì nằm trong tin đó. Như mọi kết nối internet, nhà cung cấp thấy địa chỉ mạng của bạn. Vì vậy, trong bài mà bạn sẽ hỏi AI, hãy dùng tên tự đặt và đừng viết thông tin cá nhân.",
        "Nhà cung cấp làm gì với tin đó là theo điều khoản của họ, không theo chính sách này. Họ có thể giữ lại một thời gian, và một số gói miễn phí dùng nội dung đó để cải thiện sản phẩm của họ. Nhà cung cấp cũng có quy định về tuổi và về việc dùng cho mục đích cá nhân mà bạn phải theo.",
        "Khóa chỉ được lưu trong bộ nhớ bảo mật của điện thoại. Khóa không nằm trong tiến độ, bản sao lưu hay tệp bạn xuất. Ứng dụng không lưu câu trả lời của AI và không giữ nhật ký các lần gửi. Bạn có thể tắt trợ giúp bằng AI bất cứ lúc nào trong hồ sơ: ứng dụng dừng yêu cầu đang chạy và xóa khóa khỏi điện thoại. Nếu máy không xóa được khóa, ứng dụng báo cho bạn và cho bạn thử lại. Tin đã gửi đi thì chỉ nhà cung cấp mới xóa được.",
      ],
    },
  },
};
