/**
 * dictionary_data.js — Built-in core English vocabulary dataset (IPA, POS, Vietnamese meaning, Example)
 * + Levenshtein fuzzy spell-correction helper so offline enrichment & phrase lookup work immediately.
 */
(function (global) {
  'use strict';

  // Format: word: [ipa, pos, meaning, example]
  const CORE_DICT = {
    // Family, relationships & everyday core
    'reduce': ['/rɪˈdjuːs/', 'v', 'giảm bớt, cắt giảm', 'We should reduce plastic waste to protect the environment.'],
    'neighbour': ['/ˈneɪbər/', 'n', 'hàng xóm', 'Our new neighbour is very friendly and helpful.'],
    'neighbor': ['/ˈneɪbər/', 'n', 'hàng xóm', 'Our neighbor invited us over for dinner.'],
    'extended family': ['/ɪkˌstendɪd ˈfæməli/', 'phrase', 'đại gia đình (nhiều thế hệ)', 'We gather with our extended family every Lunar New Year.'],
    'nuclear family': ['/ˌnjuːkliər ˈfæməli/', 'phrase', 'gia đình hạt nhân (bố mẹ và con cái)', 'A nuclear family usually consists of parents and their children.'],
    'the same': ['/ðə seɪm/', 'phrase', 'giống nhau, như nhau', 'Both sisters share the same taste in music.'],
    'same': ['/seɪm/', 'adj', 'giống nhau, tương tự', 'We were born on the exact same day.'],
    'uncle': ['/ˈʌŋkl/', 'n', 'chú, bác, cậu', 'My uncle taught me how to ride a bicycle.'],
    'aunt': ['/ɑːnt/', 'n', 'cô, dì, bác gái, mợ', 'My aunt makes the best homemade cakes.'],
    'first grade': ['/ˌfɜːrst ˈɡreɪd/', 'phrase', 'lớp 1', 'My little brother started first grade this September.'],
    'youngest son': ['/ˌjʌŋɡɪst ˈsʌn/', 'phrase', 'con trai út', 'He is the youngest son in a family of four.'],
    'sibling': ['/ˈsɪblɪŋ/', 'n', 'anh chị em ruột', 'Do you have any siblings?'],
    'siblings': ['/ˈsɪblɪŋz/', 'n', 'anh chị em ruột', 'I have two older siblings.'],
    'daughter': ['/ˈdɔːtər/', 'n', 'con gái', 'Their daughter graduated from university with honours.'],
    'cousin': ['/ˈkʌzn/', 'n', 'anh chị em họ', 'My cousin is coming to visit us this weekend.'],
    'cousins': ['/ˈkʌznz/', 'n', 'anh chị em họ', 'I grew up playing with my cousins every summer.'],
    'pick up': ['/pɪk ʌp/', 'phrase', 'nhặt lên, đón ai đó, cải thiện, tăng lên', 'Can you pick me up at the station at 5 p.m.?'],
    'a lot of': ['/ə lɒt əv/', 'phrase', 'rất nhiều', 'She spends a lot of time practicing English.'],
    'relative': ['/ˈrelətɪv/', 'n', 'họ hàng, người thân', 'All of my relatives live in the countryside.'],
    'relatives': ['/ˈrelətɪvz/', 'n', 'họ hàng, người thân', 'We visited our relatives during the holiday.'],
    'husband': ['/ˈhʌzbənd/', 'n', 'người chồng', 'Her husband works as a software engineer.'],
    'wife': ['/waɪf/', 'n', 'người vợ', 'He bought flowers for his wife on their anniversary.'],
    'spend': ['/spend/', 'v', 'tiêu xài, dành thời gian, trải qua', 'I try to spend at least thirty minutes reading every day.'],
    'nurse': ['/nɜːrs/', 'n', 'y tá, điều dưỡng', 'The nurse checked the patient carefully.'],
    'only child': ['/ˌəʊnli ˈtʃaɪld/', 'phrase', 'con một', 'Being an only child, she learned to be independent early.'],
    'nephew': ['/ˈnefjuː/', 'n', 'cháu trai (con của anh/chị/em)', 'I bought a toy train for my five-year-old nephew.'],
    'niece': ['/niːs/', 'n', 'cháu gái (con của anh/chị/em)', 'My niece loves drawing animals.'],
    'toy': ['/tɔɪ/', 'n', 'đồ chơi', 'The children put their toys back in the box.'],
    'tired': ['/ˈtaɪərd/', 'adj', 'mệt mỏi', 'I felt very tired after a long day at work.'],
    'introduce': ['/ˌɪntrəˈdjuːs/', 'v', 'giới thiệu', 'Let me introduce you to my classmates.'],
    'spell': ['/spel/', 'v', 'đánh vần', 'Could you spell your last name for me, please?'],
    'letter': ['/ˈletər/', 'n', 'bức thư, chữ cái', 'The English alphabet has twenty-six letters.'],
    'elder': ['/ˈeldər/', 'adj', 'lớn tuổi hơn (trong gia đình)', 'My elder sister studies medicine in Hanoi.'],
    'still': ['/stɪl/', 'adv', 'vẫn, vẫn còn', 'Even after ten years, they are still close friends.'],
    'asian': ['/ˈeɪʒn/', 'adj', 'thuộc châu Á, người châu Á', 'Asian cuisine is famous for its rich flavours.'],
    'expect': ['/ɪkˈspekt/', 'v', 'mong đợi, trông chờ', 'We expect the guests to arrive before noon.'],
    'expected': ['/ɪkˈspektɪd/', 'adj', 'được trông chờ, dự kiến', 'The movie was much better than expected.'],
    'responsibility': ['/rɪˌspɒnsəˈbɪləti/', 'n', 'trách nhiệm', 'Taking care of a pet is a big responsibility.'],
    'community': ['/kəˈmjuːnəti/', 'n', 'cộng đồng', 'Volunteers help build a stronger local community.'],
    'notice': ['/ˈnəʊtɪs/', 'v', 'để ý, nhận thấy; thông báo', 'Did you notice the change in the schedule?'],
    'another': ['/əˈnʌðər/', 'other', 'một người/cái khác', 'Would you like another cup of tea?'],
    'upbringing': ['/ˈʌpbrɪŋɪŋ/', 'n', 'sự nuôi dạy, giáo dục từ nhỏ', 'She had a very warm and supportive upbringing.'],
    'strict': ['/strɪkt/', 'adj', 'nghiêm khắc, nghiêm ngặt', 'My parents have strict rules about screen time.'],
    'include': ['/ɪnˈkluːd/', 'v', 'bao gồm, gồm có', 'The price includes breakfast and airport transfer.'],
    'including': ['/ɪnˈkluːdɪŋ/', 'prep', 'bao gồm cả', 'Everyone attended the meeting, including the interns.'],
    'discipline': ['/ˈdɪsəplɪn/', 'n', 'kỷ luật', 'Consistent daily study requires strong self-discipline.'],
    'diet': ['/ˈdaɪət/', 'n', 'chế độ ăn uống, ăn kiêng', 'A balanced diet helps you stay energetic.'],
    'emotional': ['/ɪˈməʊʃənl/', 'adj', 'thuộc cảm xúc, xúc động', 'Music often creates a strong emotional connection.'],
    'influence': ['/ˈɪnfluəns/', 'n', 'sự ảnh hưởng; tác động', 'Parents have a huge influence on their children.'],
    'typical': ['/ˈtɪpɪkl/', 'adj', 'điển hình, đặc trưng', 'Pho is a typical dish of Vietnamese cuisine.'],
    'grow up': ['/ɡrəʊ ʌp/', 'phrase', 'lớn lên, trưởng thành', 'I want to travel around the world when I grow up.'],
    'modern': ['/ˈmɒdn/', 'adj', 'hiện đại', 'Modern technology makes learning much easier.'],
    'ill': ['/ɪl/', 'adj', 'ốm, bị bệnh', 'He stayed home because he was feeling ill.'],
    'society': ['/səˈsaɪəti/', 'n', 'xã hội', 'Education plays a vital role in modern society.'],
    'increasingly': ['/ɪnˈkriːsɪŋli/', 'adv', 'ngày càng tăng', 'Remote work is becoming increasingly popular.'],
    'common': ['/ˈkɒmən/', 'adj', 'chung, phổ biến, thông thường', 'It is a common mistake among English learners.'],
    'replace': ['/rɪˈpleɪs/', 'v', 'thay thế', 'Electric cars may gradually replace petrol vehicles.'],
    'traditional': ['/trəˈdɪʃənl/', 'adj', 'truyền thống', 'Ao Dai is the traditional dress of Vietnam.'],
    'extend': ['/ɪkˈstend/', 'v', 'mở rộng, kéo dài', 'They decided to extend their stay for two more days.'],
    'extended': ['/ɪkˈstendɪd/', 'adj', 'được mở rộng, kéo dài', 'We enjoyed an extended holiday by the sea.'],
    'part': ['/pɑːrt/', 'n', 'phần, bộ phận', 'Practice is an essential part of learning a language.'],
    'provide': ['/prəˈvaɪd/', 'v', 'cung cấp', 'The website provides free exercises for students.'],
    'couple': ['/ˈkʌpl/', 'n', 'cặp đôi, một vài', 'The young couple moved into a new apartment.'],
    'childcare': ['/ˈtʃaɪldkeər/', 'n', 'việc chăm sóc, trông trẻ', 'Affordable childcare helps working parents a lot.'],
    'close-knit': ['/ˌkləʊs ˈnɪt/', 'adj', 'gắn bó khăng khít', 'They are a close-knit family who support each other.'],
    'loneliness': ['/ˈləʊnlinəs/', 'n', 'sự cô đơn', 'Staying connected with friends helps reduce loneliness.'],

    // Academic, IELTS & Daily High-Frequency Words
    'resilient': ['/rɪˈzɪliənt/', 'adj', 'kiên cường, mau hồi phục', 'She is resilient enough to overcome any setback.'],
    'ubiquitous': ['/juːˈbɪkwɪtəs/', 'adj', 'phổ biến khắp mọi nơi', 'Smartphones have become ubiquitous in modern life.'],
    'accomplish': ['/əˈkʌmplɪʃ/', 'v', 'hoàn thành, đạt được', 'We can accomplish great things together.'],
    'meticulous': ['/məˈtɪkjələs/', 'adj', 'tỉ mỉ, kỹ lưỡng', 'He keeps meticulous notes for every project.'],
    'collaborate': ['/kəˈlæbəreɪt/', 'v', 'hợp tác, cộng tác', 'Our teams collaborate closely on design.'],
    'inevitable': ['/ɪnˈevɪtəbl/', 'adj', 'không thể tránh khỏi', 'Change is an inevitable part of growth.'],
    'eloquent': ['/ˈeləkwənt/', 'adj', 'hùng biện, lưu loát', 'She gave an eloquent speech at the conference.'],
    'pragmatic': ['/præɡˈmætɪk/', 'adj', 'thực tế, thực dụng', 'Let us take a pragmatic approach to this problem.'],
    'perseverance': ['/ˌpɜːrsəˈvɪrəns/', 'n', 'sự kiên trì, bền chí', 'Success requires patience and perseverance.'],
    'ambiguous': ['/æmˈbɪɡjuəs/', 'adj', 'mơ hồ, hai nghĩa', 'The instructions were rather ambiguous.'],
    'enhance': ['/ɪnˈhæns/', 'v', 'nâng cao, cải thiện', 'Reading daily helps enhance your vocabulary.'],
    'serendipity': ['/ˌserənˈdɪpəti/', 'n', 'sự tình cờ may mắn', 'Finding that rare book was pure serendipity.'],
    'achieve': ['/əˈtʃiːv/', 'v', 'đạt được, giành được', 'With hard work, you can achieve your goals.'],
    'adapt': ['/əˈdæpt/', 'v', 'thích nghi, điều chỉnh', 'It takes time to adapt to a new environment.'],
    'advantage': ['/ədˈvæntɪdʒ/', 'n', 'lợi thế, ưu điểm', 'Speaking two languages gives you a clear advantage.'],
    'affect': ['/əˈfekt/', 'v', 'ảnh hưởng, tác động', 'Lack of sleep can seriously affect your focus.'],
    'analyze': ['/ˈænəlaɪz/', 'v', 'phân tích', 'Scientists analyze the data before drawing conclusions.'],
    'analyse': ['/ˈænəlaɪz/', 'v', 'phân tích', 'We need to analyse the results carefully.'],
    'approach': ['/əˈprəʊtʃ/', 'n', 'cách tiếp cận; tiếp cận', 'We need a fresh approach to solve this issue.'],
    'appropriate': ['/əˈprəʊpriət/', 'adj', 'phù hợp, thích hợp', 'Please wear appropriate clothing for the interview.'],
    'argue': ['/ˈɑːrɡjuː/', 'v', 'tranh luận, lập luận', 'Many experts argue that early education matters most.'],
    'assess': ['/əˈses/', 'v', 'đánh giá', 'Tests are used to assess students’ progress.'],
    'assume': ['/əˈsuːm/', 'v', 'cho rằng, giả định', 'Do not assume something is true without evidence.'],
    'available': ['/əˈveɪləbl/', 'adj', 'có sẵn, rảnh rỗi', 'The book is available in both print and digital formats.'],
    'benefit': ['/ˈbenɪfɪt/', 'n', 'lợi ích; hưởng lợi', 'Regular exercise brings many health benefits.'],
    'challenge': ['/ˈtʃælɪndʒ/', 'n', 'thử thách, thách thức', 'Learning a new skill is always an exciting challenge.'],
    'communication': ['/kəˌmjuːnɪˈkeɪʃn/', 'n', 'sự giao tiếp, truyền thông', 'Good communication is key to teamwork.'],
    'compare': ['/kəmˈpeər/', 'v', 'so sánh', 'It helps to compare prices before buying.'],
    'concentrate': ['/ˈkɒnsntreɪt/', 'v', 'tập trung', 'Turn off notifications so you can concentrate better.'],
    'concern': ['/kənˈsɜːrn/', 'n', 'mối lo ngại, sự quan tâm', 'Air pollution is a growing concern in big cities.'],
    'conclusion': ['/kənˈkluːʒn/', 'n', 'kết luận', 'In conclusion, daily practice leads to fluency.'],
    'confident': ['/ˈkɒnfɪdənt/', 'adj', 'tự tin', 'She felt confident before her presentation.'],
    'consequence': ['/ˈkɒnsɪkwəns/', 'n', 'hậu quả, kết quả', 'Every decision comes with its own consequences.'],
    'consider': ['/kənˈsɪdər/', 'v', 'cân nhắc, xem xét', 'You should consider all options before deciding.'],
    'consistent': ['/kənˈsɪstənt/', 'adj', 'kiên định, nhất quán', 'Consistent effort beats short bursts of motivation.'],
    'contribute': ['/kənˈtrɪbjuːt/', 'v', 'đóng góp, góp phần', 'Everyone can contribute ideas to the project.'],
    'convenient': ['/kənˈviːniənt/', 'adj', 'tiện lợi, thuận tiện', 'Online shopping is very convenient for busy people.'],
    'creative': ['/kriˈeɪtɪv/', 'adj', 'sáng tạo', 'She came up with a creative solution to the problem.'],
    'crucial': ['/ˈkruːʃl/', 'adj', 'cốt yếu, cực kỳ quan trọng', 'Vocabulary is crucial for reading comprehension.'],
    'culture': ['/ˈkʌltʃər/', 'n', 'văn hóa', 'Traveling lets you experience different cultures.'],
    'curious': ['/ˈkjʊəriəs/', 'adj', 'tò mò, ham hiểu biết', 'Children are naturally curious about the world.'],
    'decision': ['/dɪˈsɪʒn/', 'n', 'quyết định', 'Making the right decision takes careful thought.'],
    'define': ['/dɪˈfaɪn/', 'v', 'định nghĩa, xác định', 'Can you define this term in simple words?'],
    'demonstrate': ['/ˈdemənstreɪt/', 'v', 'chứng minh, minh họa', 'The experiment clearly demonstrates how gravity works.'],
    'depend on': ['/dɪˈpend ɒn/', 'phrase', 'phụ thuộc vào', 'Success often depends on how persistent you are.'],
    'describe': ['/dɪˈskraɪb/', 'v', 'miêu tả, mô tả', 'Please describe your ideal weekend.'],
    'determine': ['/dɪˈtɜːrmɪn/', 'v', 'xác định, quyết tâm', 'Your attitude will determine your progress.'],
    'develop': ['/dɪˈveləp/', 'v', 'phát triển', 'Reading helps develop critical thinking skills.'],
    'difference': ['/ˈdɪfrəns/', 'n', 'sự khác biệt', 'Can you spot the difference between these two words?'],
    'effective': ['/ɪˈfektɪv/', 'adj', 'hiệu quả', 'Flashcards are an effective way to memorize vocabulary.'],
    'efficient': ['/ɪˈfɪʃnt/', 'adj', 'có năng suất, hiệu quả cao', 'Planning ahead makes your study time more efficient.'],
    'emphasize': ['/ˈemfəsaɪz/', 'v', 'nhấn mạnh', 'The teacher emphasized the importance of pronunciation.'],
    'encourage': ['/ɪnˈkʌrɪdʒ/', 'v', 'khuyến khích, động viên', 'Parents should encourage children to read books.'],
    'environment': ['/ɪnˈvaɪrənmənt/', 'n', 'môi trường', 'A quiet environment helps you study faster.'],
    'essential': ['/ɪˈsenʃl/', 'adj', 'thiết yếu, cần thiết', 'Water is essential for all living things.'],
    'establish': ['/ɪˈstæblɪʃ/', 'v', 'thiết lập, thành lập', 'Try to establish a daily study routine.'],
    'evaluate': ['/ɪˈvæljueɪt/', 'v', 'đánh giá, định giá', 'Reviewing mistakes helps you evaluate your learning.'],
    'evidence': ['/ˈevɪdəns/', 'n', 'bằng chứng', 'There is strong evidence supporting this theory.'],
    'experience': ['/ɪkˈspɪəriəns/', 'n', 'kinh nghiệm, trải nghiệm', 'Working abroad was an unforgettable experience.'],
    'explain': ['/ɪkˈspleɪn/', 'v', 'giải thích', 'Could you explain this grammar rule again?'],
    'explore': ['/ɪkˈsplɔːr/', 'v', 'khám phá', 'We love to explore new places on holiday.'],
    'factor': ['/ˈfæktər/', 'n', 'nhân tố, yếu tố', 'Motivation is a major factor in language learning.'],
    'familiar': ['/fəˈmɪliər/', 'adj', 'quen thuộc', 'This melody sounds very familiar to me.'],
    'feature': ['/ˈfiːtʃər/', 'n', 'đặc điểm, tính năng', 'Voice playback is a useful feature of this app.'],
    'flexible': ['/ˈfleksəbl/', 'adj', 'linh hoạt', 'Online courses offer a flexible schedule.'],
    'focus on': ['/ˈfəʊkəs ɒn/', 'phrase', 'tập trung vào', 'Let us focus on the most important words first.'],
    'frequent': ['/ˈfriːkwənt/', 'adj', 'thường xuyên', 'Frequent review prevents you from forgetting words.'],
    'generation': ['/ˌdʒenəˈreɪʃn/', 'n', 'thế hệ', 'Each generation has its own way of communicating.'],
    'global': ['/ˈɡləʊbl/', 'adj', 'toàn cầu', 'English is a global language for business and travel.'],
    'habit': ['/ˈhæbɪt/', 'n', 'thói quen', 'Reviewing ten words a day is a great habit.'],
    'helpful': ['/ˈhelpfl/', 'adj', 'hữu ích, hay giúp đỡ', 'Your feedback was really helpful.'],
    'identify': ['/aɪˈdentɪfaɪ/', 'v', 'nhận diện, xác định', 'This quiz helps identify words you need to review.'],
    'impact': ['/ˈɪmpækt/', 'n', 'tác động, ảnh hưởng', 'Technology has a huge impact on education.'],
    'improve': ['/ɪmˈpruːv/', 'v', 'cải thiện, tiến bộ', 'Listening to podcasts can improve your comprehension.'],
    'independent': ['/ˌɪndɪˈpendənt/', 'adj', 'độc lập, tự lập', 'Living alone made him more independent.'],
    'individual': ['/ˌɪndɪˈvɪdʒuəl/', 'n', 'cá nhân, riêng lẻ', 'Each individual learns at a different pace.'],
    'information': ['/ˌɪnfərˈmeɪʃn/', 'n', 'thông tin', 'Verify the information before sharing it.'],
    'inspire': ['/ɪnˈspaɪər/', 'v', 'truyền cảm hứng', 'Great teachers inspire students to keep learning.'],
    'knowledge': ['/ˈnɒlɪdʒ/', 'n', 'kiến thức', 'Reading widely expands your general knowledge.'],
    'maintain': ['/meɪnˈteɪn/', 'v', 'duy trì, giữ gìn', 'It takes effort to maintain a good habit.'],
    'manage': ['/ˈmænɪdʒ/', 'v', 'quản lý, xoay xở', 'Time management helps you balance work and study.'],
    'memory': ['/ˈmeməri/', 'n', 'trí nhớ, kỷ niệm', 'Active recall strengthens long-term memory.'],
    'method': ['/ˈmeθəd/', 'n', 'phương pháp', 'Spaced repetition is a proven study method.'],
    'motivate': ['/ˈməʊtɪveɪt/', 'v', 'tạo động lực', 'Small rewards can motivate you to study daily.'],
    'necessary': ['/ˈnesəsəri/', 'adj', 'cần thiết', 'Practice is necessary if you want to speak fluently.'],
    'opportunity': ['/ˌɒpərˈtjuːnəti/', 'n', 'cơ hội', 'This internship is a great opportunity to learn.'],
    'organize': ['/ˈɔːrɡənaɪz/', 'v', 'tổ chức, sắp xếp', 'Organize your vocabulary into clear topics.'],
    'participate': ['/pɑːrˈtɪsɪpeɪt/', 'v', 'tham gia', 'Students are encouraged to participate in discussions.'],
    'patient': ['/ˈpeɪʃnt/', 'adj', 'kiên nhẫn; bệnh nhân', 'Be patient with yourself while learning English.'],
    'perform': ['/pərˈfɔːrm/', 'v', 'thực hiện, biểu diễn', 'She performed brilliantly in the final exam.'],
    'perspective': ['/pərˈspektɪv/', 'n', 'góc nhìn, quan điểm', 'Reading gives us a broader perspective on life.'],
    'popular': ['/ˈpɒpjələr/', 'adj', 'phổ biến, được ưa chuộng', 'That song is very popular among teenagers.'],
    'positive': ['/ˈpɒzətɪv/', 'adj', 'tích cực', 'Keep a positive mindset even when mistakes happen.'],
    'potential': ['/pəˈtenʃl/', 'n', 'tiềm năng', 'Every student has the potential to improve.'],
    'practical': ['/ˈpræktɪkl/', 'adj', 'thực tế, thiết thực', 'The course focuses on practical English skills.'],
    'prepare': ['/prɪˈpeər/', 'v', 'chuẩn bị', 'I need time to prepare for tomorrow’s test.'],
    'prevent': ['/prɪˈvent/', 'v', 'ngăn chặn, phòng ngừa', 'Good hygiene helps prevent many illnesses.'],
    'priority': ['/praɪˈɒrəti/', 'n', 'sự ưu tiên', 'Health should always be your top priority.'],
    'process': ['/ˈprəʊses/', 'n', 'quá trình, quy trình', 'Learning a language is a gradual process.'],
    'progress': ['/ˈprəʊɡres/', 'n', 'sự tiến bộ', 'You have made noticeable progress this month!'],
    'protect': ['/prəˈtekt/', 'v', 'bảo vệ', 'We must protect our forests and oceans.'],
    'purpose': ['/ˈpɜːrpəs/', 'n', 'mục đích', 'What is the main purpose of this article?'],
    'quality': ['/ˈkwɒləti/', 'n', 'chất lượng', 'Quality matters more than quantity when studying.'],
    'recognize': ['/ˈrekəɡnaɪz/', 'v', 'nhận ra, công nhận', 'I could barely recognize him after five years.'],
    'recommend': ['/ˌrekəˈmend/', 'v', 'gợi ý, khuyên dùng', 'I highly recommend practicing listening every day.'],
    'relationship': ['/rɪˈleɪʃnʃɪp/', 'n', 'mối quan hệ', 'Trust is the foundation of any strong relationship.'],
    'reliable': ['/rɪˈlaɪəbl/', 'adj', 'đáng tin cậy', 'She is a reliable friend who always keeps her word.'],
    'remember': ['/rɪˈmembər/', 'v', 'nhớ, ghi nhớ', 'Testing yourself helps you remember words longer.'],
    'require': ['/rɪˈkwaɪər/', 'v', 'đòi hỏi, yêu cầu', 'This job requires strong communication skills.'],
    'research': ['/rɪˈsɜːrtʃ/', 'n', 'nghiên cứu', 'Recent research shows sleep boosts memory.'],
    'resource': ['/rɪˈsɔːrs/', 'n', 'nguồn tài nguyên, tài liệu', 'Online dictionaries are a handy resource for learners.'],
    'respect': ['/rɪˈspekt/', 'n', 'sự tôn trọng; tôn trọng', 'Mutual respect keeps a team working smoothly.'],
    'result': ['/rɪˈzʌlt/', 'n', 'kết quả', 'Check your quiz results to spot weak areas.'],
    'review': ['/rɪˈvjuː/', 'v', 'ôn tập, xem lại', 'Review old vocabulary before learning new words.'],
    'schedule': ['/ˈskedʒuːl/', 'n', 'lịch trình, thời khóa biểu', 'Stick to a realistic study schedule.'],
    'significant': ['/sɪɡˈnɪfɪkənt/', 'adj', 'đáng kể, quan trọng', 'There was a significant improvement in her score.'],
    'similar': ['/ˈsɪmələr/', 'adj', 'tương tự, giống nhau', 'The two phrases have very similar meanings.'],
    'situation': ['/ˌsɪtʃuˈeɪʃn/', 'n', 'tình huống, hoàn cảnh', 'Stay calm and assess the situation carefully.'],
    'skill': ['/skɪl/', 'n', 'kỹ năng', 'Speaking and listening are core communication skills.'],
    'solution': ['/səˈluːʃn/', 'n', 'giải pháp', 'We found a simple solution to the bug.'],
    'specific': ['/spəˈsɪfɪk/', 'adj', 'cụ thể, rõ ràng', 'Set specific learning goals for each week.'],
    'strategy': ['/ˈstrætədʒi/', 'n', 'chiến lược', 'Having a test strategy helps reduce anxiety.'],
    'structure': ['/ˈstrʌktʃər/', 'n', 'cấu trúc', 'Pay attention to sentence structure when writing.'],
    'succeed': ['/səkˈsiːd/', 'v', 'thành công', 'Do not give up, and you will succeed eventually.'],
    'suggest': ['/səˈdʒest/', 'v', 'đề xuất, gợi ý', 'May I suggest an easier way to remember this?'],
    'support': ['/səˈpɔːrt/', 'v', 'hỗ trợ, ủng hộ', 'Friends and family support us through tough times.'],
    'sustainable': ['/səˈsteɪnəbl/', 'adj', 'bền vững', 'Daily 15-minute practice is a sustainable routine.'],
    'technique': ['/tekˈniːk/', 'n', 'kỹ thuật, phương pháp', 'Use the Pomodoro technique to stay focused.'],
    'technology': ['/tekˈnɒlədʒi/', 'n', 'công nghệ', 'Modern technology connects learners worldwide.'],
    'understand': ['/ˌʌndərˈstænd/', 'v', 'hiểu, nắm bắt', 'Read the example to understand how the word is used.'],
    'unique': ['/juːˈniːk/', 'adj', 'độc đáo, duy nhất', 'Every culture has its own unique traditions.'],
    'useful': ['/ˈjuːsfl/', 'adj', 'hữu ích', 'Learning common phrases is very useful for speaking.'],
    'valuable': ['/ˈvæljuəbl/', 'adj', 'quý giá, có giá trị', 'Time is our most valuable resource.'],
    'variety': ['/vəˈraɪəti/', 'n', 'sự đa dạng', 'The test offers a variety of question types.'],
    'volunteer': ['/ˌvɒlənˈtɪər/', 'n', 'tình nguyện viên; tình nguyện', 'She works as a volunteer at the local shelter.']
  };

  function levenshtein(a, b) {
    const m = a.length;
    const n = b.length;
    if (m === 0) return n;
    if (n === 0) return m;
    const dp = new Array(n + 1);
    for (let j = 0; j <= n; j++) dp[j] = j;
    for (let i = 1; i <= m; i++) {
      let prev = dp[0];
      dp[0] = i;
      for (let j = 1; j <= n; j++) {
        const temp = dp[j];
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
        prev = temp;
      }
    }
    return dp[n];
  }

  function lookupLocal(wordText) {
    const key = String(wordText || '').trim().toLowerCase().replace(/\s+/g, ' ');
    if (!key) return null;
    const entry = CORE_DICT[key];
    if (entry) {
      return {
        matchedWord: key,
        ipa: entry[0],
        pos: entry[1],
        meaning: entry[2],
        example: entry[3]
      };
    }
    return null;
  }

  function suggestLocalCorrection(wordText) {
    const key = String(wordText || '').trim().toLowerCase().replace(/\s+/g, ' ');
    if (!key || key.length < 3) return null;
    if (CORE_DICT[key]) return { word: key, entry: lookupLocal(key) };

    let bestKey = null;
    let bestDist = Infinity;
    const maxAllowed = key.length <= 5 ? 1 : 2;

    const keys = Object.keys(CORE_DICT);
    for (let i = 0; i < keys.length; i++) {
      const candidate = keys[i];
      if (Math.abs(candidate.length - key.length) > maxAllowed) continue;
      const dist = levenshtein(key, candidate);
      if (dist <= maxAllowed && dist < bestDist) {
        bestDist = dist;
        bestKey = candidate;
      }
    }

    if (!bestKey) return null;
    return { word: bestKey, entry: lookupLocal(bestKey) };
  }

  global.VocabDictionary = {
    lookupLocal,
    suggestLocalCorrection,
    CORE_DICT
  };
})(window);
