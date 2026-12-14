import type { WritingTask, SpeakingTask } from "../types";

const T1_END = "You should write at least 120 words. You do not need to include your own name or address. Your response will be evaluated in terms of Task Fulfilment, Organisation, Vocabulary and Grammar.";
const T2_END = "Give reasons for your answer and include any relevant examples from your own knowledge or experience. You should write at least 250 words.";

export const writingTasks: WritingTask[] = [
  {
    id: "pw1",
    title: "Writing Task 1: Complaint about a faulty laptop",
    tag: "Task 1 · Email",
    minWords: 120,
    minutes: 20,
    prompt: `You recently bought a laptop from an online store. When it arrived, you found that it did not work properly. You have already phoned the customer service department, but the problem has not been solved.\n\nWrite an email to the manager of the store. In your email, you should:\n- explain what is wrong with the laptop\n- say what you have already done to solve the problem\n- tell the manager what you would like the store to do\n\n${T1_END}`,
    tips: [
      "Đây là email trang trọng: mở bằng 'Dear Sir or Madam,' hoặc 'Dear Mr/Ms ...,' và kết bằng 'Yours faithfully,' (hoặc 'Yours sincerely,' nếu biết tên).",
      "Bố cục 3 đoạn: (1) nêu lý do viết thư, (2) mô tả lỗi và những gì đã làm, (3) yêu cầu cụ thể (đổi máy, hoàn tiền) và hạn chót.",
      "Mẫu câu: 'I am writing to complain about...', 'I would be grateful if you could...', 'I look forward to hearing from you as soon as possible.'",
      "Lỗi hay gặp: dùng từ viết tắt (don't, can't) và giọng quá giận dữ; hãy giữ giọng lịch sự nhưng kiên quyết.",
      "Đủ 3 ý trong đề; mỗi ý nên có ít nhất 2 câu để đạt tối thiểu 120 từ."
    ]
  },
  {
    id: "pw2",
    title: "Writing Task 1: Inviting a friend to a housewarming party",
    tag: "Task 1 · Email",
    minWords: 120,
    minutes: 20,
    prompt: `Your family has just moved into a new apartment. You are going to hold a small housewarming party and you would like to invite an old friend who lives in another city.\n\nWrite an email to your friend. In your email, you should:\n- tell your friend about your new home\n- give details of the party (date, time and place)\n- explain how your friend can get there and where he or she can stay\n\n${T1_END}`,
    tips: [
      "Đây là email thân mật: mở bằng 'Dear Linh,' hoặc 'Hi Linh,'; kết bằng 'Best wishes,' hoặc 'Take care,'; được dùng dạng rút gọn và giọng vui vẻ.",
      "Bố cục: lời hỏi thăm ngắn, giới thiệu nhà mới, thông tin buổi tiệc, hướng dẫn đi lại và chỗ ở, lời mong gặp bạn.",
      "Mẫu câu: 'I'm throwing a housewarming party on...', 'It would be great if you could come.', 'You are more than welcome to stay with us.'",
      "Ghi đủ ngày, giờ, địa điểm; dùng giới từ đúng: on Saturday, at 6 p.m., in the city centre.",
      "Lỗi hay gặp: bỏ sót phần hướng dẫn đi lại hoặc chỗ ở nên thiếu một ý của đề."
    ]
  },
  {
    id: "pw3",
    title: "Writing Task 1: Requesting information about an English course",
    tag: "Task 1 · Email",
    minWords: 120,
    minutes: 20,
    prompt: `You are interested in taking an evening English course at a language centre in your city. You saw an advertisement for the course in a newspaper, but it did not give enough information.\n\nWrite an email to the course director. In your email, you should:\n- introduce yourself and say why you are interested in the course\n- ask about the schedule, the fees and the level of the course\n- request information about how to register\n\n${T1_END}`,
    tips: [
      "Email trang trọng gửi người chưa quen: 'Dear Sir or Madam,' và kết bằng 'Yours faithfully,'.",
      "Mỗi đoạn một mục đích: giới thiệu bản thân, đặt câu hỏi (dùng gạch đầu dòng hoặc từ nối First of all / Also / Finally), cách đăng ký.",
      "Dùng câu hỏi gián tiếp lịch sự: 'Could you tell me how much the course costs?', 'I would like to know whether...'",
      "Lỗi hay gặp: dùng câu hỏi trực tiếp thiếu lịch sự ('How much is it?') hoặc đảo trật tự từ sai trong câu hỏi gián tiếp.",
      "Kết thư bằng lời cảm ơn và đề nghị phản hồi sớm: 'Thank you in advance for your help.'"
    ]
  },
  {
    id: "pw4",
    title: "Writing Task 1: Thanking a host family",
    tag: "Task 1 · Email",
    minWords: 120,
    minutes: 20,
    prompt: `You have just returned home after spending two weeks with a host family in another country, where you attended a summer school. The family was very kind and helpful to you.\n\nWrite an email to the host family. In your email, you should:\n- thank them for their hospitality\n- describe the things you enjoyed most during your stay\n- invite them to visit you and your family\n\n${T1_END}`,
    tips: [
      "Email thân mật nhưng chân thành: 'Dear Mr and Mrs Brown,' hoặc 'Dear Anna,'; kết 'With love,' / 'Warm regards,'.",
      "Bố cục: cảm ơn ngay đoạn đầu, kể 2–3 kỷ niệm cụ thể ở đoạn giữa, lời mời và hẹn gặp lại ở đoạn cuối.",
      "Mẫu câu: 'I can't thank you enough for...', 'What I enjoyed most was...', 'I would love to return the favour.'",
      "Dùng thì quá khứ đơn cho kỷ niệm (we visited, I learned) và thì hiện tại/tương lai cho lời mời (you are welcome to stay, I will show you around).",
      "Lỗi hay gặp: chỉ nói chung chung 'everything was nice'; hãy nêu chi tiết (món ăn, chuyến đi, buổi tối cùng gia đình)."
    ]
  },
  {
    id: "pw5",
    title: "Writing Task 1: Suggesting improvements to a school library",
    tag: "Task 1 · Email",
    minWords: 120,
    minutes: 20,
    prompt: `You are a student at a university. You often use the library, but you think that some things need to be improved.\n\nWrite an email to the head librarian. In your email, you should:\n- explain why you use the library and what you like about it\n- describe two or three problems you have noticed\n- make suggestions for improving the library\n\n${T1_END}`,
    tips: [
      "Email bán trang trọng gửi người có chức vụ: 'Dear Ms Nguyen,' và kết 'Yours sincerely,'; tránh từ lóng.",
      "Mở đầu khen điểm tốt trước rồi mới nêu vấn đề: 'Although I am generally satisfied with..., I have noticed that...'",
      "Mỗi vấn đề đi kèm một đề xuất: 'It would be helpful if the library opened until 10 p.m.', 'I would suggest adding more power sockets.'",
      "Dùng từ nối: Firstly, In addition, Moreover, Therefore để bài mạch lạc.",
      "Lỗi hay gặp: chỉ phàn nàn mà quên đề xuất, hoặc đề xuất không liên quan đến vấn đề đã nêu."
    ]
  },
  {
    id: "pw6",
    title: "Writing Task 2: Should students wear school uniforms? (opinion)",
    tag: "Task 2 · Essay",
    minWords: 250,
    minutes: 40,
    prompt: `Some people believe that all secondary school students should wear a uniform, while others think that students should be free to choose their own clothes.\n\nTo what extent do you agree or disagree that school uniforms should be compulsory?\n\n${T2_END}`,
    tips: [
      "Dạng opinion: nêu quan điểm rõ ngay phần mở bài và nhắc lại ở kết bài. Cấu trúc 4 đoạn: mở bài, 2 đoạn thân bài (mỗi đoạn một lý do), kết bài.",
      "Mỗi đoạn thân bài theo mô hình: câu chủ đề, giải thích, ví dụ, câu chốt.",
      "Mẫu câu: 'I strongly agree that...', 'In my opinion,...', 'This is mainly because...', 'For instance,...'",
      "Từ nối: Firstly / Secondly, Moreover, However, In conclusion, To sum up.",
      "Lỗi hay gặp: lạc đề sang chuyện thời trang nói chung, hoặc đổi quan điểm giữa bài; hãy thống nhất một lập trường."
    ]
  },
  {
    id: "pw7",
    title: "Writing Task 2: Working from home or in an office? (discuss both views)",
    tag: "Task 2 · Essay",
    minWords: 250,
    minutes: 40,
    prompt: `Some people think that working from home is better for both employees and employers. Others believe that employees work more effectively in an office.\n\nDiscuss both these views and give your own opinion.\n\n${T2_END}`,
    tips: [
      "Dạng discuss both views: đoạn 2 trình bày quan điểm thứ nhất, đoạn 3 quan điểm thứ hai, và nêu ý kiến riêng ở mở bài hoặc kết bài (hoặc cả hai).",
      "Mẫu câu: 'Some people argue that..., while others maintain that...', 'On the one hand..., on the other hand...', 'In my view, the best solution is...'",
      "Cân bằng độ dài hai phía; mỗi phía nên có ít nhất một ví dụ cụ thể (tiết kiệm thời gian đi lại, trao đổi trực tiếp với đồng nghiệp).",
      "Dùng từ vựng chủ đề: flexibility, productivity, distractions, teamwork, work-life balance.",
      "Lỗi hay gặp: chỉ bàn một phía hoặc quên nêu ý kiến cá nhân."
    ]
  },
  {
    id: "pw8",
    title: "Writing Task 2: Traffic congestion in big cities (problem-solution)",
    tag: "Task 2 · Essay",
    minWords: 250,
    minutes: 40,
    prompt: `In many large cities, traffic congestion is becoming a serious problem for residents and for the economy.\n\nWhat are the main causes of this problem, and what measures could be taken to reduce it?\n\n${T2_END}`,
    tips: [
      "Dạng problem-solution: đoạn 2 nêu nguyên nhân (quá nhiều xe cá nhân, giao thông công cộng yếu, quy hoạch kém), đoạn 3 nêu giải pháp tương ứng.",
      "Mỗi giải pháp nên gắn với một nguyên nhân: 'To tackle this, the government could invest in...', 'One effective measure would be to...'",
      "Mẫu câu: 'The main reason for this is...', 'This leads to...', 'As a result,...', 'If this were done,..., which would...'",
      "Đừng liệt kê quá nhiều ý; chọn 2 nguyên nhân và 2 giải pháp rồi phát triển kỹ.",
      "Lỗi hay gặp: viết giải pháp chung chung như 'people should be more careful'; hãy đưa biện pháp khả thi (làn riêng cho xe buýt, phí vào trung tâm, làm việc linh hoạt)."
    ]
  },
  {
    id: "pw9",
    title: "Writing Task 2: Studying abroad (advantages and disadvantages)",
    tag: "Task 2 · Essay",
    minWords: 250,
    minutes: 40,
    prompt: `More and more students choose to continue their university studies in a foreign country.\n\nWhat are the advantages and disadvantages of studying abroad?\n\n${T2_END}`,
    tips: [
      "Dạng advantages-disadvantages: đoạn 2 nói lợi ích (tiếp cận chương trình tốt, cải thiện ngoại ngữ, tự lập), đoạn 3 nói bất lợi (chi phí, nhớ nhà, sốc văn hoá).",
      "Kết bài nên nêu cái nào nặng ký hơn: 'Overall, I believe the benefits outweigh the drawbacks.'",
      "Mẫu câu: 'One major advantage is that...', 'A further benefit is...', 'However, there are also some drawbacks.', 'The main disadvantage is...'",
      "Dùng cụm cố định: broaden one's horizons, living expenses, cultural differences, adapt to a new environment.",
      "Lỗi hay gặp: mở bài chép lại đề nguyên văn; hãy diễn đạt lại bằng từ đồng nghĩa."
    ]
  },
  {
    id: "pw10",
    title: "Writing Task 2: Social media and young people (two-part question)",
    tag: "Task 2 · Essay",
    minWords: 250,
    minutes: 40,
    prompt: `Young people today spend several hours a day on social media platforms.\n\nWhy do you think they spend so much time online? Is this a positive or a negative development?\n\n${T2_END}`,
    tips: [
      "Dạng two-part question: trả lời riêng từng câu hỏi, mỗi câu một đoạn thân bài; mở bài diễn đạt lại đề và nêu hướng trả lời.",
      "Đoạn 2 (lý do): kết nối bạn bè, giải trí, áp lực theo kịp xu hướng. Đoạn 3 (đánh giá): nêu rõ tích cực hay tiêu cực, hoặc 'both, depending on how it is used'.",
      "Mẫu câu: 'There are several reasons why...', 'One possible explanation is that...', 'On balance, I would argue that this trend is...'",
      "Từ nối chỉ nguyên nhân - kết quả: because of, due to, consequently, as a result.",
      "Lỗi hay gặp: chỉ trả lời một trong hai câu hỏi; kiểm tra lại đề trước khi viết kết bài."
    ]
  }
];

export const speakingTasks: SpeakingTask[] = [
  {
    id: "ps1",
    title: "Part 1: Social interaction – Hobbies and free time",
    tag: "Part 1",
    prompt: "Let's talk about your hobbies and free time.\n\n- What do you usually do in your free time?\n- How long have you had this hobby?\n- Do you prefer spending free time alone or with other people? Why?\n- Is there a new hobby you would like to try in the future?",
    prepSeconds: 5,
    speakSeconds: 90
  },
  {
    id: "ps2",
    title: "Part 1: Social interaction – Food and eating habits",
    tag: "Part 1",
    prompt: "Let's talk about food.\n\n- What is your favourite dish, and why do you like it?\n- Do you prefer eating at home or in restaurants?\n- Who usually cooks in your family?\n- Do you think young people today eat healthily?",
    prepSeconds: 5,
    speakSeconds: 90
  },
  {
    id: "ps3",
    title: "Part 1: Social interaction – Hometown and housing",
    tag: "Part 1",
    prompt: "Let's talk about the place where you live.\n\n- Where is your hometown, and what is it famous for?\n- What do you like most about living there?\n- Would you like to live in a different place in the future?\n- How has your neighbourhood changed in recent years?",
    prepSeconds: 5,
    speakSeconds: 90
  },
  {
    id: "ps4",
    title: "Part 1: Social interaction – Technology in daily life",
    tag: "Part 1",
    prompt: "Let's talk about technology.\n\n- What electronic devices do you use every day?\n- What do you usually use your phone for?\n- Do you think people depend too much on technology?\n- How did people live before smartphones became popular?",
    prepSeconds: 5,
    speakSeconds: 90
  },
  {
    id: "ps5",
    title: "Part 2: Solution discussion – Choosing a way to improve English",
    tag: "Part 2",
    prompt: "Situation: Your friend wants to improve his English speaking skills before an important interview, but he is very shy and has little free time.\n\nThree solutions are suggested. Which one do you think is the best? Explain your choice and say why you did not choose the other two.",
    prepSeconds: 60,
    speakSeconds: 120,
    points: ["Join an English-speaking club", "Practise with an online tutor", "Watch English films and repeat the dialogues"]
  },
  {
    id: "ps6",
    title: "Part 2: Solution discussion – Planning a class trip",
    tag: "Part 2",
    prompt: "Situation: Your class is planning a one-day trip to celebrate the end of the school year. The students have a small budget and different interests.\n\nThree options are suggested. Which one do you think is the best? Explain your choice and say why you did not choose the other two.",
    prepSeconds: 60,
    speakSeconds: 120,
    points: ["A picnic at a nearby lake", "A visit to a science museum", "A volunteer day at a local charity"]
  },
  {
    id: "ps7",
    title: "Part 2: Solution discussion – Reducing stress before exams",
    tag: "Part 2",
    prompt: "Situation: Your younger brother feels very stressed because his final exams are coming soon. He cannot sleep well and finds it hard to concentrate.\n\nThree solutions are suggested. Which one do you think is the best? Explain your choice and say why you did not choose the other two.",
    prepSeconds: 60,
    speakSeconds: 120,
    points: ["Make a study timetable with regular breaks", "Do sport or go for a walk every day", "Talk to a teacher or a counsellor"]
  },
  {
    id: "ps8",
    title: "Part 2: Solution discussion – Saving energy at home",
    tag: "Part 2",
    prompt: "Situation: Your family's electricity bill has increased a lot recently, and everyone agrees that you should use less energy at home.\n\nThree solutions are suggested. Which one do you think is the best? Explain your choice and say why you did not choose the other two.",
    prepSeconds: 60,
    speakSeconds: 120,
    points: ["Replace old light bulbs and appliances with energy-saving ones", "Turn off devices when they are not in use", "Use the air conditioner less and open the windows"]
  },
  {
    id: "ps9",
    title: "Part 3: Topic development – The benefits of reading books",
    tag: "Part 3",
    prompt: "Topic: Reading books is still important in the digital age.\n\nTalk about this topic. You can use the ideas below and add your own. Try to develop your ideas with reasons and examples.",
    prepSeconds: 60,
    speakSeconds: 150,
    points: ["How reading helps people learn and think", "How reading differs from watching videos or browsing the internet", "How to encourage young people to read more"]
  },
  {
    id: "ps10",
    title: "Part 3: Topic development – Protecting the environment",
    tag: "Part 3",
    prompt: "Topic: Everyone should take responsibility for protecting the environment.\n\nTalk about this topic. You can use the ideas below and add your own. Try to develop your ideas with reasons and examples.",
    prepSeconds: 60,
    speakSeconds: 150,
    points: ["Simple things individuals can do every day", "What governments and companies should do", "How schools can raise environmental awareness"]
  },
  {
    id: "ps11",
    title: "Part 3: Topic development – Learning from travelling",
    tag: "Part 3",
    prompt: "Topic: Travelling is one of the best ways to learn about the world.\n\nTalk about this topic. You can use the ideas below and add your own. Try to develop your ideas with reasons and examples.",
    prepSeconds: 60,
    speakSeconds: 150,
    points: ["What people can learn about other cultures", "How travelling can change a person's character", "Whether virtual tours could replace real trips"]
  },
  {
    id: "ps12",
    title: "Part 3: Topic development – Choosing a career",
    tag: "Part 3",
    prompt: "Topic: Choosing the right career is one of the most important decisions in a person's life.\n\nTalk about this topic. You can use the ideas below and add your own. Try to develop your ideas with reasons and examples.",
    prepSeconds: 60,
    speakSeconds: 150,
    points: ["Factors to consider, such as interest, salary and job security", "The influence of family and friends", "How young people can prepare for the job market"]
  }
];
