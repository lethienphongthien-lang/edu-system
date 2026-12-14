import type { QuizSet } from "../types";

export const practiceListening: QuizSet[] = [
  {
    id: "pl1",
    title: "Booking a hotel room",
    tag: "B1",
    speech: {
      lang: "en-US",
      text: `Anna: Good morning, Seaview Hotel, Anna speaking. How can I help you?

Mark: Hello, my name is Mark Peterson. I would like to book a room for next weekend, please.

Anna: Certainly, Mr. Peterson. Which dates would you like to stay?

Mark: I plan to arrive on Friday the twelfth and leave on Sunday the fourteenth.

Anna: Let me check. Yes, we have rooms available on those dates. Would you like a single room or a double room?

Mark: A double room, please. I am travelling with my wife. Do you have one with a view of the sea?

Anna: We do, but those rooms are on the third floor and they cost ninety pounds a night. The rooms facing the car park are cheaper. They cost seventy pounds a night.

Mark: Hmm, the sea view sounds lovely. We will take it. Is breakfast included in the price?

Anna: I am afraid it is not. Breakfast costs twelve pounds per person, and it is served from seven to ten o'clock in the restaurant on the ground floor.

Mark: That is fine. We will probably have breakfast on Saturday only, because we are leaving early on Sunday to have lunch with my parents.

Anna: No problem. Now, may I have a phone number and an email address to confirm the booking?

Mark: Of course. My mobile number is oh seven seven, nine one two, three four five. And my email is mark dot peterson at mailbox dot com.

Anna: Thank you. We also ask guests to pay a twenty pound deposit by card. You can pay it now over the phone, or when you check in.

Mark: I will pay when we check in, if that is all right. What time can we arrive?

Anna: Check-in starts at two in the afternoon. If you arrive earlier, we can keep your luggage at reception. Check-out is at eleven.

Mark: Perfect. One more thing, is there parking? We are coming by car.

Anna: Yes, there is free parking behind the hotel, but the space is quite small, so I recommend arriving before six in the evening.

Mark: Great, thank you very much for your help.

Anna: You are welcome, Mr. Peterson. We look forward to seeing you on the twelfth.`,
    },
    questions: [
      { id: "pl-1-1", q: "How many nights will Mark and his wife stay at the hotel?", options: ["One night", "Two nights", "Three nights", "Four nights"], answer: 1, explain: "Họ đến thứ Sáu ngày 12 và rời đi Chủ nhật ngày 14, tức là hai đêm." },
      { id: "pl-1-2", q: "How much will they pay per night for the room they choose?", options: ["Seventy pounds", "Eighty pounds", "Ninety pounds", "Twelve pounds"], answer: 2, explain: "Phòng nhìn ra biển giá 90 bảng một đêm; 70 bảng là phòng nhìn ra bãi đỗ xe." },
      { id: "pl-1-3", q: "When will Mark pay the deposit?", options: ["When they check in", "Right now over the phone", "When they check out", "By bank transfer tomorrow"], answer: 0, explain: "Mark nói sẽ trả tiền đặt cọc khi nhận phòng (when we check in)." },
      { id: "pl-1-4", q: "Why does Anna recommend arriving before six in the evening?", options: ["The reception closes at six", "The restaurant stops serving at six", "Check-in ends at six", "The parking space is small"], answer: 3, explain: "Anna nói bãi đỗ xe khá nhỏ nên nên đến trước 6 giờ tối." },
      { id: "pl-1-5", q: "Why will Mark and his wife leave early on Sunday?", options: ["To catch a train", "To have lunch with his parents", "To go back to work", "Because check-out is at eleven"], answer: 1, explain: "Mark nói họ rời sớm để ăn trưa với bố mẹ anh ấy." },
    ],
  },
  {
    id: "pl2",
    title: "Asking for directions",
    tag: "B1",
    speech: {
      lang: "en-US",
      text: `Tom: Excuse me, I am sorry to bother you. Could you help me? I am trying to find the City Museum.

Helen: Of course. You are not far away. Are you walking or taking a bus?

Tom: I would prefer to walk if it is not too far. I have just arrived at the train station and I would like to see some of the town.

Helen: That is a good idea. The walk takes about fifteen minutes. Leave the station through the main entrance and turn left onto Station Road. Walk straight along that road, and you will pass a bakery and a big bank on your right.

Tom: A bakery and a bank on the right. Okay.

Helen: After about five minutes you will reach a roundabout. Take the second exit, which is Queen Street. Do not take the first exit, because that goes to the shopping centre.

Tom: The second exit, Queen Street. Got it.

Helen: Keep going along Queen Street until you see a large public library. The museum is exactly opposite the library, and there is a small park next to it. You cannot miss it, because there are two stone lions at the door.

Tom: That sounds easy. If I get tired, is there a bus I can take instead?

Helen: Yes, bus number fourteen leaves from the stop in front of the station. It runs every ten minutes and a ticket costs two pounds. It stops right outside the museum.

Tom: Wonderful. Is the museum open today? It is Monday, I think.

Helen: Oh dear, that is a problem. The museum is closed on Mondays. It opens on Tuesday at ten in the morning and stays open until five in the evening. Today you could visit the park or have a coffee in the old town instead.

Tom: What a pity. And does it cost much to go in?

Helen: Entrance to the museum is free. You only have to pay for the special exhibition on the first floor, which costs six pounds. I think it is worth it, especially if you like photography.

Tom: Thank you so much. I will come back tomorrow, then. Where would you recommend for lunch today?

Helen: Try the small cafe behind the library. It is cheap and the soup is excellent.

Tom: Great, thanks again for all your help.`,
    },
    questions: [
      { id: "pl-2-1", q: "What is Tom looking for?", options: ["The public library", "The post office", "An art gallery", "The City Museum"], answer: 3, explain: "Tom mở đầu bằng việc nói anh đang tìm City Museum." },
      { id: "pl-2-2", q: "What should Tom do at the roundabout?", options: ["Take the second exit", "Take the first exit", "Turn left immediately", "Take the third exit"], answer: 0, explain: "Helen bảo rẽ lối ra thứ hai là Queen Street, không phải lối thứ nhất." },
      { id: "pl-2-3", q: "About how long does the walk to the museum take?", options: ["Five minutes", "Ten minutes", "Fifteen minutes", "Thirty minutes"], answer: 2, explain: "Helen nói đi bộ mất khoảng mười lăm phút." },
      { id: "pl-2-4", q: "On which day is the museum closed?", options: ["Sunday", "Monday", "Tuesday", "Saturday"], answer: 1, explain: "Helen nói bảo tàng đóng cửa vào thứ Hai." },
      { id: "pl-2-5", q: "What do visitors have to pay for?", options: ["The special exhibition", "Entrance to the museum", "The cafe next to the museum", "A guide book at the door"], answer: 0, explain: "Vào cửa miễn phí; chỉ triển lãm đặc biệt trên tầng một phải trả sáu bảng." },
    ],
  },
  {
    id: "pl3",
    title: "Evening English course announcement",
    tag: "B1",
    speech: {
      lang: "en-US",
      text: `Good afternoon, everyone, and welcome to the Greenfield Language Centre. My name is Julia Martin, and I am the course coordinator. I would like to give you some important information about our evening English courses, which begin on the eighth of January.

First, the timetable. The intermediate class meets on Monday and Wednesday, from six thirty to eight o'clock in the evening. The beginner class meets on Tuesday and Thursday, and it starts a little later, at seven o'clock. Each lesson lasts ninety minutes, and there is a short break in the middle.

Second, the location. Until last year, all our classes took place in Building B. However, that building is being repaired, so this term every class will be held in Building D, on the second floor. You can reach it from the main gate in about three minutes. Please note that the lift in Building D is small, so please use the stairs if you can.

Now, registration. You can register online on our website, or you can come to Room one hundred and five and fill in a form. The deadline for registration is the twentieth of December. After that date, we cannot accept new students, because the classes will be full. The course fee is one hundred and fifty dollars. Students from local universities can get a twenty percent discount if they show their student card when they pay.

Please remember that the fee does not include the textbook. You need to buy it separately from the bookshop opposite the main gate. It costs twenty five dollars. You will use the same book for the whole term, so please do not forget to bring it to every lesson.

A few more things. There will be no classes during the week of the national holiday in February, but we will continue normally the week after. In the eighth week of the term, you will take a short written test, which helps your teacher see your progress. Do not worry, the test does not affect your certificate.

Finally, if you have any questions, you can call the office between nine and five on weekdays, or send us an email. We are always happy to help. Thank you for listening, and we hope you enjoy the course.`,
    },
    questions: [
      { id: "pl-3-1", q: "On which days does the intermediate class meet?", options: ["Monday and Tuesday", "Tuesday and Thursday", "Monday and Wednesday", "Wednesday and Friday"], answer: 2, explain: "Lớp trung cấp học thứ Hai và thứ Tư; lớp sơ cấp học thứ Ba và thứ Năm." },
      { id: "pl-3-2", q: "Where will the classes be held this term?", options: ["In Building A", "In Building B", "In Building C", "In Building D"], answer: 3, explain: "Tòa B đang sửa chữa nên mọi lớp học ở tòa D." },
      { id: "pl-3-3", q: "What is the deadline for registration?", options: ["The eighteenth of December", "The twentieth of December", "The second of January", "The eighth of January"], answer: 1, explain: "Hạn đăng ký là ngày 20 tháng 12; ngày 8 tháng 1 là ngày khai giảng." },
      { id: "pl-3-4", q: "What can university students get?", options: ["A twenty percent discount", "A free textbook", "A free written test", "Free parking at the centre"], answer: 0, explain: "Sinh viên được giảm 20% nếu xuất trình thẻ sinh viên." },
      { id: "pl-3-5", q: "When will there be no classes?", options: ["During the week of the test", "In the first week of the term", "In the week of the national holiday", "In the last week of the term"], answer: 2, explain: "Không có lớp trong tuần nghỉ lễ quốc gia vào tháng Hai." },
    ],
  },
  {
    id: "pl4",
    title: "A job interview",
    tag: "B2",
    speech: {
      lang: "en-US",
      text: `Ms. Clarke: Good morning, David. Please take a seat. Thank you for coming in today.

David: Good morning, Ms. Clarke. Thank you for inviting me.

Ms. Clarke: Let us start with your background. I see you worked at a travel agency for two years. Why did you decide to leave?

David: It was a good company and I learned a lot there, but my role was quite limited. I mostly handled bookings and answered emails. I wanted more creative responsibility, and your marketing assistant position offers exactly that.

Ms. Clarke: I see. Can you tell me about something you are proud of from that job?

David: Yes. In my second year I suggested a social media campaign that used photos sent in by our customers. I planned it with one colleague, and within six months the number of followers on our page had doubled. It was a small project, but it showed me how much I enjoy this kind of work.

Ms. Clarke: That sounds impressive. Now, what would you say is your greatest strength?

David: I am very organised. I keep detailed lists, and I rarely miss a deadline. My colleagues often asked me to help them plan their own tasks.

Ms. Clarke: And what about a weakness?

David: Honestly, I find it difficult to refuse extra work. When people ask me for help, I usually say yes, and sometimes I end up with too many tasks. I am learning to set priorities and to explain politely when I am already busy.

Ms. Clarke: That is a very honest answer. Our team is small, so everyone helps each other, but we also expect people to manage their time well. Let me ask about your availability. If we offered you the job, when could you start?

David: I have to give four weeks' notice to my current employer, so I could begin at the start of next month.

Ms. Clarke: That should be fine. Do you have any questions for me?

David: Yes, I would like to know if the company offers any training for new employees.

Ms. Clarke: We do. Every new member of staff works with a mentor for the first three months, and we also pay for one course a year. We will contact all the candidates by next Friday, and the successful person will be invited for a short second meeting with the director.

David: Thank you. I look forward to hearing from you.`,
    },
    questions: [
      { id: "pl-4-1", q: "Why did David leave his previous job?", options: ["He wanted more creative responsibility", "The agency closed down", "He was offered a higher salary", "He moved to another city"], answer: 0, explain: "David nói vai trò cũ khá hạn chế và anh muốn nhiều trách nhiệm sáng tạo hơn." },
      { id: "pl-4-2", q: "What achievement does David describe?", options: ["Designing a new company logo", "A social media campaign that doubled the followers", "Organising a large trade fair", "Writing a monthly newsletter"], answer: 1, explain: "Chiến dịch mạng xã hội dùng ảnh của khách hàng đã làm số người theo dõi tăng gấp đôi." },
      { id: "pl-4-3", q: "What weakness does David admit to?", options: ["He often arrives late", "He dislikes working in a team", "He cannot use the necessary software", "He finds it hard to refuse extra work"], answer: 3, explain: "David nói anh khó từ chối công việc thêm nên đôi khi bị quá tải." },
      { id: "pl-4-4", q: "When could David start working if he got the job?", options: ["Immediately", "In two weeks", "After four weeks", "After three months"], answer: 2, explain: "Anh phải báo trước bốn tuần cho chỗ làm hiện tại nên bắt đầu vào đầu tháng sau." },
      { id: "pl-4-5", q: "When will the candidates hear from the company?", options: ["Later today", "On Monday morning", "In a month", "By next Friday"], answer: 3, explain: "Bà Clarke nói công ty sẽ liên hệ với tất cả ứng viên trước thứ Sáu tuần sau." },
    ],
  },
  {
    id: "pl5",
    title: "Lecture: how glaciers form and move",
    tag: "B2",
    speech: {
      lang: "en-US",
      text: `Good morning, everyone. Today I want to talk about glaciers, which are among the most fascinating features of our planet. Many people think of a glacier simply as a big block of ice, but in fact it is a slowly moving river of ice, and its story begins with snow.

A glacier starts to form in a place where more snow falls in winter than melts in summer. This is the key condition. Year after year, new layers of snow settle on top of the old ones. At first the snow is light and full of air. But as the layers pile up, the weight of the upper snow presses on the lower snow. This pressure squeezes out the air and gradually turns the snow into dense, solid ice. This process can take many years, and in very cold places it can take much longer.

Once the ice becomes thick enough, usually many metres deep, it begins to move under its own weight. It flows slowly downhill, rather like very thick honey. Some glaciers move only a few metres in a year, while others can travel several metres in a single day. The speed depends on the slope, the thickness of the ice and the temperature.

As the ice moves over uneven ground, such as hidden hills and rocks, the surface cannot bend smoothly. It cracks, and these deep cracks are called crevasses. They can be very dangerous for climbers, because they are often covered by a thin layer of fresh snow.

Water also plays an important role. In warmer weather, meltwater runs down through the ice and collects at the bottom of the glacier. There it acts like a lubricant between the ice and the ground, which allows the glacier to slide faster. For this reason, scientists watch glaciers closely during periods of warm weather.

Finally, why do researchers care so much about glaciers? One reason is that they store a large amount of the fresh water on Earth. Another reason is that the layers of ice preserve small bubbles of ancient air. By studying these bubbles, scientists can learn about the atmosphere and the climate of the distant past.

That is all for this morning. Next week we will look at how glaciers shape the valleys around them. Please read the first chapter of your textbook before then.`,
    },
    questions: [
      { id: "pl-5-1", q: "According to the speaker, where does a glacier begin to form?", options: ["Where rain freezes every night", "Where more snow falls than melts each year", "Where a river freezes in winter", "Where wind packs sand and snow together"], answer: 1, explain: "Sông băng hình thành ở nơi mùa đông tuyết rơi nhiều hơn lượng tuyết tan vào mùa hè." },
      { id: "pl-5-2", q: "Why does snow turn into ice?", options: ["The temperature drops suddenly", "Water from rivers soaks into it", "The weight of the layers above squeezes out the air", "The sun melts it and it freezes again"], answer: 2, explain: "Sức nặng của lớp tuyết phía trên ép không khí ra và biến tuyết thành băng đặc." },
      { id: "pl-5-3", q: "What causes crevasses to form?", options: ["Ice moving over uneven ground", "Climbers walking on the surface", "A sudden fall in temperature", "Heavy snow falling in a single day"], answer: 0, explain: "Khi băng di chuyển qua nền gồ ghề, bề mặt không uốn được nên nứt thành khe băng." },
      { id: "pl-5-4", q: "How does meltwater affect a glacier?", options: ["It makes the ice thicker", "It stops the glacier from moving", "It turns the ice into snow", "It helps the glacier slide faster"], answer: 3, explain: "Nước tan đọng ở đáy đóng vai trò chất bôi trơn, giúp sông băng trượt nhanh hơn." },
      { id: "pl-5-5", q: "Why are glaciers useful for studying the past?", options: ["They contain fossils of ancient animals", "They show how rivers have changed", "Their ice layers keep bubbles of ancient air", "They move too slowly to be measured"], answer: 2, explain: "Các lớp băng lưu giữ bọt khí cổ, cho biết về khí quyển và khí hậu quá khứ." },
    ],
  },
  {
    id: "pl6",
    title: "Planning a group project",
    tag: "B2",
    speech: {
      lang: "en-US",
      text: `Lena: Okay, everyone, thanks for coming. We have to decide on a topic for our environmental project today, because the presentation is on the eighteenth. Does anyone have an idea?

Omar: I would like to do something about plastic bottles. There are bottles all over the campus, and I think students would be interested in the subject.

Priya: That is a good start. Lena, I remember you wanted to look at food waste in the canteen.

Lena: Yes, I did. I thought we could weigh the food that is thrown away every day. But now I am not sure. The canteen manager might not allow us to do that, and we only have two weeks. It would be hard to collect reliable information in such a short time.

Omar: Exactly. With plastic bottles, we can simply ask students how many bottles they use each week, and we could count the bins near the main building.

Priya: I agree. So we are choosing plastic bottles, then? Everyone is happy with that?

Lena: Yes, let us go with it. Now, how do we collect the information?

Priya: I think a survey is the best option. If we ask about a hundred students, we will have enough answers to draw conclusions. I can design the questionnaire. I have done one before for a sociology class. I will send you the first version by Wednesday, and you can tell me what to change.

Lena: Perfect. And we should also talk to someone who works here. Omar, would you mind interviewing the canteen manager? You get along well with her, and she might tell us how many bottles the canteen sells.

Omar: Sure, no problem. I will ask her tomorrow.

Priya: Then Lena, you could prepare the slides. You are the best at design.

Lena: Happy to do it. How long is the presentation?

Omar: Ten minutes, and then five minutes for questions. So we should not put too much text on the slides.

Lena: Right, I will keep them simple, with pictures and charts.

Priya: Let us meet again on Thursday at four o'clock in the library, so we can look at the survey results together and practise.

Omar: Sounds good. See you then.`,
    },
    questions: [
      { id: "pl-6-1", q: "Which topic do the students choose for their project?", options: ["Food waste in the canteen", "Paper use in classrooms", "Energy saving in the dormitory", "Plastic bottles"], answer: 3, explain: "Cả nhóm thống nhất chọn chai nhựa, ý tưởng của Omar." },
      { id: "pl-6-2", q: "Why does Lena drop her original idea?", options: ["It would be hard to get reliable information in time", "The canteen is closed during the project", "Nobody else is interested in food", "The idea is too similar to last year's project"], answer: 0, explain: "Lena nói quản lý căng tin có thể không cho phép và hai tuần là quá ngắn để thu thập thông tin đáng tin cậy." },
      { id: "pl-6-3", q: "Who will design the questionnaire?", options: ["Lena", "Priya", "Omar", "The canteen manager"], answer: 1, explain: "Priya nhận thiết kế bảng khảo sát và sẽ gửi bản đầu tiên vào thứ Tư." },
      { id: "pl-6-4", q: "What will Omar do?", options: ["Prepare the slides", "Count the bins near the library", "Interview the canteen manager", "Give the presentation alone"], answer: 2, explain: "Omar nhận phỏng vấn quản lý căng tin vào ngày mai." },
      { id: "pl-6-5", q: "When and where will the group meet next?", options: ["Thursday at four in the library", "Wednesday at four in the canteen", "Thursday at six in the library", "On the eighteenth in the classroom"], answer: 0, explain: "Priya đề nghị gặp lại thứ Năm lúc 4 giờ ở thư viện và mọi người đồng ý." },
    ],
  },
  {
    id: "pl7",
    title: "Radio interview: a car-free city centre",
    tag: "C1",
    speech: {
      lang: "en-US",
      text: `Presenter: Welcome back to Morning Report. This week the council of Eastbridge announced a plan to close its central district to private cars. With me in the studio is Dr. Rachel Okafor, an urban planner who has advised the council. Dr. Okafor, what is the thinking behind the scheme?

Dr. Okafor: Thank you. People often assume it is mainly about cleaner air, and that will certainly be a welcome side effect. But the central aim is to make the centre a more attractive place to spend time. At the moment the streets are dominated by traffic, and that discourages people from walking, sitting outside or simply lingering.

Presenter: Yet many shop owners are worried that fewer cars means fewer customers.

Dr. Okafor: I understand their anxiety, and I do not dismiss it. However, I think it is somewhat exaggerated. Most shoppers in the centre already arrive on foot or by public transport. Evidence from other towns is encouraging, though I would be careful not to promise that the results will be the same here. Every town is different.

Presenter: What about people who cannot walk long distances, such as older residents or people with disabilities?

Dr. Okafor: That has been a priority. There will be a free shuttle service running every ten minutes around the district, and reserved parking bays will remain at the edge of the zone for people who hold a special permit. Deliveries to shops will also still be allowed, but only in the early morning.

Presenter: The scheme will begin as a trial, I understand.

Dr. Okafor: Yes, for six months. That is important, because it means the council will review it openly and can change details, such as shuttle routes or delivery times, if things are not working. Nothing is fixed forever.

Presenter: What do you see as the biggest risk?

Dr. Okafor: Not the loss of customers, as many people assume. The real danger is displacement. If drivers simply switch to the quiet residential streets around the zone, we may end up moving the problem rather than solving it. So monitoring traffic in those neighbouring areas will be essential during the trial.

Presenter: Dr. Okafor, thank you for your time.

Dr. Okafor: My pleasure.`,
    },
    questions: [
      { id: "pl-7-1", q: "What does Dr. Okafor say is the main aim of the scheme?", options: ["To raise money for the council", "To cut the number of road accidents", "To make the centre a more pleasant place to spend time", "To clean the air as quickly as possible"], answer: 2, explain: "Bà nói cải thiện không khí chỉ là hiệu quả phụ; mục đích chính là làm trung tâm hấp dẫn hơn." },
      { id: "pl-7-2", q: "What is her attitude to the shop owners' fears?", options: ["She thinks they are completely unfounded", "She understands them but thinks they are somewhat exaggerated", "She agrees that many shops will close", "She refuses to discuss them"], answer: 1, explain: "Bà nói hiểu nỗi lo, không bác bỏ, nhưng cho rằng hơi phóng đại." },
      { id: "pl-7-3", q: "How will people with limited mobility be helped?", options: ["Taxis will be free in the zone", "Cars will be allowed at all times", "Shops will deliver to their homes", "There will be a shuttle service and reserved parking bays"], answer: 3, explain: "Sẽ có xe đưa đón miễn phí và chỗ đỗ xe dành riêng ở rìa khu vực cho người có giấy phép." },
      { id: "pl-7-4", q: "What does Dr. Okafor say about the six-month trial?", options: ["It allows the council to review and adjust the details", "It proves that the scheme will succeed", "It will be cancelled if shops complain", "It cannot be changed once it starts"], answer: 0, explain: "Bà nói thử nghiệm giúp hội đồng xem xét công khai và điều chỉnh chi tiết như tuyến xe hay giờ giao hàng." },
      { id: "pl-7-5", q: "What does she see as the biggest risk?", options: ["Losing customers in the shops", "Traffic moving onto nearby residential streets", "Shuttle buses being too slow", "Delivery drivers refusing to cooperate"], answer: 1, explain: "Bà nói nguy cơ thực sự là tài xế chuyển sang các phố dân cư yên tĩnh xung quanh, chỉ chuyển vấn đề chứ không giải quyết." },
    ],
  },
  {
    id: "pl8",
    title: "Orientation for new volunteers",
    tag: "C1",
    speech: {
      lang: "en-US",
      text: `Good morning, and welcome to Riverside Wildlife Rescue Centre. My name is Daniel Brooks, and I coordinate our volunteers. Before you start, I would like to explain a few rules which keep both you and the animals safe.

First, whenever you arrive, you must sign the logbook at the front desk and collect your badge. This is not just paperwork. If there is an emergency, we need to know exactly who is on site. Please wear the badge where it is visible at all times.

Second, during your first month you will not be allowed to handle injured animals directly. I know many of you are keen to do this, but handling requires training, and a frightened animal can bite or scratch, or even hurt itself. Instead, you will help with cleaning enclosures, preparing food and washing equipment. These tasks may sound less exciting, but they are essential, and they are the best way to learn how the centre works.

Third, a word about photographs. You may not take pictures of the animals or post anything about the centre online without permission. Some people may see these images and decide to visit, and an unexpected crowd can seriously disturb animals that are recovering. We rely on donations, so we do promote the centre ourselves, but we do it in a controlled way.

Fourth, you will notice that some animals look unwell. Remember that they are here because they are sick or injured, so this is normal. However, if you ever see an animal that appears to be in sudden distress, such as breathing very fast or not moving at all, do not try to help it yourself. Do not give it food or water either. Please tell the nearest member of staff straight away. They will decide what to do, and they would always rather be called unnecessarily than too late.

Finally, we want this experience to be useful for you. After four weeks, I will arrange a short meeting with each of you to talk about how things are going, what you have enjoyed, and which areas you would like to learn more about. If you are doing well, we may offer you more responsibility.

Now, are there any questions before I take you on a tour of the site?`,
    },
    questions: [
      { id: "pl-8-1", q: "What must volunteers do whenever they arrive?", options: ["Sign the logbook and collect a badge", "Wash the equipment from the day before", "Report to the vet for a health check", "Feed the animals in the nursery"], answer: 0, explain: "Daniel nói khi đến phải ký sổ ở quầy lễ tân và nhận thẻ." },
      { id: "pl-8-2", q: "Why are volunteers not allowed to post about the centre online?", options: ["The centre does not want donations", "The animals are too ugly to photograph", "The staff wish to publish the pictures first", "Unexpected visitors could disturb recovering animals"], answer: 3, explain: "Hình ảnh có thể thu hút đám đông bất ngờ làm phiền các con vật đang hồi phục." },
      { id: "pl-8-3", q: "What are new volunteers not allowed to do in their first month?", options: ["Clean the enclosures", "Prepare food for the animals", "Handle injured animals directly", "Use the cleaning equipment"], answer: 2, explain: "Trong tháng đầu, tình nguyện viên không được trực tiếp chạm vào động vật bị thương mà chỉ làm việc dọn dẹp, chuẩn bị thức ăn." },
      { id: "pl-8-4", q: "What should a volunteer do if an animal suddenly seems to be in distress?", options: ["Give it water and food", "Tell the nearest member of staff immediately", "Wait to see if it improves", "Move it to a quiet room"], answer: 1, explain: "Không tự xử lý hay cho ăn uống; phải báo ngay cho nhân viên gần nhất." },
      { id: "pl-8-5", q: "What will happen after four weeks?", options: ["Volunteers will take a written test", "Volunteers will receive a certificate", "Volunteers will be given a paid contract", "Each volunteer will have a short meeting with the coordinator"], answer: 3, explain: "Sau bốn tuần Daniel sẽ sắp xếp một buổi gặp ngắn với từng người để trao đổi về tiến độ." },
    ],
  },
];
