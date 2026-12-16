/**
 * grammar_data.js — 12 English Tenses & Irregular Verbs (V1-V2-V3) interactive MCQ engine
 * Works 100% offline with zero external dependencies, plus supports dynamic randomized drills.
 */
(function (global) {
  'use strict';

  const TENSES = [
    {
      id: 'present_simple',
      group: 'present',
      nameVi: 'Hiện tại đơn',
      nameEn: 'Present Simple',
      formula: '(+) S + V(s/es) / am-is-are | (-) S + do/does not + V1 | (?) Do/Does + S + V1?',
      forms: [
        { tag: '+', label: 'V thường', text: 'S + V1 / V(s/es) + O' },
        { tag: '-', label: 'V thường', text: 'S + do / does + not + V1 + O' },
        { tag: '?', label: 'V thường', text: 'Do / Does + S + V1 + O?' },
        { tag: 'Be', label: 'To be', text: '(+) S + am/is/are + N/Adj · (-) S + am/is/are not · (?) Am/Is/Are + S...?' }
      ],
      usage: [
        'Diễn tả thói quen, hành động lặp đi lặp lại hằng ngày.',
        'Diễn tả sự thật hiển nhiên, chân lý, quy luật tự nhiên.',
        'Diễn tả lịch trình, thời gian biểu cố định (tàu, xe, máy bay, lớp học).'
      ],
      signals: 'always, usually, often, sometimes, rarely, seldom, never, every day/week/month, once/twice a week',
      example: 'She goes to work by bus every morning.'
    },
    {
      id: 'present_continuous',
      group: 'present',
      nameVi: 'Hiện tại tiếp diễn',
      nameEn: 'Present Continuous',
      formula: '(+) S + am/is/are + V-ing | (-) S + am/is/are + not + V-ing | (?) Am/Is/Are + S + V-ing?',
      forms: [
        { tag: '+', text: 'S + am / is / are + V-ing + O' },
        { tag: '-', text: 'S + am / is / are + not + V-ing + O' },
        { tag: '?', text: 'Am / Is / Are + S + V-ing + O?' }
      ],
      usage: [
        'Hành động đang diễn ra ngay tại thời điểm nói.',
        'Sự việc mang tính tạm thời xung quanh hiện tại (tuần này, tháng này).',
        'Kế hoạch chắc chắn trong tương lai gần đã được sắp xếp trước.',
        'Phàn nàn về thói quen gây khó chịu (dùng với always / constantly).'
      ],
      signals: 'now, right now, at the moment, at present, currently, Look!, Listen!, Keep silent!',
      example: 'Look! The children are playing in the yard.'
    },
    {
      id: 'present_perfect',
      group: 'present',
      nameVi: 'Hiện tại hoàn thành',
      nameEn: 'Present Perfect',
      formula: '(+) S + have/has + V3/ed | (-) S + have/has + not + V3/ed | (?) Have/Has + S + V3/ed?',
      forms: [
        { tag: '+', text: 'S + have / has + V3 / V-ed + O' },
        { tag: '-', text: 'S + have / has + not + V3 / V-ed + O' },
        { tag: '?', text: 'Have / Has + S + V3 / V-ed + O?' }
      ],
      usage: [
        'Hành động bắt đầu trong quá khứ, kéo dài đến hiện tại (và có thể tiếp tục).',
        'Hành động đã xảy ra trong quá khứ không rõ thời điểm, hoặc kết quả còn liên quan đến hiện tại.',
        'Kinh nghiệm, trải nghiệm tính đến nay (ever, never, before, ... times).',
        'Hành động vừa mới xảy ra (just, recently).'
      ],
      signals: 'already, just, yet, ever, never, since + mốc TG, for + khoảng TG, recently, lately, so far, up to now',
      example: 'I have lived in this city for five years.'
    },
    {
      id: 'present_perfect_continuous',
      group: 'present',
      nameVi: 'Hiện tại hoàn thành tiếp diễn',
      nameEn: 'Present Perfect Continuous',
      formula: '(+) S + have/has + been + V-ing | (-) S + have/has not + been + V-ing | (?) Have/Has + S + been + V-ing?',
      forms: [
        { tag: '+', text: 'S + have / has + been + V-ing + O' },
        { tag: '-', text: 'S + have / has + not + been + V-ing + O' },
        { tag: '?', text: 'Have / Has + S + been + V-ing + O?' }
      ],
      usage: [
        'Hành động bắt đầu trong quá khứ và diễn ra liên tục đến hiện tại (nhấn mạnh quá trình & thời lượng).',
        'Hành động vừa mới kết thúc nhưng để lại dấu hiệu/kết quả rõ rệt ở hiện tại.'
      ],
      signals: 'for + khoảng TG, since + mốc TG, all day/morning/week, how long, lately',
      example: 'She has been studying English all morning.'
    },
    {
      id: 'past_simple',
      group: 'past',
      nameVi: 'Quá khứ đơn',
      nameEn: 'Past Simple',
      formula: '(+) S + V2/ed / was-were | (-) S + did not + V1 | (?) Did + S + V1?',
      forms: [
        { tag: '+', label: 'V thường', text: 'S + V2 / V-ed + O' },
        { tag: '-', label: 'V thường', text: 'S + did + not (didn\'t) + V1 + O' },
        { tag: '?', label: 'V thường', text: 'Did + S + V1 + O?' },
        { tag: 'Be', label: 'To be', text: '(+) S + was/were + N/Adj · (-) S + was/were not · (?) Was/Were + S...?' }
      ],
      usage: [
        'Hành động đã xảy ra và chấm dứt hoàn toàn tại một thời điểm xác định trong quá khứ.',
        'Chuỗi hành động xảy ra nối tiếp nhau trong quá khứ (kể lại sự việc).',
        'Thói quen hoặc trạng thái trong quá khứ (nay không còn nữa).'
      ],
      signals: 'yesterday, last night/week/month/year, ... ago, in 2020, in the past, the day before',
      example: 'We visited our grandparents last weekend.'
    },
    {
      id: 'past_continuous',
      group: 'past',
      nameVi: 'Quá khứ tiếp diễn',
      nameEn: 'Past Continuous',
      formula: '(+) S + was/were + V-ing | (-) S + was/were + not + V-ing | (?) Was/Were + S + V-ing?',
      forms: [
        { tag: '+', text: 'S + was / were + V-ing + O' },
        { tag: '-', text: 'S + was / were + not + V-ing + O' },
        { tag: '?', text: 'Was / Were + S + V-ing + O?' }
      ],
      usage: [
        'Hành động đang diễn ra tại một thời điểm cụ thể trong quá khứ.',
        'Hành động đang diễn ra (QKTD) thì có hành động khác xen vào (QKĐ — when).',
        'Hai hay nhiều hành động xảy ra song song cùng lúc trong quá khứ (while).'
      ],
      signals: 'at + giờ + thời điểm quá khứ (at 8 p.m. yesterday), at that time, while, when',
      example: 'I was cooking dinner when the phone rang.'
    },
    {
      id: 'past_perfect',
      group: 'past',
      nameVi: 'Quá khứ hoàn thành',
      nameEn: 'Past Perfect',
      formula: '(+) S + had + V3/ed | (-) S + had + not + V3/ed | (?) Had + S + V3/ed?',
      forms: [
        { tag: '+', text: 'S + had + V3 / V-ed + O' },
        { tag: '-', text: 'S + had + not (hadn\'t) + V3 / V-ed + O' },
        { tag: '?', text: 'Had + S + V3 / V-ed + O?' }
      ],
      usage: [
        'Hành động đã xảy ra và hoàn tất trước một hành động khác trong quá khứ.',
        'Hành động đã hoàn thành trước một mốc thời gian xác định trong quá khứ.',
        'Dùng trong câu điều kiện loại 3 và câu ước không có thật ở quá khứ.'
      ],
      signals: 'before, after, by the time + QKĐ, by + mốc quá khứ, already, until then, as soon as',
      example: 'The train had left before we arrived at the station.'
    },
    {
      id: 'past_perfect_continuous',
      group: 'past',
      nameVi: 'Quá khứ hoàn thành tiếp diễn',
      nameEn: 'Past Perfect Continuous',
      formula: '(+) S + had + been + V-ing | (-) S + had not + been + V-ing | (?) Had + S + been + V-ing?',
      forms: [
        { tag: '+', text: 'S + had + been + V-ing + O' },
        { tag: '-', text: 'S + had + not (hadn\'t) + been + V-ing + O' },
        { tag: '?', text: 'Had + S + been + V-ing + O?' }
      ],
      usage: [
        'Nhấn mạnh khoảng thời gian liên tục của hành động diễn ra cho tới trước một mốc/sự kiện trong quá khứ.',
        'Giải thích nguyên nhân của một tình trạng hoặc sự việc xảy ra trong quá khứ.'
      ],
      signals: 'for + khoảng TG + before/until + QKĐ, all morning/day (trong ngữ cảnh quá khứ)',
      example: 'His hair was wet because he had been swimming all morning.'
    },
    {
      id: 'future_simple',
      group: 'future',
      nameVi: 'Tương lai đơn',
      nameEn: 'Future Simple',
      formula: '(+) S + will + V1 | (-) S + will not (won\'t) + V1 | (?) Will + S + V1?',
      forms: [
        { tag: '+', text: 'S + will / shall + V1 + O' },
        { tag: '-', text: 'S + will not (won\'t) + V1 + O' },
        { tag: '?', text: 'Will + S + V1 + O?' },
        { tag: 'Lưu ý', text: 'Tương lai gần (có kế hoạch/dẫn chứng): S + am/is/are + going to + V1' }
      ],
      usage: [
        'Quyết định tức thời ngay tại thời điểm nói (chưa lên kế hoạch trước).',
        'Dự đoán không có căn cứ chắc chắn (thường đi với think, believe, hope, probably).',
        'Lời hứa, lời đề nghị, yêu cầu hoặc cảnh báo.'
      ],
      signals: 'tomorrow, next week/month/year, soon, tonight, in + khoảng TG, I think/promise/hope, probably',
      example: 'I will call you as soon as I get home.'
    },
    {
      id: 'future_continuous',
      group: 'future',
      nameVi: 'Tương lai tiếp diễn',
      nameEn: 'Future Continuous',
      formula: '(+) S + will + be + V-ing | (-) S + won\'t + be + V-ing | (?) Will + S + be + V-ing?',
      forms: [
        { tag: '+', text: 'S + will + be + V-ing + O' },
        { tag: '-', text: 'S + will not (won\'t) + be + V-ing + O' },
        { tag: '?', text: 'Will + S + be + V-ing + O?' }
      ],
      usage: [
        'Hành động sẽ đang diễn ra tại một thời điểm cụ thể trong tương lai.',
        'Hành động sẽ đang diễn ra trong tương lai thì có hành động khác xen vào (mệnh đề when dùng HTĐ).'
      ],
      signals: 'at this time tomorrow, at + giờ + ngày tương lai (at 9 a.m. next Monday), when + HTĐ',
      example: 'At 8 p.m. tomorrow, I will be watching my favorite show.'
    },
    {
      id: 'future_perfect',
      group: 'future',
      nameVi: 'Tương lai hoàn thành',
      nameEn: 'Future Perfect',
      formula: '(+) S + will + have + V3/ed | (-) S + won\'t + have + V3/ed | (?) Will + S + have + V3/ed?',
      forms: [
        { tag: '+', text: 'S + will + have + V3 / V-ed + O' },
        { tag: '-', text: 'S + will not (won\'t) + have + V3 / V-ed + O' },
        { tag: '?', text: 'Will + S + have + V3 / V-ed + O?' }
      ],
      usage: [
        'Hành động sẽ hoàn tất trước một mốc thời gian xác định trong tương lai.',
        'Hành động sẽ hoàn thành trước một sự kiện khác trong tương lai (by the time + HTĐ).'
      ],
      signals: 'by + mốc tương lai (by next year, by 5 p.m., by the end of...), by the time + HTĐ, before + mốc tương lai',
      example: 'By next June, she will have graduated from university.'
    },
    {
      id: 'future_perfect_continuous',
      group: 'future',
      nameVi: 'Tương lai hoàn thành tiếp diễn',
      nameEn: 'Future Perfect Continuous',
      formula: '(+) S + will + have + been + V-ing | (-) S + won\'t + have been + V-ing | (?) Will + S + have been + V-ing?',
      forms: [
        { tag: '+', text: 'S + will + have + been + V-ing + O' },
        { tag: '-', text: 'S + will not (won\'t) + have + been + V-ing + O' },
        { tag: '?', text: 'Will + S + have + been + V-ing + O?' }
      ],
      usage: [
        'Nhấn mạnh khoảng thời gian liên tục của một hành động tính đến một mốc xác định trong tương lai.',
        'Hành động bắt đầu trước và vẫn tiếp diễn tại mốc tương lai đó.'
      ],
      signals: 'by + mốc tương lai ... for + khoảng thời gian, by the time + HTĐ ... for ...',
      example: 'By December, they will have been working here for ten years.'
    }
  ];

  // Format: [v1, v2, v3, meaningVi, fakeReg (plausible wrong regular form)]
  const IRREGULAR_VERBS = [
    ['go', 'went', 'gone', 'đi', 'goed'],
    ['eat', 'ate', 'eaten', 'ăn', 'eated'],
    ['write', 'wrote', 'written', 'viết', 'writed'],
    ['take', 'took', 'taken', 'lấy, cầm, đưa', 'taked'],
    ['give', 'gave', 'given', 'cho, tặng', 'gived'],
    ['see', 'saw', 'seen', 'nhìn thấy', 'seed'],
    ['come', 'came', 'come', 'đến', 'comed'],
    ['become', 'became', 'become', 'trở thành', 'becomed'],
    ['begin', 'began', 'begun', 'bắt đầu', 'begined'],
    ['break', 'broke', 'broken', 'làm vỡ, gãy', 'breaked'],
    ['bring', 'brought', 'brought', 'mang lại', 'bringed'],
    ['build', 'built', 'built', 'xây dựng', 'builded'],
    ['buy', 'bought', 'bought', 'mua', 'buyed'],
    ['catch', 'caught', 'caught', 'bắt, chụp lấy', 'catched'],
    ['choose', 'chose', 'chosen', 'chọn lựa', 'choosed'],
    ['do', 'did', 'done', 'làm', 'doed'],
    ['draw', 'drew', 'drawn', 'vẽ, kéo', 'drawed'],
    ['drink', 'drank', 'drunk', 'uống', 'drinked'],
    ['drive', 'drove', 'driven', 'lái xe', 'drived'],
    ['fall', 'fell', 'fallen', 'ngã, rơi', 'falled'],
    ['feel', 'felt', 'felt', 'cảm thấy', 'feeled'],
    ['find', 'found', 'found', 'tìm thấy', 'finded'],
    ['fly', 'flew', 'flown', 'bay', 'flied'],
    ['forget', 'forgot', 'forgotten', 'quên', 'forgetted'],
    ['forgive', 'forgave', 'forgiven', 'tha thứ', 'forgived'],
    ['freeze', 'froze', 'frozen', 'đóng băng', 'freezed'],
    ['get', 'got', 'gotten', 'nhận được, trở nên', 'getted'],
    ['grow', 'grew', 'grown', 'lớn lên, trồng', 'growed'],
    ['have', 'had', 'had', 'có', 'haved'],
    ['hear', 'heard', 'heard', 'nghe thấy', 'heared'],
    ['hide', 'hid', 'hidden', 'giấu, trốn', 'hided'],
    ['hold', 'held', 'held', 'cầm, nắm, tổ chức', 'holded'],
    ['keep', 'kept', 'kept', 'giữ', 'keeped'],
    ['know', 'knew', 'known', 'biết', 'knowed'],
    ['lead', 'led', 'led', 'dẫn dắt', 'leaded'],
    ['leave', 'left', 'left', 'rời đi, để lại', 'leaved'],
    ['lend', 'lent', 'lent', 'cho mượn', 'lended'],
    ['lose', 'lost', 'lost', 'làm mất, thua', 'losed'],
    ['make', 'made', 'made', 'làm, chế tạo', 'maked'],
    ['mean', 'meant', 'meant', 'có nghĩa là', 'meaned'],
    ['meet', 'met', 'met', 'gặp gỡ', 'meeted'],
    ['pay', 'paid', 'paid', 'trả tiền', 'payed'],
    ['put', 'put', 'put', 'đặt, để', 'putted'],
    ['read', 'read', 'read', 'đọc', 'readed'],
    ['ride', 'rode', 'ridden', 'cưỡi, đi xe đạp/máy', 'rided'],
    ['ring', 'rang', 'rung', 'rung chuông', 'ringed'],
    ['rise', 'rose', 'risen', 'mọc lên, tăng lên', 'rised'],
    ['run', 'ran', 'run', 'chạy', 'runned'],
    ['say', 'said', 'said', 'nói', 'sayed'],
    ['sell', 'sold', 'sold', 'bán', 'selled'],
    ['send', 'sent', 'sent', 'gửi', 'sended'],
    ['shake', 'shook', 'shaken', 'lắc, rung', 'shaked'],
    ['shine', 'shone', 'shone', 'chiếu sáng', 'shined'],
    ['show', 'showed', 'shown', 'cho xem, thể hiện', 'showen'],
    ['sing', 'sang', 'sung', 'hát', 'singed'],
    ['sink', 'sank', 'sunk', 'chìm', 'sinked'],
    ['sit', 'sat', 'sat', 'ngồi', 'sitted'],
    ['sleep', 'slept', 'slept', 'ngủ', 'sleeped'],
    ['speak', 'spoke', 'spoken', 'nói (ngôn ngữ)', 'speaked'],
    ['spend', 'spent', 'spent', 'tiêu, dành thời gian', 'spended'],
    ['stand', 'stood', 'stood', 'đứng', 'standed'],
    ['steal', 'stole', 'stolen', 'ăn cắp', 'stealed'],
    ['swim', 'swam', 'swum', 'bơi', 'swimmed'],
    ['teach', 'taught', 'taught', 'dạy học', 'teached'],
    ['tear', 'tore', 'torn', 'xé rách', 'teared'],
    ['tell', 'told', 'told', 'kể, bảo', 'telled'],
    ['think', 'thought', 'thought', 'suy nghĩ', 'thinked'],
    ['throw', 'threw', 'thrown', 'ném', 'throwed'],
    ['understand', 'understood', 'understood', 'hiểu', 'understanded'],
    ['wake', 'woke', 'woken', 'thức dậy', 'waked'],
    ['wear', 'wore', 'worn', 'mặc, đeo', 'weared'],
    ['win', 'won', 'won', 'chiến thắng', 'winned'],
    ['bite', 'bit', 'bitten', 'cắn', 'bited'],
    ['blow', 'blew', 'blown', 'thổi', 'blowed'],
    ['cut', 'cut', 'cut', 'cắt', 'cutted'],
    ['feed', 'fed', 'fed', 'cho ăn', 'feeded'],
    ['fight', 'fought', 'fought', 'chiến đấu', 'fighted'],
    ['hit', 'hit', 'hit', 'đánh, trúng', 'hitted'],
    ['hurt', 'hurt', 'hurt', 'làm đau', 'hurted'],
    ['lie', 'lay', 'lain', 'nằm xuống', 'lied'],
    ['lay', 'laid', 'laid', 'đặt xuống, đẻ trứng', 'layed'],
    ['sweep', 'swept', 'swept', 'quét dọn', 'sweeped']
  ];

  // Curated 12-tense MCQ bank (with strong irregular verb integration)
  const TENSE_QUESTIONS = [
    // 1. Present Simple
    {
      tenseId: 'present_simple',
      group: 'present',
      verbInfo: 'go – went – gone',
      prompt: 'My sister usually _______ (go) to school by bicycle every morning.',
      options: ['goes', 'go', 'went', 'is going'],
      correctIndex: 0,
      explanation: 'Hiện tại đơn (dấu hiệu "usually", "every morning"). Chủ ngữ số ít "My sister" nên "go" thêm "-es" → "goes".'
    },
    {
      tenseId: 'present_simple',
      group: 'present',
      verbInfo: 'rise – rose – risen',
      prompt: 'The sun always _______ (rise) in the east and sets in the west.',
      options: ['rises', 'rose', 'risen', 'is rising'],
      correctIndex: 0,
      explanation: 'Sự thật hiển nhiên dùng Hiện tại đơn: chủ ngữ "The sun" (số ít) → "rises".'
    },
    {
      tenseId: 'present_simple',
      group: 'present',
      verbInfo: 'teach – taught – taught',
      prompt: 'Mr. Nam _______ (teach) English at a high school in Hanoi.',
      options: ['teaches', 'taught', 'is teaching', 'has taught'],
      correctIndex: 0,
      explanation: 'Nghề nghiệp / sự việc ổn định lâu dài dùng Hiện tại đơn: "teach" kết thúc bằng "-ch" → "teaches".'
    },
    {
      tenseId: 'present_simple',
      group: 'present',
      verbInfo: 'drink – drank – drunk',
      prompt: 'She _______ (not / drink) coffee in the evening because it keeps her awake.',
      options: ['doesn\'t drink', 'don\'t drink', 'didn\'t drink', 'isn\'t drinking'],
      correctIndex: 0,
      explanation: 'Phủ định Hiện tại đơn với chủ ngữ "She": S + doesn\'t + V1 → "doesn\'t drink".'
    },
    {
      tenseId: 'present_simple',
      group: 'present',
      verbInfo: 'leave – left – left',
      prompt: 'The train to Da Nang _______ (leave) at 7:30 a.m. tomorrow according to the timetable.',
      options: ['leaves', 'left', 'will be leaving', 'has left'],
      correctIndex: 0,
      explanation: 'Lịch trình tàu xe cố định dùng Hiện tại đơn: "The train" (số ít) → "leaves".'
    },

    // 2. Present Continuous
    {
      tenseId: 'present_continuous',
      group: 'present',
      verbInfo: 'write – wrote – written',
      prompt: 'Be quiet! The students _______ (write) their final English essay right now.',
      options: ['are writing', 'write', 'wrote', 'have written'],
      correctIndex: 0,
      explanation: 'Hiện tại tiếp diễn (dấu hiệu "Be quiet!", "right now"): S + am/is/are + V-ing → "are writing".'
    },
    {
      tenseId: 'present_continuous',
      group: 'present',
      verbInfo: 'swim – swam – swum',
      prompt: 'Look! The children _______ (swim) happily in the pool at the moment.',
      options: ['are swimming', 'swam', 'swim', 'have swum'],
      correctIndex: 0,
      explanation: 'Hiện tại tiếp diễn (dấu hiệu "Look!", "at the moment"): "swim" gấp đôi "m" → "are swimming".'
    },
    {
      tenseId: 'present_continuous',
      group: 'present',
      verbInfo: 'wear – wore – worn',
      prompt: 'Today she _______ (wear) a beautiful traditional Ao Dai to the ceremony.',
      options: ['is wearing', 'wears', 'wore', 'has worn'],
      correctIndex: 0,
      explanation: 'Hành động tạm thời diễn ra trong hôm nay ("Today") dùng Hiện tại tiếp diễn → "is wearing".'
    },
    {
      tenseId: 'present_continuous',
      group: 'present',
      verbInfo: 'grow – grew – grown',
      prompt: 'The demand for online English courses _______ (grow) rapidly these days.',
      options: ['is growing', 'grew', 'grows', 'has grown'],
      correctIndex: 0,
      explanation: 'Xu hướng đang thay đổi ("these days") dùng Hiện tại tiếp diễn: "The demand" (số ít) → "is growing".'
    },

    // 3. Present Perfect
    {
      tenseId: 'present_perfect',
      group: 'present',
      verbInfo: 'eat – ate – eaten',
      prompt: 'I _______ (never / eat) such delicious Vietnamese pho before.',
      options: ['have never eaten', 'never ate', 'have never ate', 'am never eating'],
      correctIndex: 0,
      explanation: 'Hiện tại hoàn thành (dấu hiệu "never ... before"): S + have/has + V3. V3 của "eat" là "eaten" (không dùng V2 "ate") → "have never eaten".'
    },
    {
      tenseId: 'present_perfect',
      group: 'present',
      verbInfo: 'break – broke – broken',
      prompt: 'Oh no! Someone _______ (break) my favorite coffee mug.',
      options: ['has broken', 'has broke', 'broke', 'breaks'],
      correctIndex: 0,
      explanation: 'Hành động xảy ra trong quá khứ nhưng kết quả còn rõ ở hiện tại dùng Hiện tại hoàn thành: "Someone" (số ít) + has + V3 ("broken").'
    },
    {
      tenseId: 'present_perfect',
      group: 'present',
      verbInfo: 'know – knew – known',
      prompt: 'We _______ (know) each other since we were in primary school.',
      options: ['have known', 'knew', 'have knew', 'are knowing'],
      correctIndex: 0,
      explanation: 'Hiện tại hoàn thành với "since + mốc quá khứ": have + V3. V3 của "know" là "known" → "have known".'
    },
    {
      tenseId: 'present_perfect',
      group: 'present',
      verbInfo: 'choose – chose – chosen',
      prompt: 'She _______ (already / choose) a topic for her presentation.',
      options: ['has already chosen', 'has already chose', 'already chooses', 'had already chosen'],
      correctIndex: 0,
      explanation: 'Dấu hiệu "already" ở hiện tại dùng Hiện tại hoàn thành: has + V3. V3 của "choose" là "chosen".'
    },
    {
      tenseId: 'present_perfect',
      group: 'present',
      verbInfo: 'see – saw – seen',
      prompt: 'Have you _______ (see) my keys anywhere this morning?',
      options: ['seen', 'saw', 'see', 'seeing'],
      correctIndex: 0,
      explanation: 'Câu hỏi Hiện tại hoàn thành: Have/Has + S + V3? V3 của "see" là "seen".'
    },

    // 4. Present Perfect Continuous
    {
      tenseId: 'present_perfect_continuous',
      group: 'present',
      verbInfo: 'drive – drove – driven',
      prompt: 'He is exhausted because he _______ (drive) for six hours straight.',
      options: ['has been driving', 'has driven', 'was driving', 'drove'],
      correctIndex: 0,
      explanation: 'Hiện tại hoàn thành tiếp diễn nhấn mạnh hành động kéo dài liên tục ("for six hours straight") dẫn tới kết quả mệt mỏi hiện tại: has been + V-ing.'
    },
    {
      tenseId: 'present_perfect_continuous',
      group: 'present',
      verbInfo: 'sleep – slept – slept',
      prompt: 'How long _______ the baby _______ (sleep)? It\'s almost noon.',
      options: ['has / been sleeping', 'is / sleeping', 'did / sleep', 'had / been sleeping'],
      correctIndex: 0,
      explanation: 'Hỏi khoảng thời gian kéo dài đến hiện tại ("How long ... It\'s almost noon") dùng Hiện tại hoàn thành tiếp diễn: Has + S + been + V-ing.'
    },
    {
      tenseId: 'present_perfect_continuous',
      group: 'present',
      verbInfo: 'read – read – read',
      prompt: 'She _______ (read) that English novel all afternoon without stopping.',
      options: ['has been reading', 'reads', 'was reading', 'had read'],
      correctIndex: 0,
      explanation: 'Dấu hiệu "all afternoon without stopping" nhấn mạnh sự liên tục tới hiện tại → "has been reading".'
    },
    {
      tenseId: 'present_perfect_continuous',
      group: 'present',
      verbInfo: 'run – ran – run',
      prompt: 'My legs hurt because I _______ (run) in the park since 6 a.m.',
      options: ['have been running', 'ran', 'am running', 'have runned'],
      correctIndex: 0,
      explanation: 'Hiện tại hoàn thành tiếp diễn: have been + V-ing ("running" gấp đôi "n") để giải thích nguyên nhân của kết quả hiện tại.'
    },

    // 5. Past Simple
    {
      tenseId: 'past_simple',
      group: 'past',
      verbInfo: 'buy – bought – bought',
      prompt: 'Yesterday, my father _______ (buy) a new laptop for my studies.',
      options: ['bought', 'buyed', 'has bought', 'was buying'],
      correctIndex: 0,
      explanation: 'Quá khứ đơn (dấu hiệu "Yesterday"). Động từ bất quy tắc "buy" → V2 là "bought" (không phải "buyed").'
    },
    {
      tenseId: 'past_simple',
      group: 'past',
      verbInfo: 'speak – spoke – spoken',
      prompt: 'Last week, I _______ (speak) to a native English teacher for the first time.',
      options: ['spoke', 'spoken', 'speaked', 'have spoken'],
      correctIndex: 0,
      explanation: 'Quá khứ đơn (dấu hiệu "Last week"): dùng V2. Quá khứ đơn V2 của "speak" là "spoke" ("spoken" là V3).'
    },
    {
      tenseId: 'past_simple',
      group: 'past',
      verbInfo: 'begin – began – begun',
      prompt: 'The English class _______ (begin) ten minutes ago.',
      options: ['began', 'begun', 'begined', 'has begun'],
      correctIndex: 0,
      explanation: 'Quá khứ đơn (dấu hiệu "ten minutes ago"): dùng V2 của "begin" là "began" ("begun" là V3).'
    },
    {
      tenseId: 'past_simple',
      group: 'past',
      verbInfo: 'catch – caught – caught',
      prompt: 'Did you _______ (catch) the early bus to the airport yesterday?',
      options: ['catch', 'caught', 'catched', 'catching'],
      correctIndex: 0,
      explanation: 'Trong câu hỏi Quá khứ đơn đã có trợ động từ "Did" thì động từ chính giữ nguyên mẫu V1 → "catch"!'
    },
    {
      tenseId: 'past_simple',
      group: 'past',
      verbInfo: 'find – found – found',
      prompt: 'She _______ (find) a rare dictionary at the second-hand bookshop in 2022.',
      options: ['found', 'founded', 'finded', 'has found'],
      correctIndex: 0,
      explanation: 'Mốc quá khứ cụ thể ("in 2022") dùng Quá khứ đơn: V2 của "find" là "found" (chú ý: "founded" là quá khứ của "found = thành lập").'
    },

    // 6. Past Continuous
    {
      tenseId: 'past_continuous',
      group: 'past',
      verbInfo: 'ring – rang – rung',
      prompt: 'I _______ (take) a shower when the telephone suddenly rang.',
      options: ['was taking', 'took', 'have taken', 'had taken'],
      correctIndex: 0,
      explanation: 'Hành động đang diễn ra ("was taking") thì hành động khác xen vào ("rang" - quá khứ đơn) → Quá khứ tiếp diễn: was/were + V-ing.'
    },
    {
      tenseId: 'past_continuous',
      group: 'past',
      verbInfo: 'draw – drew – drawn',
      prompt: 'At 8 p.m. last night, the kids _______ (draw) pictures in the living room.',
      options: ['were drawing', 'drew', 'have drawn', 'had been drawing'],
      correctIndex: 0,
      explanation: 'Giờ cụ thể trong quá khứ ("At 8 p.m. last night") dùng Quá khứ tiếp diễn: "the kids" (số nhiều) → "were drawing".'
    },
    {
      tenseId: 'past_continuous',
      group: 'past',
      verbInfo: 'make – made – made',
      prompt: 'While my mother was cooking dinner, my dad _______ (make) some fresh juice.',
      options: ['was making', 'made', 'has made', 'makes'],
      correctIndex: 0,
      explanation: 'Hai hành động xảy ra song song cùng lúc trong quá khứ (liên từ "While") đều dùng Quá khứ tiếp diễn → "was making".'
    },
    {
      tenseId: 'past_continuous',
      group: 'past',
      verbInfo: 'fly – flew – flown',
      prompt: 'This time yesterday, we _______ (fly) over the Pacific Ocean.',
      options: ['were flying', 'flew', 'had flown', 'are flying'],
      correctIndex: 0,
      explanation: 'Dấu hiệu "This time yesterday" (vào giờ này hôm qua) dùng Quá khứ tiếp diễn → "were flying".'
    },

    // 7. Past Perfect
    {
      tenseId: 'past_perfect',
      group: 'past',
      verbInfo: 'leave – left – left',
      prompt: 'By the time we arrived at the station, the train _______ (already / leave).',
      options: ['had already left', 'already left', 'has already left', 'was leaving'],
      correctIndex: 0,
      explanation: 'Quá khứ hoàn thành (dấu hiệu "By the time + quá khứ đơn"): hành động xảy ra trước một mốc quá khứ dùng had + V3 ("left").'
    },
    {
      tenseId: 'past_perfect',
      group: 'past',
      verbInfo: 'forget – forgot – forgotten',
      prompt: 'When he reached the gate, he realized he _______ (forget) his passport at home.',
      options: ['had forgotten', 'has forgotten', 'had forgot', 'forgets'],
      correctIndex: 0,
      explanation: 'Việc quên hộ chiếu xảy ra TRƯỚC lúc nhận ra ("realized") → Quá khứ hoàn thành: had + V3 ("forgotten").'
    },
    {
      tenseId: 'past_perfect',
      group: 'past',
      verbInfo: 'steal – stole – stolen',
      prompt: 'After the thief _______ (steal) the bike, he quickly disappeared into the alley.',
      options: ['had stolen', 'had stole', 'has stolen', 'was stealing'],
      correctIndex: 0,
      explanation: 'Mệnh đề sau "After" diễn tả hành động xảy ra trước trong quá khứ dùng Quá khứ hoàn thành: had + V3 ("stolen").'
    },
    {
      tenseId: 'past_perfect',
      group: 'past',
      verbInfo: 'write – wrote – written',
      prompt: 'She _______ (write) three chapters before the publisher contacted her.',
      options: ['had written', 'had wrote', 'has written', 'wrote'],
      correctIndex: 0,
      explanation: 'Quá khứ hoàn thành trước mệnh đề "before + quá khứ đơn": had + V3. V3 của "write" là "written".'
    },
    {
      tenseId: 'past_perfect',
      group: 'past',
      verbInfo: 'eat – ate – eaten',
      prompt: 'I wasn\'t hungry at the party because I _______ (already / eat) dinner.',
      options: ['had already eaten', 'have already eaten', 'already ate', 'had already ate'],
      correctIndex: 0,
      explanation: 'Nguyên nhân xảy ra trước một trạng thái quá khứ ("wasn\'t hungry") dùng Quá khứ hoàn thành: had + V3 ("eaten").'
    },

    // 8. Past Perfect Continuous
    {
      tenseId: 'past_perfect_continuous',
      group: 'past',
      verbInfo: 'stand – stood – stood',
      prompt: 'They _______ (stand) in the rain for an hour before the bus finally came.',
      options: ['had been standing', 'have been standing', 'were standing', 'stood'],
      correctIndex: 0,
      explanation: 'Quá khứ hoàn thành tiếp diễn: nhấn mạnh quá trình kéo dài ("for an hour") xảy ra liên tục trước một mốc quá khứ ("before the bus came") → had been + V-ing.'
    },
    {
      tenseId: 'past_perfect_continuous',
      group: 'past',
      verbInfo: 'teach – taught – taught',
      prompt: 'Before she retired in 2021, Ms. Hoa _______ (teach) English for thirty years.',
      options: ['had been teaching', 'has been teaching', 'was teaching', 'taught'],
      correctIndex: 0,
      explanation: 'Quá trình kéo dài 30 năm tính đến mốc quá khứ "retired in 2021" dùng Quá khứ hoàn thành tiếp diễn: had been teaching.'
    },
    {
      tenseId: 'past_perfect_continuous',
      group: 'past',
      verbInfo: 'swim – swam – swum',
      prompt: 'His hair was wet because he _______ (swim) in the river all morning.',
      options: ['had been swimming', 'has been swimming', 'swam', 'had swum'],
      correctIndex: 0,
      explanation: 'Giải thích dấu hiệu còn lại trong quá khứ ("was wet") do một hoạt động kéo dài trước đó → Quá khứ hoàn thành tiếp diễn: had been swimming.'
    },
    {
      tenseId: 'past_perfect_continuous',
      group: 'past',
      verbInfo: 'drive – drove – driven',
      prompt: 'We _______ (drive) for four hours when the car suddenly broke down.',
      options: ['had been driving', 'have been driving', 'drove', 'are driving'],
      correctIndex: 0,
      explanation: 'Hành động kéo dài 4 tiếng liên tục trước khi xe hỏng ("broke down") → Quá khứ hoàn thành tiếp diễn: had been driving.'
    },

    // 9. Future Simple
    {
      tenseId: 'future_simple',
      group: 'future',
      verbInfo: 'send – sent – sent',
      prompt: 'Don\'t worry, I promise I _______ (send) you the vocabulary file tonight.',
      options: ['will send', 'will sent', 'am sending', 'sent'],
      correctIndex: 0,
      explanation: 'Lời hứa ("promise") dùng Tương lai đơn: S + will + V1 (nguyên mẫu) → "will send" (không dùng V2 "sent" sau will).'
    },
    {
      tenseId: 'future_simple',
      group: 'future',
      verbInfo: 'become – became – become',
      prompt: 'I think artificial intelligence _______ (become) even more helpful for students soon.',
      options: ['will become', 'will became', 'became', 'has become'],
      correctIndex: 0,
      explanation: 'Dự đoán dựa trên suy nghĩ ("I think ... soon") dùng Tương lai đơn: will + V1 → "will become".'
    },
    {
      tenseId: 'future_simple',
      group: 'future',
      verbInfo: 'bring – brought – brought',
      prompt: 'Wait a second! I _______ (bring) you a glass of cold water right away.',
      options: ['will bring', 'will brought', 'brought', 'am going to brought'],
      correctIndex: 0,
      explanation: 'Quyết định tức thời ngay lúc nói dùng Tương lai đơn: will + V1 → "will bring".'
    },
    {
      tenseId: 'future_simple',
      group: 'future',
      verbInfo: 'win – won – won',
      prompt: 'If our team practices hard, we _______ (win) the English debate contest next month.',
      options: ['will win', 'won', 'will won', 'would win'],
      correctIndex: 0,
      explanation: 'Câu điều kiện loại 1 (mệnh đề If ở Hiện tại đơn) → mệnh đề chính dùng Tương lai đơn: will + V1 ("will win").'
    },

    // 10. Future Continuous
    {
      tenseId: 'future_continuous',
      group: 'future',
      verbInfo: 'sit – sat – sat',
      prompt: 'At 9 a.m. tomorrow, I _______ (sit) in the exam room taking my IELTS test.',
      options: ['will be sitting', 'will sit', 'am sitting', 'will have sat'],
      correctIndex: 0,
      explanation: 'Tương lai tiếp diễn (dấu hiệu giờ cụ thể tương lai "At 9 a.m. tomorrow"): will + be + V-ing → "will be sitting".'
    },
    {
      tenseId: 'future_continuous',
      group: 'future',
      verbInfo: 'fly – flew – flown',
      prompt: 'This time next week, they _______ (fly) to Tokyo for their vacation.',
      options: ['will be flying', 'will fly', 'will have flown', 'are flying'],
      correctIndex: 0,
      explanation: 'Dấu hiệu "This time next week" dùng Tương lai tiếp diễn: will be + V-ing → "will be flying".'
    },
    {
      tenseId: 'future_continuous',
      group: 'future',
      verbInfo: 'give – gave – given',
      prompt: 'Don\'t call him at 3 p.m. because he _______ (give) a speech to the whole school.',
      options: ['will be giving', 'will give', 'will have given', 'gave'],
      correctIndex: 0,
      explanation: 'Hành động sẽ đang diễn ra tại thời điểm 3 giờ chiều sắp tới → Tương lai tiếp diễn: will be giving.'
    },
    {
      tenseId: 'future_continuous',
      group: 'future',
      verbInfo: 'sleep – slept – slept',
      prompt: 'When you arrive at midnight, the whole family _______ (sleep) peacefully.',
      options: ['will be sleeping', 'will sleep', 'slept', 'will have slept'],
      correctIndex: 0,
      explanation: 'Hành động sẽ đang xảy ra khi một sự việc khác diễn ra ở tương lai → Tương lai tiếp diễn: will be sleeping.'
    },

    // 11. Future Perfect
    {
      tenseId: 'future_perfect',
      group: 'future',
      verbInfo: 'build – built – built',
      prompt: 'By the end of next year, the city _______ (build) three new metro stations.',
      options: ['will have built', 'will build', 'will have builded', 'will be building'],
      correctIndex: 0,
      explanation: 'Tương lai hoàn thành (dấu hiệu "By the end of next year"): will + have + V3. V3 của "build" là "built".'
    },
    {
      tenseId: 'future_perfect',
      group: 'future',
      verbInfo: 'write – wrote – written',
      prompt: 'By 5 p.m. today, she _______ (write) all five reports for her manager.',
      options: ['will have written', 'will have wrote', 'will write', 'has written'],
      correctIndex: 0,
      explanation: 'Hoàn tất trước mốc tương lai ("By 5 p.m. today") dùng Tương lai hoàn thành: will have + V3 ("written").'
    },
    {
      tenseId: 'future_perfect',
      group: 'future',
      verbInfo: 'spend – spent – spent',
      prompt: 'By the time he graduates, he _______ (spend) four unforgettable years at university.',
      options: ['will have spent', 'will spend', 'has spent', 'will have spended'],
      correctIndex: 0,
      explanation: 'Dấu hiệu "By the time + Hiện tại đơn" → mệnh đề chính dùng Tương lai hoàn thành: will have + V3 ("spent").'
    },
    {
      tenseId: 'future_perfect',
      group: 'future',
      verbInfo: 'read – read – read',
      prompt: 'By next Sunday, I _______ (read) every single page of this grammar book.',
      options: ['will have read', 'will be reading', 'will read', 'had read'],
      correctIndex: 0,
      explanation: 'Tương lai hoàn thành với "By next Sunday": will have + V3. Chú ý "read" có V1–V2–V3 viết giống nhau (phát âm V3 là /red/).'
    },

    // 12. Future Perfect Continuous
    {
      tenseId: 'future_perfect_continuous',
      group: 'future',
      verbInfo: 'teach – taught – taught',
      prompt: 'By next September, Mr. Minh _______ (teach) English here for exactly 10 years.',
      options: ['will have been teaching', 'will teach', 'will be teaching', 'has been teaching'],
      correctIndex: 0,
      explanation: 'Tương lai hoàn thành tiếp diễn (kết hợp "By + mốc tương lai" VÀ "for + khoảng thời gian"): will + have + been + V-ing.'
    },
    {
      tenseId: 'future_perfect_continuous',
      group: 'future',
      verbInfo: 'drive – drove – driven',
      prompt: 'By 6 p.m., we _______ (drive) non-stop for eight hours.',
      options: ['will have been driving', 'will have driven', 'will be driving', 'will drive'],
      correctIndex: 0,
      explanation: 'Nhấn mạnh tính liên tục ("non-stop for eight hours") tính đến một mốc tương lai ("By 6 p.m.") → will have been driving.'
    },
    {
      tenseId: 'future_perfect_continuous',
      group: 'future',
      verbInfo: 'run – ran – run',
      prompt: 'By the end of this month, Linh _______ (run) her small bakery for five years.',
      options: ['will have been running', 'will run', 'has been running', 'had been running'],
      correctIndex: 0,
      explanation: 'Mốc tương lai ("By the end of this month") + khoảng thời gian ("for five years") → Tương lai hoàn thành tiếp diễn: will have been running.'
    },
    {
      tenseId: 'future_perfect_continuous',
      group: 'future',
      verbInfo: 'sleep – slept – slept',
      prompt: 'At 7 a.m. tomorrow, you _______ (sleep) for ten hours straight!',
      options: ['will have been sleeping', 'will be sleeping', 'will sleep', 'have been sleeping'],
      correctIndex: 0,
      explanation: 'Tính đến mốc 7 giờ sáng mai đã ngủ liên tục đủ 10 tiếng → Tương lai hoàn thành tiếp diễn: will have been sleeping.'
    }
  ];

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function shuffleQuestionOptions(q) {
    const correctText = q.options[q.correctIndex];
    const unique = [];
    q.options.forEach((opt) => {
      if (opt && !unique.includes(opt)) unique.push(opt);
    });
    const shuffled = shuffle(unique);
    return Object.assign({}, q, {
      options: shuffled,
      correctIndex: shuffled.indexOf(correctText)
    });
  }

  function pickVerbDistractors(correct, candidates) {
    const out = [correct];
    candidates.forEach((c) => {
      if (c && !out.includes(c) && out.length < 4) out.push(c);
    });
    while (out.length < 4) {
      const rnd = IRREGULAR_VERBS[Math.floor(Math.random() * IRREGULAR_VERBS.length)];
      const cand = rnd[1 + (Math.floor(Math.random() * 2))];
      if (!out.includes(cand)) out.push(cand);
    }
    return out;
  }

  function buildSingleIrregularQuestion(v, askType) {
    const [v1, v2, v3, meaning, fakeReg] = v;
    const fakeEn = v1.endsWith('e') ? (v1 + 'n') : (v1 + 'en');
    const safeFakeEn = (fakeEn === v3 || fakeEn === v2) ? (v1 + 'ing') : fakeEn;

    if (askType === 0) {
      const opts = pickVerbDistractors(v2, [fakeReg, v3 !== v2 ? v3 : (v1 + 'ing'), v1 + 's', v1]);
      return shuffleQuestionOptions({
        tenseId: 'past_simple',
        group: 'irregular',
        badge: 'Bất quy tắc • Cột V2',
        verbInfo: v1 + ' – ' + v2 + ' – ' + v3 + ' (' + meaning + ')',
        prompt: 'Dạng Quá khứ đơn (cột V2) của động từ "' + v1 + '" (' + meaning + ') là gì?',
        options: opts,
        correctIndex: 0,
        explanation: 'Bảng động từ bất quy tắc: ' + v1 + ' (V1) → ' + v2 + ' (V2) → ' + v3 + ' (V3) — nghĩa: "' + meaning + '".'
      });
    }

    if (askType === 1) {
      const opts = pickVerbDistractors(v3, [v2 !== v3 ? v2 : fakeReg, fakeReg, safeFakeEn, v1]);
      return shuffleQuestionOptions({
        tenseId: 'present_perfect',
        group: 'irregular',
        badge: 'Bất quy tắc • Cột V3',
        verbInfo: v1 + ' – ' + v2 + ' – ' + v3 + ' (' + meaning + ')',
        prompt: 'Dạng Quá khứ phân từ (cột V3 — dùng cho thì Hoàn thành / Bị động) của "' + v1 + '" (' + meaning + ') là gì?',
        options: opts,
        correctIndex: 0,
        explanation: 'Bảng động từ bất quy tắc: ' + v1 + ' (V1) → ' + v2 + ' (V2) → ' + v3 + ' (V3) — dùng sau have/has/had hoặc câu bị động.'
      });
    }

    const usePerfect = Math.random() >= 0.5;
    if (usePerfect) {
      const correct = 'has ' + v3;
      const opts = pickVerbDistractors(correct, [
        'has ' + fakeReg,
        v2 !== v3 ? ('has ' + v2) : ('have ' + v3),
        'is ' + v2,
        'did ' + v3
      ]);
      return shuffleQuestionOptions({
        tenseId: 'present_perfect',
        group: 'irregular',
        badge: 'Điền động từ bất quy tắc (V3)',
        verbInfo: v1 + ' – ' + v2 + ' – ' + v3 + ' (' + meaning + ')',
        prompt: 'Chọn dạng đúng (Hiện tại hoàn thành): She _______ (' + v1 + ' — ' + meaning + ') already.',
        options: opts,
        correctIndex: 0,
        explanation: 'Hiện tại hoàn thành với "She" + "already": has + V3. Dạng V3 của "' + v1 + '" là "' + v3 + '" → "' + correct + '".'
      });
    }

    const opts = pickVerbDistractors(v2, [fakeReg, v3 !== v2 ? v3 : (v1 + 'ing'), 'has ' + v3, v1 + 's']);
    return shuffleQuestionOptions({
      tenseId: 'past_simple',
      group: 'irregular',
      badge: 'Điền động từ bất quy tắc (V2)',
      verbInfo: v1 + ' – ' + v2 + ' – ' + v3 + ' (' + meaning + ')',
      prompt: 'Chọn dạng đúng (Quá khứ đơn): Yesterday, he _______ (' + v1 + ' — ' + meaning + ') very well.',
      options: opts,
      correctIndex: 0,
      explanation: 'Quá khứ đơn ("Yesterday") dùng cột V2. Bảng bất quy tắc: ' + v1 + ' – ' + v2 + ' – ' + v3 + ' → đáp án đúng là "' + v2 + '".'
    });
  }

  function buildDynamicIrregularFormQuestions(count, subMode) {
    const mode = subMode || 'irregular_all';
    const pairs = [];
    IRREGULAR_VERBS.forEach((v) => {
      if (mode === 'irregular_v2') {
        pairs.push({ v, askType: 0 });
      } else if (mode === 'irregular_v3') {
        pairs.push({ v, askType: 1 });
      } else if (mode === 'irregular_context') {
        pairs.push({ v, askType: 2 });
      } else {
        pairs.push({ v, askType: 0 });
        pairs.push({ v, askType: 1 });
        pairs.push({ v, askType: 2 });
      }
    });

    const out = [];
    while (out.length < count && pairs.length > 0) {
      const batch = shuffle(pairs);
      for (let i = 0; i < batch.length && out.length < count; i++) {
        out.push(buildSingleIrregularQuestion(batch[i].v, batch[i].askType));
      }
    }
    return out;
  }

  const DOUBLE_CONSONANT_ING = new Set(['swim', 'run', 'sit', 'cut', 'get', 'put', 'hit', 'win', 'begin', 'dig', 'set', 'shut', 'split', 'quit', 'forget']);

  function toThirdPersonS(v1) {
    if (v1 === 'have') return 'has';
    if (v1 === 'be') return 'is';
    if (v1 === 'go' || v1 === 'do') return v1 + 'es';
    if (/(?:ch|sh|s|x|z|o)$/.test(v1)) return v1 + 'es';
    if (/[^aeiou]y$/.test(v1)) return v1.slice(0, -1) + 'ies';
    return v1 + 's';
  }

  function toIngForm(v1) {
    if (v1 === 'lie') return 'lying';
    if (DOUBLE_CONSONANT_ING.has(v1)) return v1 + v1.slice(-1) + 'ing';
    if (v1.endsWith('e') && !v1.endsWith('ee') && v1 !== 'be') return v1.slice(0, -1) + 'ing';
    return v1 + 'ing';
  }

  function buildSingleTenseVerbDrill(tenseId, v) {
    const [v1, v2, v3, meaning, fakeReg] = v;
    const vs = toThirdPersonS(v1);
    const ving = toIngForm(v1);
    const t = getTenseById(tenseId);
    const badge = t ? (t.nameVi + ' (' + t.nameEn + ')') : '12 Thì';
    const verbInfo = v1 + ' – ' + v2 + ' – ' + v3 + ' (' + meaning + ')';

    const specs = {
      present_simple: {
        correct: vs,
        distractors: [v1, ving, v2],
        prompt: 'Chia động từ "' + v1 + '" (' + meaning + ') ở thì Hiện tại đơn với chủ ngữ "She" (dấu hiệu "every day"):',
        explanation: 'Hiện tại đơn với chủ ngữ số ít "She": thêm -s/-es → "' + vs + '".'
      },
      present_continuous: {
        correct: 'is ' + ving,
        distractors: [vs, 'are ' + ving, 'was ' + ving],
        prompt: 'Chia động từ "' + v1 + '" (' + meaning + ') ở thì Hiện tại tiếp diễn với "He" (dấu hiệu "right now"):',
        explanation: 'Hiện tại tiếp diễn với "He": is + V-ing → "is ' + ving + '".'
      },
      present_perfect: {
        correct: 'has ' + v3,
        distractors: ['has ' + fakeReg, v2 !== v3 ? ('has ' + v2) : ('have ' + v3), 'had ' + v3],
        prompt: 'Chia động từ "' + v1 + '" (' + meaning + ') ở thì Hiện tại hoàn thành với "She" (dấu hiệu "recently / already"):',
        explanation: 'Hiện tại hoàn thành với "She": has + V3 ("' + v3 + '") → "has ' + v3 + '".'
      },
      present_perfect_continuous: {
        correct: 'has been ' + ving,
        distractors: ['has ' + ving, 'have been ' + ving, 'had been ' + ving],
        prompt: 'Chia động từ "' + v1 + '" (' + meaning + ') ở thì Hiện tại hoàn thành tiếp diễn với "He" (dấu hiệu "for 2 hours"):',
        explanation: 'Hiện tại hoàn thành tiếp diễn: He + has + been + V-ing → "has been ' + ving + '".'
      },
      past_simple: {
        correct: v2,
        distractors: [fakeReg, v3 !== v2 ? v3 : vs, 'has ' + v3],
        prompt: 'Chia động từ "' + v1 + '" (' + meaning + ') ở thì Quá khứ đơn (dấu hiệu "yesterday / last week"):',
        explanation: 'Quá khứ đơn dùng cột V2: ' + v1 + ' → "' + v2 + '".'
      },
      past_continuous: {
        correct: 'was ' + ving,
        distractors: ['were ' + ving, 'is ' + ving, v2],
        prompt: 'Chia động từ "' + v1 + '" (' + meaning + ') ở thì Quá khứ tiếp diễn với "She" (dấu hiệu "at 8 p.m. yesterday"):',
        explanation: 'Quá khứ tiếp diễn với "She": was + V-ing → "was ' + ving + '".'
      },
      past_perfect: {
        correct: 'had ' + v3,
        distractors: ['has ' + v3, 'had ' + fakeReg, v2 !== v3 ? ('had ' + v2) : ('have ' + v3)],
        prompt: 'Chia động từ "' + v1 + '" (' + meaning + ') ở thì Quá khứ hoàn thành (dấu hiệu "before + quá khứ đơn"):',
        explanation: 'Quá khứ hoàn thành: S + had + V3 ("' + v3 + '") → "had ' + v3 + '".'
      },
      past_perfect_continuous: {
        correct: 'had been ' + ving,
        distractors: ['has been ' + ving, 'was ' + ving, 'had ' + ving],
        prompt: 'Chia động từ "' + v1 + '" (' + meaning + ') ở thì Quá khứ hoàn thành tiếp diễn (dấu hiệu "for 2 hours before..."):',
        explanation: 'Quá khứ hoàn thành tiếp diễn: S + had + been + V-ing → "had been ' + ving + '".'
      },
      future_simple: {
        correct: 'will ' + v1,
        distractors: ['will ' + v2, 'will ' + ving, 'will ' + vs],
        prompt: 'Chia động từ "' + v1 + '" (' + meaning + ') ở thì Tương lai đơn (dấu hiệu "tomorrow / promise"):',
        explanation: 'Tương lai đơn: S + will + V1 nguyên mẫu → "will ' + v1 + '".'
      },
      future_continuous: {
        correct: 'will be ' + ving,
        distractors: ['will ' + ving, 'will be ' + v1, 'is ' + ving],
        prompt: 'Chia động từ "' + v1 + '" (' + meaning + ') ở thì Tương lai tiếp diễn (dấu hiệu "at 9 a.m. tomorrow"):',
        explanation: 'Tương lai tiếp diễn: S + will + be + V-ing → "will be ' + ving + '".'
      },
      future_perfect: {
        correct: 'will have ' + v3,
        distractors: ['will have ' + fakeReg, v2 !== v3 ? ('will have ' + v2) : ('will ' + v3), 'had ' + v3],
        prompt: 'Chia động từ "' + v1 + '" (' + meaning + ') ở thì Tương lai hoàn thành (dấu hiệu "By next month"):',
        explanation: 'Tương lai hoàn thành: S + will + have + V3 ("' + v3 + '") → "will have ' + v3 + '".'
      },
      future_perfect_continuous: {
        correct: 'will have been ' + ving,
        distractors: ['will have ' + ving, 'will be ' + ving, 'has been ' + ving],
        prompt: 'Chia động từ "' + v1 + '" (' + meaning + ') ở thì Tương lai hoàn thành tiếp diễn (dấu hiệu "By 6 p.m. ... for 5 hours"):',
        explanation: 'Tương lai hoàn thành tiếp diễn: S + will + have + been + V-ing → "will have been ' + ving + '".'
      }
    };

    const spec = specs[tenseId] || specs.present_simple;
    return shuffleQuestionOptions({
      tenseId,
      group: t ? t.group : 'present',
      badge,
      verbInfo,
      prompt: spec.prompt,
      options: pickVerbDistractors(spec.correct, spec.distractors),
      correctIndex: 0,
      explanation: spec.explanation
    });
  }

  function buildDynamicTenseDrills(tenseIds, needed) {
    if (needed <= 0 || !tenseIds.length) return [];
    const verbs = shuffle(IRREGULAR_VERBS);
    const out = [];
    for (let i = 0; i < needed; i++) {
      const tid = tenseIds[i % tenseIds.length];
      const verb = verbs[i % verbs.length];
      out.push(buildSingleTenseVerbDrill(tid, verb));
    }
    return out;
  }

  function getTenseById(id) {
    return TENSES.find((t) => t.id === id) || null;
  }

  function buildGrammarQuizPool(options) {
    const opts = options || {};
    const topic = opts.topic || 'tenses_all';
    const count = parseInt(opts.count, 10) || 10;

    let pool = [];

    if (topic === 'irregular_all' || topic === 'irregular_v2' || topic === 'irregular_v3' || topic === 'irregular_context' || topic === 'irregular_forms') {
      return shuffle(buildDynamicIrregularFormQuestions(count, topic === 'irregular_forms' ? 'irregular_all' : topic)).slice(0, count);
    }

    const singleTense = getTenseById(topic);
    if (singleTense) {
      const curated = TENSE_QUESTIONS.filter((q) => q.tenseId === topic).map((q) =>
        shuffleQuestionOptions(Object.assign({}, q, {
          badge: singleTense.nameVi + ' (' + singleTense.nameEn + ')'
        }))
      );
      const extraNeeded = Math.max(0, count - curated.length);
      pool = curated.concat(buildDynamicTenseDrills([topic], extraNeeded));
      return shuffle(pool).slice(0, Math.min(count, pool.length));
    }

    if (topic === 'present' || topic === 'past' || topic === 'future') {
      const curated = TENSE_QUESTIONS.filter((q) => q.group === topic).map((q) => {
        const t = getTenseById(q.tenseId);
        return shuffleQuestionOptions(Object.assign({}, q, {
          badge: t ? (t.nameVi + ' (' + t.nameEn + ')') : '12 Thì'
        }));
      });
      const groupTenseIds = TENSES.filter((t) => t.group === topic).map((t) => t.id);
      const extraNeeded = Math.max(0, count - curated.length);
      pool = curated.concat(buildDynamicTenseDrills(groupTenseIds, extraNeeded));
      return shuffle(pool).slice(0, Math.min(count, pool.length));
    }

    const curatedAll = TENSE_QUESTIONS.map((q) => {
      const t = getTenseById(q.tenseId);
      return shuffleQuestionOptions(Object.assign({}, q, {
        badge: t ? (t.nameVi + ' (' + t.nameEn + ')') : '12 Thì'
      }));
    });
    const allTenseIds = TENSES.map((t) => t.id);
    const extraNeeded = Math.max(0, count - curatedAll.length);
    pool = curatedAll.concat(buildDynamicTenseDrills(allTenseIds, extraNeeded));
    return shuffle(pool).slice(0, Math.min(count, pool.length));
  }

  global.VocabGrammar = {
    TENSES,
    IRREGULAR_VERBS,
    getTenseById,
    buildGrammarQuizPool
  };
})(window);
