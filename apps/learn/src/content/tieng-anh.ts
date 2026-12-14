/** Môn Tiếng Anh: nội dung mẫu tự soạn. Thêm đề mới bằng cách thêm phần tử vào các mảng bên dưới. */
import type { Subject, Question } from "./types";
type Lvl = "B1" | "B2" | "C1";
type ReadingTest = { id: string; title: string; level: Lvl; passage: string; questions: Question[] };
type ListeningTest = { id: string; title: string; level: Lvl; transcript: string; questions: Question[] };
type WritingT = { id: string; title: string; kind: string; minWords: number; minutes: number; prompt: string; tips: string[] };
type SpeakingT = { id: string; part: number; title: string; prompt: string; prepSeconds: number; speakSeconds: number; points?: string[] };
type Word = { id: string; en: string; ipa: string; vi: string; level: Lvl; example: string };

const reading: ReadingTest[] = [
  {
    id: "r1", title: "The Rise of Remote Work", level: "B1",
    passage:
      "Over the past decade, more and more people have started working from home. Before 2020, only a small number of companies allowed employees to work remotely, and most managers believed that workers were less productive without supervision. However, the pandemic forced thousands of offices to close, and many firms were surprised to find that their staff continued to perform well.\n\nRemote work has clear advantages. Employees save time and money because they do not have to commute, and many report having a better balance between work and family life. Companies can also reduce the cost of renting large offices. On the other hand, some workers feel lonely at home and miss the daily contact with colleagues. It can also be difficult to switch off after work when your desk is only a few steps from your bed.\n\nAs a result, many organisations now prefer a hybrid model. Staff work from the office two or three days a week and stay at home on the other days. This approach keeps the social side of work while still offering flexibility.",
    questions: [
      { id: "r1-1", q: "What did most managers believe before 2020?", options: ["Remote workers were more creative.", "Employees worked less well without supervision.", "Offices were too expensive.", "Hybrid work was ideal."], answer: 1, explain: "Đoạn 1: 'most managers believed that workers were less productive without supervision'." },
      { id: "r1-2", q: "Why were many firms surprised during the pandemic?", options: ["Staff left their jobs.", "Staff kept performing well at home.", "Offices became cheaper.", "Managers stopped working."], answer: 1, explain: "'many firms were surprised to find that their staff continued to perform well'." },
      { id: "r1-3", q: "Which is NOT mentioned as an advantage of remote work?", options: ["Saving commuting time", "Better work–life balance", "Lower office rental costs", "Higher salaries"], answer: 3, explain: "Lương cao hơn không được nhắc tới." },
      { id: "r1-4", q: "What is one disadvantage of working from home?", options: ["Workers feel lonely.", "Workers travel too far.", "Workers earn less.", "Workers have no computers."], answer: 0, explain: "'some workers feel lonely at home'." },
      { id: "r1-5", q: "What is a hybrid model?", options: ["Working only at home", "Working only in the office", "Working partly at home and partly in the office", "Working at night"], answer: 2, explain: "'Staff work from the office two or three days a week and stay at home on the other days'." },
    ],
  },
  {
    id: "r2", title: "Why Cities Need Green Spaces", level: "B2",
    passage:
      "Urban planners have long argued that parks and gardens are not luxuries but necessities. Research consistently shows that residents who live near green spaces report lower levels of stress and are more likely to exercise regularly. Trees also play a practical role: they absorb pollutants, provide shade and can reduce summer temperatures in dense neighbourhoods by several degrees.\n\nDespite these benefits, green areas are often the first casualties when land becomes scarce. Developers tend to see an empty plot as an opportunity for housing or offices, and local governments facing budget pressure are reluctant to turn down the revenue. Critics, however, point out that the long-term costs of neglecting nature — from higher healthcare spending to increased energy use for air conditioning — frequently outweigh the short-term gains.\n\nSome cities have responded creatively. Rooftop gardens, vertical forests on apartment blocks and temporary 'pocket parks' on unused lots allow nature to coexist with high-density living. Whether such initiatives can replace full-sized parks remains a matter of debate, but they demonstrate that even limited space can be used imaginatively.",
    questions: [
      { id: "r2-1", q: "According to the passage, residents near green spaces tend to…", options: ["earn more money", "feel less stressed", "move house less often", "use public transport"], answer: 1, explain: "'report lower levels of stress'." },
      { id: "r2-2", q: "Why are green areas often lost?", options: ["People dislike parks.", "Land is valuable for building.", "Trees are expensive to plant.", "Parks cause pollution."], answer: 1, explain: "Developers see empty plots as opportunities for housing or offices." },
      { id: "r2-3", q: "The word 'outweigh' in paragraph 2 is closest in meaning to…", options: ["be heavier than", "be more important than", "be similar to", "be cheaper than"], answer: 1, explain: "outweigh = lớn hơn/quan trọng hơn." },
      { id: "r2-4", q: "What are 'pocket parks'?", options: ["Large national parks", "Small temporary green spaces", "Indoor shopping malls", "Private gardens"], answer: 1, explain: "'temporary pocket parks on unused lots'." },
      { id: "r2-5", q: "The writer's attitude to rooftop gardens and vertical forests is…", options: ["strongly negative", "completely certain", "cautiously positive", "indifferent"], answer: 2, explain: "Tác giả cho rằng còn tranh luận nhưng chứng minh được sự sáng tạo → tích cực thận trọng." },
    ],
  },
];

const listening: ListeningTest[] = [
  {
    id: "l1", title: "Booking a Language Course", level: "B1",
    transcript:
      "Receptionist: Good morning, Greenfield Language School. How can I help you? Caller: Hi, I'd like to enrol in an evening English course. Receptionist: Certainly. We have classes on Tuesday and Thursday from six thirty to eight thirty. The course lasts ten weeks and costs two hundred and fifty dollars. Caller: Is there a discount for students? Receptionist: Yes, students get fifteen percent off if they show a valid card. Caller: Great. And when does the next course start? Receptionist: It starts on the third of March. You should register by the twenty-fourth of February.",
    questions: [
      { id: "l1-1", q: "When are the evening classes?", options: ["Monday and Wednesday", "Tuesday and Thursday", "Friday and Saturday", "Every day"], answer: 1, explain: "'Tuesday and Thursday from six thirty to eight thirty'." },
      { id: "l1-2", q: "How long is the course?", options: ["Six weeks", "Eight weeks", "Ten weeks", "Twelve weeks"], answer: 2, explain: "'The course lasts ten weeks'." },
      { id: "l1-3", q: "What discount can students get?", options: ["5%", "10%", "15%", "50%"], answer: 2, explain: "'fifteen percent off'." },
      { id: "l1-4", q: "By when should the caller register?", options: ["3 March", "24 February", "24 March", "3 February"], answer: 1, explain: "'register by the twenty-fourth of February'." },
    ],
  },
  {
    id: "l2", title: "A Talk on Sleep and Learning", level: "B2",
    transcript:
      "Today I'd like to talk about the relationship between sleep and memory. Many students believe that staying up all night before an exam is the best way to prepare. In fact, research suggests the opposite. During deep sleep, the brain moves new information from short-term to long-term memory, a process called consolidation. A study of two hundred university students found that those who slept eight hours after learning a list of words remembered almost forty percent more the next day than those who stayed awake. The lesson is simple: study in good time, and protect your sleep, especially the night before an important test.",
    questions: [
      { id: "l2-1", q: "What is the speaker's main point?", options: ["Students should study all night.", "Sleep helps memory.", "Exams are too difficult.", "Short-term memory is useless."], answer: 1, explain: "Chủ đề: mối liên hệ giữa giấc ngủ và trí nhớ." },
      { id: "l2-2", q: "What happens during deep sleep?", options: ["The brain stops working.", "Information moves to long-term memory.", "People forget old words.", "Dreams become longer."], answer: 1, explain: "'moves new information from short-term to long-term memory'." },
      { id: "l2-3", q: "How many students took part in the study?", options: ["Twenty", "One hundred", "Two hundred", "Four hundred"], answer: 2, explain: "'two hundred university students'." },
      { id: "l2-4", q: "What advice does the speaker give?", options: ["Study late at night.", "Avoid exams.", "Study early and sleep well.", "Sleep during the exam."], answer: 2, explain: "'study in good time, and protect your sleep'." },
    ],
  },
];

const writing: WritingT[] = [
  { id: "w1", title: "Thư gửi bạn: mời tham dự buổi tiệc", kind: "Email", minWords: 120, minutes: 20,
    prompt: "You recently moved to a new apartment. Write an email to an English-speaking friend. In your email: tell your friend about the apartment, invite them to a housewarming party, and explain how to get there.",
    tips: ["Mở đầu 'Dear …,' và kết 'Best wishes,'", "Mỗi ý yêu cầu một đoạn ngắn", "Dùng giọng thân mật (informal)"] },
  { id: "w2", title: "Bài luận: học online hay học trực tiếp", kind: "Essay", minWords: 250, minutes: 40,
    prompt: "Some people think that online learning is as effective as studying in a classroom. To what extent do you agree or disagree? Give reasons and relevant examples to support your opinion.",
    tips: ["Bố cục 4 đoạn: Mở bài – 2 thân bài – Kết bài", "Nêu rõ quan điểm ở mở bài", "Mỗi thân bài: ý chính + giải thích + ví dụ", "Dùng từ nối: however, moreover, as a result"] },
];

const speaking: SpeakingT[] = [
  { id: "s1", part: 1, title: "Social interaction", prompt: "Let's talk about your free time. What do you usually do on weekends? Who do you spend your weekends with? Is there any hobby you would like to try?", prepSeconds: 5, speakSeconds: 60 },
  { id: "s2", part: 2, title: "Solution discussion", prompt: "Your town has a problem with heavy traffic. Which solution do you think is best?", prepSeconds: 60, speakSeconds: 120,
    points: ["Build more public transport", "Charge fees for cars in the city centre", "Encourage people to cycle"] },
  { id: "s3", part: 3, title: "Topic development", prompt: "Topic: The advantages of learning a foreign language. Talk about the benefits, give examples and add your own opinion.", prepSeconds: 60, speakSeconds: 120,
    points: ["Better career opportunities", "Understanding other cultures", "Improving memory"] },
];

const vocab: Word[] = [
  { id: "v1", en: "reliable", ipa: "/rɪˈlaɪəbl/", vi: "đáng tin cậy", level: "B1", example: "She is a reliable colleague." },
  { id: "v2", en: "improve", ipa: "/ɪmˈpruːv/", vi: "cải thiện", level: "B1", example: "I want to improve my English." },
  { id: "v3", en: "opportunity", ipa: "/ˌɒpəˈtjuːnəti/", vi: "cơ hội", level: "B1", example: "This job is a great opportunity." },
  { id: "v4", en: "environment", ipa: "/ɪnˈvaɪrənmənt/", vi: "môi trường", level: "B1", example: "We must protect the environment." },
  { id: "v5", en: "experience", ipa: "/ɪkˈspɪəriəns/", vi: "kinh nghiệm", level: "B1", example: "He has ten years of experience." },
  { id: "v6", en: "convenient", ipa: "/kənˈviːniənt/", vi: "thuận tiện", level: "B1", example: "The bus is cheap and convenient." },
  { id: "v7", en: "achieve", ipa: "/əˈtʃiːv/", vi: "đạt được", level: "B1", example: "She worked hard to achieve her goal." },
  { id: "v8", en: "essential", ipa: "/ɪˈsenʃl/", vi: "thiết yếu", level: "B2", example: "Water is essential for life." },
  { id: "v9", en: "significant", ipa: "/sɪɡˈnɪfɪkənt/", vi: "đáng kể", level: "B2", example: "There was a significant increase in sales." },
  { id: "v10", en: "consequence", ipa: "/ˈkɒnsɪkwəns/", vi: "hậu quả", level: "B2", example: "Pollution has serious consequences." },
  { id: "v11", en: "tackle", ipa: "/ˈtækl/", vi: "giải quyết (vấn đề)", level: "B2", example: "The government must tackle unemployment." },
  { id: "v12", en: "sustainable", ipa: "/səˈsteɪnəbl/", vi: "bền vững", level: "B2", example: "We need sustainable energy sources." },
  { id: "v13", en: "contribute", ipa: "/kənˈtrɪbjuːt/", vi: "đóng góp", level: "B2", example: "Everyone can contribute to the project." },
  { id: "v14", en: "ambiguous", ipa: "/æmˈbɪɡjuəs/", vi: "mơ hồ, nhập nhằng", level: "C1", example: "The instructions were ambiguous." },
  { id: "v15", en: "mitigate", ipa: "/ˈmɪtɪɡeɪt/", vi: "giảm nhẹ", level: "C1", example: "Trees help mitigate the effects of heat." },
  { id: "v16", en: "scrutinise", ipa: "/ˈskruːtənaɪz/", vi: "xem xét kỹ lưỡng", level: "C1", example: "Auditors scrutinise every report." },
  { id: "v17", en: "inevitable", ipa: "/ɪnˈevɪtəbl/", vi: "không thể tránh khỏi", level: "C1", example: "Change is inevitable." },
  { id: "v18", en: "undermine", ipa: "/ˌʌndəˈmaɪn/", vi: "làm suy yếu", level: "C1", example: "Constant criticism can undermine confidence." },
];

export const tiengAnh: Subject = {
  slug: "tieng-anh",
  name: "Tiếng Anh",
  tagline: "Từ vựng, nghe, đọc, viết và nói tiếng Anh từ trình độ B1 đến C1.",
  color: "#1945a6",
  grading: {
    scale: 10, step: 0.5, belowLabel: "Cần cố gắng",
    levels: [{ min: 5, label: "Trung bình" }, { min: 6.5, label: "Khá" }, { min: 8.5, label: "Giỏi" }],
  },
  exam: { minutes: 40, modules: ["listening", "reading"] },
  modules: [
    { kind: "flashcards", slug: "tu-vung", title: "Từ vựng", desc: "Flashcard lặp lại ngắt quãng B1–C1.", color: "#0a3e4b", speakLang: "en-US",
      cards: vocab.map((w) => ({ id: w.id, front: w.en, hint: w.ipa, back: w.vi, example: w.example, tag: w.level })) },
    { kind: "quiz", slug: "listening", title: "Nghe", desc: "Nghe đoạn hội thoại/bài nói rồi trả lời câu hỏi.", color: "#1945a6",
      sets: listening.map((t) => ({ id: t.id, title: t.title, tag: t.level, speech: { lang: "en-US", text: t.transcript }, questions: t.questions })) },
    { kind: "quiz", slug: "reading", title: "Đọc", desc: "Đọc hiểu đoạn văn và làm bài trắc nghiệm.", color: "#6b39ff",
      sets: reading.map((t) => ({ id: t.id, title: t.title, tag: t.level, passage: t.passage, questions: t.questions })) },
    { kind: "writing", slug: "writing", title: "Viết", desc: "Viết thư/bài luận có đếm từ và đồng hồ.", color: "#b75000",
      tasks: writing.map((t) => ({ id: t.id, title: t.title, tag: t.kind, minWords: t.minWords, minutes: t.minutes, prompt: t.prompt, tips: t.tips })) },
    { kind: "speaking", slug: "speaking", title: "Nói", desc: "Chuẩn bị, ghi âm và nghe lại bài nói của bạn.", color: "#bf000f",
      tasks: speaking.map((t) => ({ id: t.id, title: `Part ${t.part}: ${t.title}`, prompt: t.prompt, prepSeconds: t.prepSeconds, speakSeconds: t.speakSeconds, points: t.points })) },
  ],
};
