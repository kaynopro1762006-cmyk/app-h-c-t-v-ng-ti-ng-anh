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
        { tag: '+', label: 'V thường', text: 'S + V1 (I/số nhiều) / V(s/es) (số ít) + O' },
        { tag: '-', label: 'V thường', text: 'S + do / does + not + V1 + O' },
        { tag: '?', label: 'V thường', text: 'Do / Does + S + V1 + O?' },
        { tag: 'Be', label: 'To be', text: '(+) S + am (I) / is (số ít) / are (số nhiều) · (-) am/is/are not · (?) Am/Is/Are + S...?' }
      ],
      usage: [
        'Diễn tả thói quen, hành động lặp đi lặp lại thường xuyên.',
        'Diễn tả sự thật hiển nhiên, chân lý, quy luật tự nhiên.',
        'Diễn tả lịch trình, thời gian biểu cố định, thông báo (tàu, xe, máy bay, lớp học).',
        'Diễn tả nghề nghiệp, sở thích, nguồn gốc, bình phẩm.'
      ],
      signals: 'always, constantly, usually, often, frequently, sometimes, occasionally, rarely, seldom, hardly, never, ever, every day/week/month, once/twice a week',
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
        'Sự việc mang tính tạm thời xung quanh hiện tại hoặc sự thay đổi của thói quen.',
        'Kế hoạch chắc chắn trong tương lai gần đã được sắp xếp từ trước.',
        'Sự ca thán, phàn nàn về thói quen gây khó chịu (dùng với always / constantly).'
      ],
      signals: 'now, right now, at the moment, at present, currently, Look!, Listen!, Hear!, Keep silent!',
      example: 'Look! The children are playing in the yard.'
    },
    {
      id: 'present_perfect',
      group: 'present',
      nameVi: 'Hiện tại hoàn thành',
      nameEn: 'Present Perfect',
      formula: '(+) S + have/has + V3/ed | (-) S + have/has + not + V3/ed | (?) Have/Has + S + V3/ed?',
      forms: [
        { tag: '+', text: 'S + have (I/số nhiều) / has (số ít) + V3 / V-ed + O' },
        { tag: '-', text: 'S + have / has + not + V3 / V-ed + O' },
        { tag: '?', text: 'Have / Has + S + V3 / V-ed + O?' }
      ],
      usage: [
        'Hành động bắt đầu trong quá khứ, kéo dài đến hiện tại (và vẫn có khả năng tiếp diễn trong tương lai).',
        'Hành động đã xảy ra trong quá khứ không rõ thời điểm, hoặc để lại dấu hiệu/hậu quả ở hiện tại.',
        'Hành động lặp đi lặp lại nhiều lần trong quá khứ (twice, three times, several times...).',
        'Kinh nghiệm, trải nghiệm tính đến nay (ever, never, before, This is the first time...) hoặc hành động vừa mới xảy ra (just, recently).'
      ],
      signals: 'already, just, yet, ever, never, since + mốc TG, for + khoảng TG, recently, lately, so far, before (cuối câu), up to now / up to present / until now',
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
        'Nhấn mạnh khoảng thời gian liên tục của hành động bắt đầu trong quá khứ, kéo dài đến hiện tại (và có thể tiếp diễn trong tương lai).',
        'Hành động vừa mới kết thúc nhưng để lại dấu hiệu/kết quả rõ rệt ở hiện tại.'
      ],
      signals: 'for + khoảng TG, since + mốc TG, all day/morning/week, almost every day this week, in the past year, how long, lately',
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
        { tag: 'Be', label: 'To be', text: '(+) S + was (I/số ít) / were (số nhiều) · (-) was/were not · (?) Was/Were + S...?' }
      ],
      usage: [
        'Hành động đã xảy ra và chấm dứt hoàn toàn trong quá khứ, không còn liên quan tới hiện tại.',
        'Chuỗi hành động xảy ra nối tiếp nhau trong quá khứ (kể lại sự việc).',
        'Hồi ức, kỉ niệm, hoặc thói quen/trạng thái trong quá khứ (nay không còn nữa).'
      ],
      signals: 'yesterday, last night/week/month/year, ... ago, in + mốc quá khứ (in 2000, in 2020), in the past, the day before',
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
        'Hành động đang diễn ra tại một thời điểm xác định trong quá khứ.',
        'Hành động đang diễn ra (chia QKTD) thì có hành động khác xen vào (chia QKĐ — when).',
        'Hai hay nhiều hành động xảy ra song song cùng lúc trong quá khứ (while).'
      ],
      signals: 'giờ + trạng từ quá khứ (at 8 p.m. yesterday), at this/that time + trạng từ quá khứ (at this time last week), while, when',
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
        'Hành động đã xảy ra và hoàn thành trước một hành động khác trong quá khứ.',
        'Hành động đã hoàn thành trước một mốc thời gian xác định trong quá khứ.',
        'Dùng trong câu điều kiện loại 3, câu ước quá khứ và cấu trúc đảo ngữ Hardly + had + S + V3 + when + QKĐ.'
      ],
      signals: 'before / by the time (trước chia QKHT, sau chia QKĐ), after (trước chia QKĐ, sau chia QKHT), by + mốc quá khứ, until then, already, as soon as',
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
        'Nhấn mạnh khoảng thời gian liên tục của hành động đã xảy ra và kết thúc trước một mốc/hành động quá khứ khác.',
        'Giải thích nguyên nhân của một tình trạng hoặc kết quả còn thấy trong quá khứ.'
      ],
      signals: 'until then, prior to that time, for + khoảng TG + before/when + QKĐ, all morning/day (trong ngữ cảnh quá khứ)',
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
        { tag: 'Lưu ý', text: 'Tương lai gần (dự định đã có kế hoạch / dự đoán có căn cứ rõ rệt): S + am/is/are + going to + V1' }
      ],
      usage: [
        'Diễn tả hành động sẽ xảy ra trong tương lai hoặc quyết định tức thời ngay tại lúc nói.',
        'Dự đoán không có căn cứ chắc chắn (thường đi với think, believe, hope, suppose, probably).',
        'Lời hứa, lời đề nghị, yêu cầu hoặc cảnh báo (khác với be going to: đã lên kế hoạch trước hoặc có dẫn chứng trước mắt).'
      ],
      signals: 'tomorrow, next week/month/year, soon, tonight, in + khoảng TG (in an hour...), I think/promise/hope, probably',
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
        'Hành động đang diễn ra vào một thời điểm cụ thể trong tương lai.',
        'Hành động sẽ đang diễn ra trong tương lai (chia TLTD) thì có hành động khác xen vào (mệnh đề when/trạng ngữ chia Hiện tại đơn).'
      ],
      signals: 'giờ + trạng từ tương lai (at 3 p.m. tomorrow), at this/that time + trạng từ tương lai (at this time next week), when + HTĐ',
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
        'Hành động sẽ được hoàn thành trước một mốc thời gian xác định trong tương lai.',
        'Hành động sẽ được hoàn thành trước khi một hành động khác xảy đến trong tương lai (by the time / before + HTĐ).'
      ],
      signals: 'by + mốc tương lai (by next year, by 5 p.m., by the end of...), by then, by the time + HTĐ, before + mốc tương lai / HTĐ',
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
        'Nhấn mạnh khoảng thời gian liên tục của hành động sẽ đang xảy ra và tính đến/kết thúc trước một mốc hoặc hành động tương lai khác.',
        'Hành động bắt đầu trước và vẫn tiếp diễn tại mốc tương lai đó.'
      ],
      signals: 'by + mốc tương lai ... for + khoảng thời gian, by the time + HTĐ ... for + khoảng thời gian',
      example: 'By December, they will have been working here for ten years.'
    }
  ];

  // Format: [v1, v2, v3, meaningVi, fakeReg, tier ('common' | 'rare')]
  // Uses the complete 360+ irregular verbs dataset from irregular_verbs_360.js when loaded
  const FALLBACK_IRREGULAR_VERBS = [
    ['go', 'went', 'gone', 'đi', 'goed', 'common'],
    ['eat', 'ate', 'eaten', 'ăn', 'eated', 'common'],
    ['write', 'wrote', 'written', 'viết', 'writed', 'common'],
    ['take', 'took', 'taken', 'lấy, cầm, đưa', 'taked', 'common'],
    ['give', 'gave', 'given', 'cho, tặng', 'gived', 'common'],
    ['see', 'saw', 'seen', 'nhìn thấy', 'seed', 'common'],
    ['come', 'came', 'come', 'đến', 'comed', 'common'],
    ['become', 'became', 'become', 'trở thành', 'becomed', 'common'],
    ['begin', 'began', 'begun', 'bắt đầu', 'begined', 'common'],
    ['break', 'broke', 'broken', 'làm vỡ, gãy', 'breaked', 'common'],
    ['bring', 'brought', 'brought', 'mang lại', 'bringed', 'common'],
    ['build', 'built', 'built', 'xây dựng', 'builded', 'common'],
    ['buy', 'bought', 'bought', 'mua', 'buyed', 'common'],
    ['catch', 'caught', 'caught', 'bắt, chụp lấy', 'catched', 'common'],
    ['choose', 'chose', 'chosen', 'chọn lựa', 'choosed', 'common'],
    ['do', 'did', 'done', 'làm', 'doed', 'common'],
    ['draw', 'drew', 'drawn', 'vẽ, kéo', 'drawed', 'common'],
    ['drink', 'drank', 'drunk', 'uống', 'drinked', 'common'],
    ['drive', 'drove', 'driven', 'lái xe', 'drived', 'common'],
    ['fall', 'fell', 'fallen', 'ngã, rơi', 'falled', 'common'],
    ['feel', 'felt', 'felt', 'cảm thấy', 'feeled', 'common'],
    ['find', 'found', 'found', 'tìm thấy', 'finded', 'common'],
    ['fly', 'flew', 'flown', 'bay', 'flied', 'common'],
    ['forget', 'forgot', 'forgotten', 'quên', 'forgetted', 'common'],
    ['forgive', 'forgave', 'forgiven', 'tha thứ', 'forgived', 'common'],
    ['freeze', 'froze', 'frozen', 'đóng băng', 'freezed', 'common'],
    ['get', 'got', 'got / gotten', 'nhận được, trở nên', 'getted', 'common'],
    ['grow', 'grew', 'grown', 'lớn lên, trồng', 'growed', 'common'],
    ['have', 'had', 'had', 'có', 'haved', 'common'],
    ['hear', 'heard', 'heard', 'nghe thấy', 'heared', 'common'],
    ['hide', 'hid', 'hidden', 'giấu, trốn', 'hided', 'common'],
    ['hold', 'held', 'held', 'cầm, nắm, tổ chức', 'holded', 'common'],
    ['keep', 'kept', 'kept', 'giữ', 'keeped', 'common'],
    ['know', 'knew', 'known', 'biết', 'knowed', 'common'],
    ['lead', 'led', 'led', 'dẫn dắt', 'leaded', 'common'],
    ['leave', 'left', 'left', 'rời đi, để lại', 'leaved', 'common'],
    ['lend', 'lent', 'lent', 'cho mượn', 'lended', 'common'],
    ['lose', 'lost', 'lost', 'làm mất, thua', 'losed', 'common'],
    ['make', 'made', 'made', 'làm, chế tạo', 'maked', 'common'],
    ['mean', 'meant', 'meant', 'có nghĩa là', 'meaned', 'common'],
    ['meet', 'met', 'met', 'gặp gỡ', 'meeted', 'common'],
    ['pay', 'paid', 'paid', 'trả tiền', 'payed', 'common'],
    ['put', 'put', 'put', 'đặt, để', 'putted', 'common'],
    ['read', 'read', 'read', 'đọc', 'readed', 'common'],
    ['ride', 'rode', 'ridden', 'cưỡi, đi xe đạp/máy', 'rided', 'common'],
    ['ring', 'rang', 'rung', 'rung chuông', 'ringed', 'common'],
    ['rise', 'rose', 'risen', 'mọc lên, tăng lên', 'rised', 'common'],
    ['run', 'ran', 'run', 'chạy', 'runned', 'common'],
    ['say', 'said', 'said', 'nói', 'sayed', 'common'],
    ['sell', 'sold', 'sold', 'bán', 'selled', 'common'],
    ['send', 'sent', 'sent', 'gửi', 'sended', 'common'],
    ['shake', 'shook', 'shaken', 'lắc, rung', 'shaked', 'common'],
    ['shine', 'shone', 'shone', 'chiếu sáng', 'shined', 'common'],
    ['show', 'showed', 'shown / showed', 'cho xem, thể hiện', 'showen', 'common'],
    ['sing', 'sang', 'sung', 'hát', 'singed', 'common'],
    ['sink', 'sank', 'sunk', 'chìm', 'sinked', 'common'],
    ['sit', 'sat', 'sat', 'ngồi', 'sitted', 'common'],
    ['sleep', 'slept', 'slept', 'ngủ', 'sleeped', 'common'],
    ['speak', 'spoke', 'spoken', 'nói (ngôn ngữ)', 'speaked', 'common'],
    ['spend', 'spent', 'spent', 'tiêu, dành thời gian', 'spended', 'common'],
    ['stand', 'stood', 'stood', 'đứng', 'standed', 'common'],
    ['steal', 'stole', 'stolen', 'ăn cắp', 'stealed', 'common'],
    ['swim', 'swam', 'swum', 'bơi', 'swimmed', 'common'],
    ['teach', 'taught', 'taught', 'dạy học', 'teached', 'common'],
    ['tear', 'tore', 'torn', 'xé rách', 'teared', 'common'],
    ['tell', 'told', 'told', 'kể, bảo', 'telled', 'common'],
    ['think', 'thought', 'thought', 'suy nghĩ', 'thinked', 'common'],
    ['throw', 'threw', 'thrown', 'ném', 'throwed', 'common'],
    ['understand', 'understood', 'understood', 'hiểu', 'understanded', 'common'],
    ['wake', 'woke', 'woken', 'thức dậy', 'waked', 'common'],
    ['wear', 'wore', 'worn', 'mặc, đeo', 'weared', 'common'],
    ['win', 'won', 'won', 'chiến thắng', 'winned', 'common'],
    ['bite', 'bit', 'bitten', 'cắn', 'bited', 'common'],
    ['blow', 'blew', 'blown', 'thổi', 'blowed', 'common'],
    ['cut', 'cut', 'cut', 'cắt', 'cutted', 'common'],
    ['feed', 'fed', 'fed', 'cho ăn', 'feeded', 'common'],
    ['fight', 'fought', 'fought', 'chiến đấu', 'fighted', 'common'],
    ['hit', 'hit', 'hit', 'đánh, trúng', 'hitted', 'common'],
    ['hurt', 'hurt', 'hurt', 'làm đau', 'hurted', 'common'],
    ['lie', 'lay', 'lain', 'nằm xuống', 'lied', 'common'],
    ['lay', 'laid', 'laid', 'đặt xuống, đẻ trứng', 'layed', 'common'],
    ['sweep', 'swept', 'swept', 'quét dọn', 'sweeped', 'common']
  ];

  const IRREGULAR_VERBS =
    global.VocabIrregular360 && Array.isArray(global.VocabIrregular360.LIST) && global.VocabIrregular360.LIST.length
      ? global.VocabIrregular360.LIST
      : FALLBACK_IRREGULAR_VERBS;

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
    },

    // ==================== EXPANDED CURATED 12-TENSE BANK (120 TOTAL — 10 PER TENSE) ====================
    // 1. Present Simple (extra 5 → 10 total)
    {
      tenseId: 'present_simple',
      group: 'present',
      verbInfo: '',
      prompt: 'Water _______ (boil) at 100 degrees Celsius under normal atmospheric pressure.',
      options: ['boils', 'is boiling', 'boiled', 'has boiled'],
      correctIndex: 0,
      explanation: 'Quy luật khoa học, sự thật hiển nhiên luôn dùng Hiện tại đơn: "Water" (danh từ không đếm được) → "boils".'
    },
    {
      tenseId: 'present_simple',
      group: 'present',
      verbInfo: '',
      prompt: '_______ your parents _______ (live) in Ho Chi Minh City or Da Nang?',
      options: ['Do / live', 'Does / live', 'Are / live', 'Did / live'],
      correctIndex: 0,
      explanation: 'Câu hỏi Hiện tại đơn với chủ ngữ số nhiều "your parents": Do + S + V1 → "Do / live".'
    },
    {
      tenseId: 'present_simple',
      group: 'present',
      verbInfo: 'be – was/were – been',
      prompt: 'The library _______ (be) always very quiet on Sunday mornings.',
      options: ['is', 'are', 'was', 'has been'],
      correctIndex: 0,
      explanation: 'Hiện tại đơn với động từ To be (dấu hiệu "always"): chủ ngữ số ít "The library" → "is".'
    },
    {
      tenseId: 'present_simple',
      group: 'present',
      verbInfo: '',
      prompt: 'My colleagues _______ (not / work) on Saturdays unless there is an urgent deadline.',
      options: ['don\'t work', 'doesn\'t work', 'aren\'t working', 'didn\'t work'],
      correctIndex: 0,
      explanation: 'Phủ định Hiện tại đơn với chủ ngữ số nhiều "My colleagues": don\'t + V1 → "don\'t work".'
    },
    {
      tenseId: 'present_simple',
      group: 'present',
      verbInfo: 'have – had – had',
      prompt: 'How often _______ Nam _______ (have) English speaking lessons every week?',
      options: ['does / have', 'do / have', 'does / has', 'is / having'],
      correctIndex: 0,
      explanation: 'Câu hỏi Hiện tại đơn ("How often ... every week") với "Nam" (số ít): Does + S + V1 nguyên mẫu → "does / have" (không dùng "has" sau does).'
    },

    // 2. Present Continuous (extra 6 → 10 total)
    {
      tenseId: 'present_continuous',
      group: 'present',
      verbInfo: '',
      prompt: 'Listen! Someone _______ (knock) on the front door.',
      options: ['is knocking', 'knocks', 'knocked', 'has knocked'],
      correctIndex: 0,
      explanation: 'Dấu hiệu "Listen!" chỉ hành động đang diễn ra ngay lúc nói → Hiện tại tiếp diễn: "Someone" (số ít) → "is knocking".'
    },
    {
      tenseId: 'present_continuous',
      group: 'present',
      verbInfo: 'take – took – taken',
      prompt: 'Please don\'t make noise; my sister _______ (take) an online exam right now.',
      options: ['is taking', 'takes', 'took', 'has taken'],
      correctIndex: 0,
      explanation: 'Hành động đang diễn ra ngay hiện tại ("right now", "don\'t make noise") → Hiện tại tiếp diễn: "is taking".'
    },
    {
      tenseId: 'present_continuous',
      group: 'present',
      verbInfo: '',
      prompt: 'We _______ (not / watch) TV at the moment; we are preparing for tomorrow\'s meeting.',
      options: ['aren\'t watching', 'don\'t watch', 'weren\'t watching', 'haven\'t watched'],
      correctIndex: 0,
      explanation: 'Phủ định Hiện tại tiếp diễn (dấu hiệu "at the moment"): S + am/is/are + not + V-ing → "aren\'t watching".'
    },
    {
      tenseId: 'present_continuous',
      group: 'present',
      verbInfo: 'meet – met – met',
      prompt: 'I _______ (meet) my dentist at 4 p.m. this afternoon; I booked the appointment last week.',
      options: ['am meeting', 'meet', 'met', 'have met'],
      correctIndex: 0,
      explanation: 'Kế hoạch tương lai gần đã được sắp xếp, đặt lịch trước ("booked the appointment") dùng Hiện tại tiếp diễn → "am meeting".'
    },
    {
      tenseId: 'present_continuous',
      group: 'present',
      verbInfo: 'lose – lost – lost',
      prompt: 'He is so careless! He _______ (always / lose) his house keys.',
      options: ['is always losing', 'always lost', 'has always lost', 'was always losing'],
      correctIndex: 0,
      explanation: 'Diễn tả sự phàn nàn về thói quen gây khó chịu ở hiện tại dùng Hiện tại tiếp diễn với "always": is always losing.'
    },
    {
      tenseId: 'present_continuous',
      group: 'present',
      verbInfo: '',
      prompt: 'Currently, our company _______ (develop) a new mobile app for English learners.',
      options: ['is developing', 'develops', 'developed', 'will have developed'],
      correctIndex: 0,
      explanation: 'Dấu hiệu "Currently" (hiện nay, đang trong giai đoạn này) dùng Hiện tại tiếp diễn → "is developing".'
    },

    // 3. Present Perfect (extra 5 → 10 total)
    {
      tenseId: 'present_perfect',
      group: 'present',
      verbInfo: '',
      prompt: 'She _______ (not / finish) her science assignment yet.',
      options: ['hasn\'t finished', 'didn\'t finish', 'isn\'t finishing', 'hadn\'t finished'],
      correctIndex: 0,
      explanation: 'Phủ định với "yet" ở cuối câu dùng Hiện tại hoàn thành: S + haven\'t/hasn\'t + V3/ed → "hasn\'t finished".'
    },
    {
      tenseId: 'present_perfect',
      group: 'present',
      verbInfo: 'be – was/were – been',
      prompt: 'This is the first time I _______ (be) to Hoi An Ancient Town.',
      options: ['have been', 'am', 'was', 'had been'],
      correctIndex: 0,
      explanation: 'Cấu trúc "This is the first/second time + S + have/has + V3" dùng Hiện tại hoàn thành → "have been".'
    },
    {
      tenseId: 'present_perfect',
      group: 'present',
      verbInfo: '',
      prompt: 'So far this week, our team _______ (receive) more than fifty positive reviews.',
      options: ['has received', 'received', 'is receiving', 'had received'],
      correctIndex: 0,
      explanation: 'Dấu hiệu "So far" (tính đến thời điểm hiện tại) dùng Hiện tại hoàn thành: "our team" (số ít) → "has received".'
    },
    {
      tenseId: 'present_perfect',
      group: 'present',
      verbInfo: 'go – went – gone',
      prompt: 'Mr. Minh isn\'t at his desk; he _______ (just / go) out for lunch.',
      options: ['has just gone', 'just went', 'has just went', 'is just going'],
      correctIndex: 0,
      explanation: 'Hành động vừa mới xảy ra ("just") và để lại kết quả hiện tại ("isn\'t at his desk") → Hiện tại hoàn thành: has just gone (V3 của go là gone).'
    },
    {
      tenseId: 'present_perfect',
      group: 'present',
      verbInfo: '',
      prompt: 'My uncle _______ (live) in Melbourne for nearly twelve years, and he still loves it there.',
      options: ['has lived', 'lived', 'is living', 'had lived'],
      correctIndex: 0,
      explanation: 'Hành động bắt đầu trong quá khứ kéo dài tới hiện tại ("for nearly twelve years", "still loves it") → Hiện tại hoàn thành: "has lived".'
    },

    // 4. Present Perfect Continuous (extra 6 → 10 total)
    {
      tenseId: 'present_perfect_continuous',
      group: 'present',
      verbInfo: '',
      prompt: 'The ground is completely wet because it _______ (rain) heavily since early morning.',
      options: ['has been raining', 'rained', 'is raining', 'had been raining'],
      correctIndex: 0,
      explanation: 'Kết quả rõ rệt ở hiện tại ("is completely wet") + hành động liên tục ("since early morning") → Hiện tại hoàn thành tiếp diễn: "has been raining".'
    },
    {
      tenseId: 'present_perfect_continuous',
      group: 'present',
      verbInfo: '',
      prompt: 'Why are your clothes covered in paint? — I _______ (paint) the living room all morning.',
      options: ['have been painting', 'painted', 'am painting', 'had painted'],
      correctIndex: 0,
      explanation: 'Giải thích dấu vết hiện tại ("covered in paint") từ hoạt động kéo dài ("all morning") → Hiện tại hoàn thành tiếp diễn: "have been painting".'
    },
    {
      tenseId: 'present_perfect_continuous',
      group: 'present',
      verbInfo: '',
      prompt: 'They _______ (wait) for the airport shuttle bus for over forty minutes now.',
      options: ['have been waiting', 'waited', 'are waiting', 'had been waiting'],
      correctIndex: 0,
      explanation: 'Hành động bắt đầu trước và vẫn đang tiếp diễn đến hiện tại ("for over forty minutes now") → "have been waiting".'
    },
    {
      tenseId: 'present_perfect_continuous',
      group: 'present',
      verbInfo: '',
      prompt: 'Lately, Mai _______ (practice) IELTS speaking every single evening.',
      options: ['has been practicing', 'practiced', 'had been practicing', 'will be practicing'],
      correctIndex: 0,
      explanation: 'Dấu hiệu "Lately" nhấn mạnh quá trình luyện tập lặp đi lặp lại gần đây → Hiện tại hoàn thành tiếp diễn: "has been practicing".'
    },
    {
      tenseId: 'present_perfect_continuous',
      group: 'present',
      verbInfo: '',
      prompt: 'My eyes feel sore because I _______ (stare) at the computer screen since 8 a.m.',
      options: ['have been staring', 'stared', 'am staring', 'had been staring'],
      correctIndex: 0,
      explanation: 'Trạng thái hiện tại ("feel sore") + hành động liên tục từ 8 giờ sáng ("since 8 a.m.") → "have been staring".'
    },
    {
      tenseId: 'present_perfect_continuous',
      group: 'present',
      verbInfo: '',
      prompt: 'How long _______ you _______ (learn) Japanese at this language center?',
      options: ['have / been learning', 'are / learning', 'did / learn', 'had / been learning'],
      correctIndex: 0,
      explanation: 'Hỏi khoảng thời gian liên tục đến nay ("How long") → Hiện tại hoàn thành tiếp diễn: Have + S + been + V-ing.'
    },

    // 5. Past Simple (extra 5 → 10 total)
    {
      tenseId: 'past_simple',
      group: 'past',
      verbInfo: 'be – was/were – been',
      prompt: 'We _______ (be) very excited about the school trip to Hue last summer.',
      options: ['were', 'was', 'are', 'have been'],
      correctIndex: 0,
      explanation: 'Quá khứ đơn với To be (dấu hiệu "last summer"): chủ ngữ số nhiều "We" → "were".'
    },
    {
      tenseId: 'past_simple',
      group: 'past',
      verbInfo: 'go – went – gone',
      prompt: 'She _______ (not / go) to the concert last night because she had a fever.',
      options: ['didn\'t go', 'didn\'t went', 'wasn\'t go', 'hasn\'t gone'],
      correctIndex: 0,
      explanation: 'Phủ định Quá khứ đơn ("last night"): S + didn\'t + V1 nguyên mẫu → "didn\'t go" (không dùng "didn\'t went").'
    },
    {
      tenseId: 'past_simple',
      group: 'past',
      verbInfo: 'tell – told – told',
      prompt: 'My grandfather _______ (tell) us a fascinating story about his childhood two days ago.',
      options: ['told', 'telled', 'has told', 'was telling'],
      correctIndex: 0,
      explanation: 'Dấu hiệu "two days ago" dùng Quá khứ đơn: V2 của "tell" là "told".'
    },
    {
      tenseId: 'past_simple',
      group: 'past',
      verbInfo: 'sit – sat – sat',
      prompt: 'He opened the door, walked into the room, and _______ (sit) down quietly.',
      options: ['sat', 'was sitting', 'had sat', 'sits'],
      correctIndex: 0,
      explanation: 'Chuỗi hành động xảy ra nối tiếp nhau trong quá khứ ("opened ... walked ... and sat") đều chia Quá khứ đơn → "sat".'
    },
    {
      tenseId: 'past_simple',
      group: 'past',
      verbInfo: 'build – built – built',
      prompt: 'Local craftsmen _______ (build) this historic wooden bridge in 1895.',
      options: ['built', 'builded', 'have built', 'were building'],
      correctIndex: 0,
      explanation: 'Năm cụ thể trong quá khứ ("in 1895") dùng Quá khứ đơn: V2 của "build" là "built".'
    },

    // 6. Past Continuous (extra 6 → 10 total)
    {
      tenseId: 'past_continuous',
      group: 'past',
      verbInfo: '',
      prompt: 'She _______ (walk) home from work when it suddenly started to pour.',
      options: ['was walking', 'walked', 'has walked', 'is walking'],
      correctIndex: 0,
      explanation: 'Hành động đang diễn ra ("was walking") thì có hành động khác cắt ngang ("started") → Quá khứ tiếp diễn.'
    },
    {
      tenseId: 'past_continuous',
      group: 'past',
      verbInfo: 'read – read – read',
      prompt: 'While I was washing the dishes, my brother _______ (read) a comic book.',
      options: ['was reading', 'read', 'has been reading', 'reads'],
      correctIndex: 0,
      explanation: 'Hai hành động xảy ra song song cùng lúc trong quá khứ (dùng với "While") → cả hai chia Quá khứ tiếp diễn: "was reading".'
    },
    {
      tenseId: 'past_continuous',
      group: 'past',
      verbInfo: '',
      prompt: 'What _______ you _______ (do) at 9 o\'clock yesterday evening when the power went out?',
      options: ['were / doing', 'did / do', 'are / doing', 'have / done'],
      correctIndex: 0,
      explanation: 'Hỏi hành động đang diễn ra tại thời điểm cụ thể trong quá khứ ("at 9 o\'clock yesterday evening") → "were / doing".'
    },
    {
      tenseId: 'past_continuous',
      group: 'past',
      verbInfo: '',
      prompt: 'Sorry I missed your call; I _______ (not / pay) attention to my phone at that time.',
      options: ['wasn\'t paying', 'didn\'t pay', 'am not paying', 'haven\'t paid'],
      correctIndex: 0,
      explanation: 'Phủ định Quá khứ tiếp diễn tại một thời điểm quá khứ ("at that time"): was/were + not + V-ing → "wasn\'t paying".'
    },
    {
      tenseId: 'past_continuous',
      group: 'past',
      verbInfo: '',
      prompt: 'The students _______ (discuss) the group project enthusiastically when the teacher entered.',
      options: ['were discussing', 'discussed', 'have discussed', 'are discussing'],
      correctIndex: 0,
      explanation: 'Hành động đang xảy ra (số nhiều "The students") thì giáo viên bước vào ("entered") → "were discussing".'
    },
    {
      tenseId: 'past_continuous',
      group: 'past',
      verbInfo: 'drive – drove – driven',
      prompt: 'At 7:15 a.m. yesterday, Mr. Tuan _______ (drive) his children to school.',
      options: ['was driving', 'drove', 'has driven', 'is driving'],
      correctIndex: 0,
      explanation: 'Có giờ cụ thể trong quá khứ ("At 7:15 a.m. yesterday") dùng Quá khứ tiếp diễn → "was driving".'
    },

    // 7. Past Perfect (extra 5 → 10 total)
    {
      tenseId: 'past_perfect',
      group: 'past',
      verbInfo: 'see – saw – seen',
      prompt: 'Until that trip in 2019, she _______ (never / see) snow in real life.',
      options: ['had never seen', 'has never seen', 'never saw', 'had never saw'],
      correctIndex: 0,
      explanation: 'Trải nghiệm tính đến trước một mốc quá khứ ("Until that trip in 2019") dùng Quá khứ hoàn thành: had + V3 ("seen").'
    },
    {
      tenseId: 'past_perfect',
      group: 'past',
      verbInfo: '',
      prompt: 'By 2018, the small startup _______ (open) five branches across Southeast Asia.',
      options: ['had opened', 'has opened', 'opened', 'was opening'],
      correctIndex: 0,
      explanation: 'Dấu hiệu "By + mốc thời gian trong quá khứ (By 2018)" dùng Quá khứ hoàn thành → "had opened".'
    },
    {
      tenseId: 'past_perfect',
      group: 'past',
      verbInfo: '',
      prompt: 'If he _______ (study) harder for the test, he would have passed easily.',
      options: ['had studied', 'studied', 'has studied', 'would study'],
      correctIndex: 0,
      explanation: 'Câu điều kiện loại 3 (mệnh đề chính "would have passed"): mệnh đề If dùng Quá khứ hoàn thành → "had studied".'
    },
    {
      tenseId: 'past_perfect',
      group: 'past',
      verbInfo: 'meet – met – met',
      prompt: 'Before she moved to Da Nang, she _______ (not / meet) anyone from central Vietnam.',
      options: ['hadn\'t met', 'hasn\'t met', 'didn\'t met', 'wasn\'t meeting'],
      correctIndex: 0,
      explanation: 'Phủ định Quá khứ hoàn thành trước mệnh đề "Before + quá khứ đơn": hadn\'t + V3 ("met").'
    },
    {
      tenseId: 'past_perfect',
      group: 'past',
      verbInfo: 'begin – began – begun',
      prompt: 'When we got to the cinema, the movie _______ (already / begin) ten minutes earlier.',
      options: ['had already begun', 'had already began', 'has already begun', 'was already beginning'],
      correctIndex: 0,
      explanation: 'Phim đã bắt đầu TRƯỚC lúc chúng tôi tới rạp ("got to the cinema") → Quá khứ hoàn thành: had + V3 ("begun").'
    },

    // 8. Past Perfect Continuous (extra 6 → 10 total)
    {
      tenseId: 'past_perfect_continuous',
      group: 'past',
      verbInfo: '',
      prompt: 'The streets were flooded yesterday morning because it _______ (rain) all night.',
      options: ['had been raining', 'has been raining', 'is raining', 'rained'],
      correctIndex: 0,
      explanation: 'Nguyên nhân kéo dài ("all night") dẫn đến tình trạng trong quá khứ ("were flooded yesterday morning") → Quá khứ hoàn thành tiếp diễn.'
    },
    {
      tenseId: 'past_perfect_continuous',
      group: 'past',
      verbInfo: '',
      prompt: 'They _______ (search) for the lost dog for three hours before a neighbor finally found it.',
      options: ['had been searching', 'have been searching', 'are searching', 'will have been searching'],
      correctIndex: 0,
      explanation: 'Nhấn mạnh khoảng thời gian liên tục ("for three hours") trước sự việc quá khứ ("before ... found") → "had been searching".'
    },
    {
      tenseId: 'past_perfect_continuous',
      group: 'past',
      verbInfo: '',
      prompt: 'Her voice was hoarse because she _______ (sing) at the rehearsal all afternoon.',
      options: ['had been singing', 'has been singing', 'sings', 'was sung'],
      correctIndex: 0,
      explanation: 'Dấu hiệu quá khứ ("was hoarse") là kết quả của hành động kéo dài trước đó ("all afternoon") → "had been singing".'
    },
    {
      tenseId: 'past_perfect_continuous',
      group: 'past',
      verbInfo: '',
      prompt: 'How long _______ he _______ (work) at that bank before he decided to start his own business?',
      options: ['had / been working', 'has / been working', 'was / working', 'did / work'],
      correctIndex: 0,
      explanation: 'Hỏi khoảng thời gian liên tục tính đến trước một mốc quá khứ ("before he decided") → "had / been working".'
    },
    {
      tenseId: 'past_perfect_continuous',
      group: 'past',
      verbInfo: '',
      prompt: 'By the time the rescue team reached the cabin, the hikers _______ (wait) in the cold for six hours.',
      options: ['had been waiting', 'have been waiting', 'were waited', 'will have been waiting'],
      correctIndex: 0,
      explanation: 'Dấu hiệu "By the time + quá khứ đơn" kết hợp "for six hours" → Quá khứ hoàn thành tiếp diễn: "had been waiting".'
    },
    {
      tenseId: 'past_perfect_continuous',
      group: 'past',
      verbInfo: '',
      prompt: 'She got a promotion because she _______ (manage) the toughest client accounts for two years.',
      options: ['had been managing', 'has been managing', 'is managing', 'manages'],
      correctIndex: 0,
      explanation: 'Nhấn mạnh quá trình làm việc liên tục 2 năm trước thời điểm được thăng chức ("got a promotion") → "had been managing".'
    },

    // 9. Future Simple (extra 6 → 10 total)
    {
      tenseId: 'future_simple',
      group: 'future',
      verbInfo: '',
      prompt: 'That suitcase looks really heavy! Let me help — I _______ (carry) it upstairs for you.',
      options: ['will carry', 'carried', 'have carried', 'will carrying'],
      correctIndex: 0,
      explanation: 'Lời đề nghị giúp đỡ tức thời ngay tại lúc nói dùng Tương lai đơn: will + V1 → "will carry".'
    },
    {
      tenseId: 'future_simple',
      group: 'future',
      verbInfo: 'tell – told – told',
      prompt: 'I promise I _______ (not / tell) anyone your secret.',
      options: ['won\'t tell', 'won\'t told', 'don\'t tell', 'didn\'t tell'],
      correctIndex: 0,
      explanation: 'Lời hứa phủ định ("I promise") dùng Tương lai đơn: will not (won\'t) + V1 → "won\'t tell".'
    },
    {
      tenseId: 'future_simple',
      group: 'future',
      verbInfo: '',
      prompt: '_______ you _______ (help) me check the pronunciation of these new words?',
      options: ['Will / help', 'Did / help', 'Have / helped', 'Are / help'],
      correctIndex: 0,
      explanation: 'Lời nhờ vả, yêu cầu lịch sự dùng câu hỏi Tương lai đơn: Will + S + V1 → "Will / help".'
    },
    {
      tenseId: 'future_simple',
      group: 'future',
      verbInfo: '',
      prompt: 'I believe renewable energy _______ (replace) most fossil fuels in the future.',
      options: ['will replace', 'replaced', 'will replaced', 'is replacing'],
      correctIndex: 0,
      explanation: 'Dự đoán dựa trên quan điểm cá nhân ("I believe ... in the future") dùng Tương lai đơn → "will replace".'
    },
    {
      tenseId: 'future_simple',
      group: 'future',
      verbInfo: '',
      prompt: 'Hurry up, or you _______ (miss) the opening speech of the conference!',
      options: ['will miss', 'missed', 'have missed', 'will missing'],
      correctIndex: 0,
      explanation: 'Lời cảnh báo ("Hurry up, or...") dùng Tương lai đơn: will + V1 → "will miss".'
    },
    {
      tenseId: 'future_simple',
      group: 'future',
      verbInfo: 'be – was/were – been',
      prompt: 'The weather forecast says it _______ (probably / be) sunny this weekend.',
      options: ['will probably be', 'probably was', 'has probably been', 'will probably being'],
      correctIndex: 0,
      explanation: 'Dự đoán có "probably" cho tương lai ("this weekend") dùng Tương lai đơn: will + (trạng từ) + V1 → "will probably be".'
    },

    // 10. Future Continuous (extra 6 → 10 total)
    {
      tenseId: 'future_continuous',
      group: 'future',
      verbInfo: '',
      prompt: 'At this time tomorrow, our class _______ (present) our final research projects.',
      options: ['will be presenting', 'will present', 'presented', 'has been presenting'],
      correctIndex: 0,
      explanation: 'Dấu hiệu "At this time tomorrow" dùng Tương lai tiếp diễn: will + be + V-ing → "will be presenting".'
    },
    {
      tenseId: 'future_continuous',
      group: 'future',
      verbInfo: '',
      prompt: 'At 10 a.m. next Monday, the CEO _______ (attend) a virtual conference with Japanese partners.',
      options: ['will be attending', 'will attend', 'attended', 'has attended'],
      correctIndex: 0,
      explanation: 'Giờ cụ thể trong tương lai ("At 10 a.m. next Monday") dùng Tương lai tiếp diễn → "will be attending".'
    },
    {
      tenseId: 'future_continuous',
      group: 'future',
      verbInfo: '',
      prompt: 'Please come by after 8 p.m.; we _______ (not / have) dinner anymore by then, we\'ll be free.',
      options: ['won\'t be having', 'don\'t have', 'didn\'t have', 'haven\'t had'],
      correctIndex: 0,
      explanation: 'Phủ định Tương lai tiếp diễn (hành động sẽ không còn đang diễn ra tại thời điểm tương lai): won\'t + be + V-ing.'
    },
    {
      tenseId: 'future_continuous',
      group: 'future',
      verbInfo: '',
      prompt: 'This time next month, Linh _______ (relax) on a quiet beach in Phu Quoc.',
      options: ['will be relaxing', 'will relax', 'relaxed', 'has relaxed'],
      correctIndex: 0,
      explanation: 'Dấu hiệu "This time next month" chỉ hành động sẽ đang diễn ra ở tương lai → "will be relaxing".'
    },
    {
      tenseId: 'future_continuous',
      group: 'future',
      verbInfo: '',
      prompt: 'When you wake up tomorrow morning, I _______ (already / jog) around Hoan Kiem Lake.',
      options: ['will already be jogging', 'already jogged', 'have already jogged', 'will already jogged'],
      correctIndex: 0,
      explanation: 'Hành động sẽ đang diễn ra khi một sự việc khác xảy ra ở tương lai ("When you wake up") → Tương lai tiếp diễn.'
    },
    {
      tenseId: 'future_continuous',
      group: 'future',
      verbInfo: '',
      prompt: '_______ you _______ (use) your laptop at 7 p.m. tonight? I need to print a document.',
      options: ['Will / be using', 'Did / use', 'Have / used', 'Are / use'],
      correctIndex: 0,
      explanation: 'Câu hỏi Tương lai tiếp diễn (hỏi lịch sự về dự định tại giờ cụ thể tối nay): Will + S + be + V-ing?'
    },

    // 11. Future Perfect (extra 6 → 10 total)
    {
      tenseId: 'future_perfect',
      group: 'future',
      verbInfo: '',
      prompt: 'By 2030, scientists _______ (discover) cleaner ways to store solar energy.',
      options: ['will have discovered', 'will discover', 'discovered', 'have discovered'],
      correctIndex: 0,
      explanation: 'Dấu hiệu "By + năm trong tương lai (By 2030)" dùng Tương lai hoàn thành: will + have + V3/ed.'
    },
    {
      tenseId: 'future_perfect',
      group: 'future',
      verbInfo: '',
      prompt: 'By the time we reach the hotel, the receptionist _______ (prepare) our room keys.',
      options: ['will have prepared', 'will prepare', 'prepared', 'had prepared'],
      correctIndex: 0,
      explanation: 'Dấu hiệu "By the time + Hiện tại đơn" → mệnh đề chính dùng Tương lai hoàn thành: "will have prepared".'
    },
    {
      tenseId: 'future_perfect',
      group: 'future',
      verbInfo: '',
      prompt: 'I\'m afraid we _______ (not / complete) all the edits before Friday\'s deadline.',
      options: ['won\'t have completed', 'haven\'t completed', 'didn\'t complete', 'hadn\'t completed'],
      correctIndex: 0,
      explanation: 'Phủ định Tương lai hoàn thành (trước hạn chót tương lai "before Friday\'s deadline"): won\'t + have + V3/ed.'
    },
    {
      tenseId: 'future_perfect',
      group: 'future',
      verbInfo: '',
      prompt: 'By the end of this year, Tuan _______ (save) enough money to buy a new motorbike.',
      options: ['will have saved', 'will be saving', 'saved', 'has saved'],
      correctIndex: 0,
      explanation: 'Dấu hiệu "By the end of this year" chỉ hành động hoàn tất trước mốc tương lai → "will have saved".'
    },
    {
      tenseId: 'future_perfect',
      group: 'future',
      verbInfo: 'leave – left – left',
      prompt: 'Hurry! By the time we get to the gate, the plane _______ (already / leave).',
      options: ['will already have left', 'will already left', 'has already left', 'had already left'],
      correctIndex: 0,
      explanation: 'Cấu trúc "By the time + Hiện tại đơn" → Tương lai hoàn thành: will + have + V3 ("left").'
    },
    {
      tenseId: 'future_perfect',
      group: 'future',
      verbInfo: '',
      prompt: '_______ she _______ (submit) her scholarship application before midnight tonight?',
      options: ['Will / have submitted', 'Will / submitted', 'Has / submitted', 'Had / submitted'],
      correctIndex: 0,
      explanation: 'Câu hỏi Tương lai hoàn thành ("before midnight tonight"): Will + S + have + V3/ed?'
    },

    // 12. Future Perfect Continuous (extra 6 → 10 total)
    {
      tenseId: 'future_perfect_continuous',
      group: 'future',
      verbInfo: '',
      prompt: 'By next month, our neighbors _______ (live) in this apartment building for twenty years.',
      options: ['will have been living', 'will be living', 'have been living', 'had been living'],
      correctIndex: 0,
      explanation: 'Kết hợp "By + mốc tương lai (By next month)" và "for + khoảng thời gian (for twenty years)" → Tương lai hoàn thành tiếp diễn.'
    },
    {
      tenseId: 'future_perfect_continuous',
      group: 'future',
      verbInfo: '',
      prompt: 'By 8 p.m. tonight, she _______ (study) for her medical entrance exam for six straight hours.',
      options: ['will have been studying', 'will study', 'will be studying', 'has been studying'],
      correctIndex: 0,
      explanation: 'Mốc tương lai ("By 8 p.m. tonight") + khoảng thời gian liên tục ("for six straight hours") → "will have been studying".'
    },
    {
      tenseId: 'future_perfect_continuous',
      group: 'future',
      verbInfo: '',
      prompt: 'By the time he retires next year, Dr. Hung _______ (practice) medicine for thirty-five years.',
      options: ['will have been practicing', 'will practice', 'has been practicing', 'had been practicing'],
      correctIndex: 0,
      explanation: 'Cấu trúc "By the time + HTĐ ... for 35 years" nhấn mạnh quá trình liên tục → "will have been practicing".'
    },
    {
      tenseId: 'future_perfect_continuous',
      group: 'future',
      verbInfo: '',
      prompt: 'By next summer, the two companies _______ (collaborate) on green tech projects for a decade.',
      options: ['will have been collaborating', 'will collaborate', 'will be collaborating', 'have been collaborating'],
      correctIndex: 0,
      explanation: 'Dấu hiệu "By next summer ... for a decade" dùng Tương lai hoàn thành tiếp diễn: will + have + been + V-ing.'
    },
    {
      tenseId: 'future_perfect_continuous',
      group: 'future',
      verbInfo: '',
      prompt: 'By noon, the volunteers _______ (clean) the beach for four hours without a break.',
      options: ['will have been cleaning', 'will clean', 'will be cleaning', 'had been cleaning'],
      correctIndex: 0,
      explanation: 'Tính đến mốc tương lai ("By noon") đã làm liên tục 4 tiếng ("for four hours without a break") → "will have been cleaning".'
    },
    {
      tenseId: 'future_perfect_continuous',
      group: 'future',
      verbInfo: '',
      prompt: 'By the end of this semester, we _______ (learn) academic writing together for nine months.',
      options: ['will have been learning', 'will learn', 'have been learning', 'were learning'],
      correctIndex: 0,
      explanation: 'Dấu hiệu "By the end of this semester ... for nine months" → Tương lai hoàn thành tiếp diễn: "will have been learning".'
    }
  ];

  // ==================== IELTS CHUYÊN ĐỀ THÌ ĐỘNG TỪ — 100 CURATED MCQ QUESTIONS (ADDED, KEEPING ALL OLD QUESTIONS) ====================
  const IELTS_TENSE_QUESTIONS = [
    // --- Present Tenses (28 câu — từ Exercise 5 & Test 1 / Exercise 6) ---
    {
      tenseId: 'present_continuous',
      group: 'present',
      source: 'ielts',
      verbInfo: '',
      prompt: 'We can go out now. It _______ anymore.',
      options: ['isn\'t raining', 'rains', 'has rained', 'has been raining'],
      correctIndex: 0,
      explanation: 'Hiện tại tiếp diễn phủ định ("now", "anymore") chỉ sự việc không còn đang diễn ra ngay lúc nói → "isn\'t raining".'
    },
    {
      tenseId: 'present_simple',
      group: 'present',
      source: 'ielts',
      verbInfo: 'do – did – done',
      prompt: 'What _______ in your spare time? Do you have any hobbies?',
      options: ['do you do', 'are you doing', 'have you done', 'have you been doing'],
      correctIndex: 0,
      explanation: 'Hỏi thói quen, sở thích hằng ngày ("in your spare time", "hobbies") dùng Hiện tại đơn → "do you do".'
    },
    {
      tenseId: 'present_simple',
      group: 'present',
      source: 'ielts',
      verbInfo: '',
      prompt: 'Mary usually _______ me on Fridays, but she didn\'t call last Friday.',
      options: ['calls', 'is calling', 'have called', 'have been calling'],
      correctIndex: 0,
      explanation: 'Thói quen lặp đi lặp lại ("usually", "on Fridays") dùng Hiện tại đơn với chủ ngữ số ít "Mary" → "calls".'
    },
    {
      tenseId: 'present_continuous',
      group: 'present',
      source: 'ielts',
      verbInfo: '',
      prompt: 'What is that noise? What _______?',
      options: ['is happening', 'have been happening', 'have happened', 'had happened'],
      correctIndex: 0,
      explanation: 'Hỏi sự việc đang xảy ra ngay tại thời điểm nghe thấy tiếng ồn ("What is that noise?") → Hiện tại tiếp diễn: "is happening".'
    },
    {
      tenseId: 'present_simple',
      group: 'present',
      source: 'ielts',
      verbInfo: '',
      prompt: 'It\'s usually dry here at this time of the year. It _______ much.',
      options: ['doesn\'t rain', 'isn\'t raining', 'hasn\'t rained', 'hasn\'t been raining'],
      correctIndex: 0,
      explanation: 'Sự thật/quy luật thời tiết thường thấy hằng năm ("usually ... at this time of the year") dùng Hiện tại đơn → "doesn\'t rain".'
    },
    {
      tenseId: 'present_continuous',
      group: 'present',
      source: 'ielts',
      verbInfo: 'wear – wore – worn',
      prompt: 'Look! That man over there _______ the same sweater as you.',
      options: ['is wearing', 'wears', 'has worn', 'have been wearing'],
      correctIndex: 0,
      explanation: 'Dấu hiệu "Look!" chỉ hành động đang diễn ra ngay trước mắt → Hiện tại tiếp diễn: "is wearing".'
    },
    {
      tenseId: 'present_continuous',
      group: 'present',
      source: 'ielts',
      verbInfo: 'be – was/were – been',
      prompt: 'I wonder why Jim _______ so nice to me today. He isn\'t usually like that.',
      options: ['is being', 'is', 'have been', 'have being'],
      correctIndex: 0,
      explanation: 'Cấu trúc "am/is/are + being + Adj" diễn tả cách cư xử tạm thời khác thường ngay hôm nay ("today", "isn\'t usually like that") → "is being".'
    },
    {
      tenseId: 'present_continuous',
      group: 'present',
      source: 'ielts',
      verbInfo: 'begin – began – begun',
      prompt: 'Mary wasn\'t happy with her new job at first, but she _______ to like it now.',
      options: ['is beginning', 'begins', 'have begun', 'have been beginning'],
      correctIndex: 0,
      explanation: 'Diễn tả sự chuyển biến, thay đổi đang diễn ra ở hiện tại ("now") → Hiện tại tiếp diễn: "is beginning".'
    },
    {
      tenseId: 'present_perfect',
      group: 'present',
      source: 'ielts',
      verbInfo: 'be – was/were – been',
      prompt: 'This is a nice restaurant, isn\'t it? Is this the first time you _______ here?',
      options: ['have been', 'are', 'are being', 'have being'],
      correctIndex: 0,
      explanation: 'Cấu trúc "Is this the first time + S + have/has + V3?" dùng Hiện tại hoàn thành → "have been".'
    },
    {
      tenseId: 'present_perfect_continuous',
      group: 'present',
      source: 'ielts',
      verbInfo: '',
      prompt: '"You look tired." — "Yes, I _______ basketball."',
      options: ['have been playing', 'plays', 'is playing', 'have played'],
      correctIndex: 0,
      explanation: 'Giải thích dấu hiệu hiện tại ("You look tired") do một hoạt động vừa diễn ra liên tục → Hiện tại hoàn thành tiếp diễn: "have been playing".'
    },
    {
      tenseId: 'present_perfect',
      group: 'present',
      source: 'ielts',
      verbInfo: 'see – saw – seen',
      prompt: 'I would like to see Tina again. It\'s been a long time _______.',
      options: ['since I saw her', 'that I didn\'t see her', 'for I didn\'t see her', 'until I saw her'],
      correctIndex: 0,
      explanation: 'Cấu trúc chuẩn: "It has been + khoảng thời gian + since + S + V2/ed (Quá khứ đơn)" → "since I saw her".'
    },
    {
      tenseId: 'present_perfect',
      group: 'present',
      source: 'ielts',
      verbInfo: '',
      prompt: 'Bob and Alice have been married _______.',
      options: ['for 20 years', 'since 20 years', 'that 20 years', 'when 20 years'],
      correctIndex: 0,
      explanation: 'Hiện tại hoàn thành đi với "for + khoảng thời gian" ("for 20 years"), còn "since" đi với mốc thời gian.'
    },
    {
      tenseId: 'present_perfect',
      group: 'present',
      source: 'ielts',
      verbInfo: 'be – was/were – been',
      prompt: 'The house at the end of the street which _______ empty for years has been sold.',
      options: ['has been', 'is', 'have been', 'is being'],
      correctIndex: 0,
      explanation: 'Chủ ngữ số ít "The house" + "for years" dùng Hiện tại hoàn thành → "has been".'
    },
    {
      tenseId: 'present_simple',
      group: 'present',
      source: 'ielts',
      verbInfo: '',
      prompt: 'All right, you\'ll try to fix the television! But I _______ you know what you\'re doing.',
      options: ['hope', 'is hoping', 'have hoped', 'have been hoping'],
      correctIndex: 0,
      explanation: '"hope" là động từ chỉ trạng thái/mong muốn ở hiện tại, thường dùng Hiện tại đơn → "hope".'
    },
    {
      tenseId: 'present_simple',
      group: 'present',
      source: 'ielts',
      verbInfo: 'find – found – found',
      prompt: 'They\'ve faxed me I should stay till they _______ a replacement. Well, last time it took two weeks.',
      options: ['find', 'will find', 'found', 'had found'],
      correctIndex: 0,
      explanation: 'Trong mệnh đề trạng ngữ chỉ thời gian tương lai (sau till/until/when/as soon as) KHÔNG dùng "will" mà chia Hiện tại đơn → "find".'
    },
    {
      tenseId: 'present_continuous',
      group: 'present',
      source: 'ielts',
      verbInfo: 'read – read – read',
      prompt: 'Don\'t talk to him while he _______.',
      options: ['is reading', 'reads', 'have read', 'have been reading'],
      correctIndex: 0,
      explanation: 'Câu mệnh lệnh ở hiện tại + "while" chỉ hành động đang diễn ra → Hiện tại tiếp diễn: "is reading".'
    },
    {
      tenseId: 'present_perfect_continuous',
      group: 'present',
      source: 'ielts',
      verbInfo: '',
      prompt: '"Your house is very beautiful. How long _______ you _______ here?" — "Nearly ten years."',
      options: ['have / been living', 'did / live', 'do / live', 'is / living'],
      correctIndex: 0,
      explanation: 'Hỏi khoảng thời gian đã và đang sống tính đến hiện tại ("How long ... Nearly ten years") → "have / been living".'
    },
    {
      tenseId: 'present_perfect',
      group: 'present',
      source: 'ielts',
      verbInfo: 'go – went – gone',
      prompt: 'I _______ to the movies for ages. We used to go a lot.',
      options: ['haven\'t gone', 'didn\'t go', 'isn\'t going', 'hadn\'t gone'],
      correctIndex: 0,
      explanation: 'Dấu hiệu "for ages" (từ lâu rồi tính đến hiện tại) dùng Hiện tại hoàn thành → "haven\'t gone".'
    },
    {
      tenseId: 'present_continuous',
      group: 'present',
      source: 'ielts',
      verbInfo: 'go – went – gone',
      prompt: 'Why are you putting on your coat? _______ you _______ out?',
      options: ['Are / going', 'Do / go', 'Have / gone', 'Had / gone'],
      correctIndex: 0,
      explanation: 'Hỏi dự định sắp làm ngay lập tức dựa vào hành động đang mặc áo khoác ("putting on your coat") → Hiện tại tiếp diễn: "Are / going".'
    },
    {
      tenseId: 'present_perfect_continuous',
      group: 'present',
      source: 'ielts',
      verbInfo: '',
      prompt: 'Ann is very tired. She _______ tennis for three hours.',
      options: ['has been playing', 'is playing', 'will play', 'plays'],
      correctIndex: 0,
      explanation: 'Kết quả hiện tại ("is very tired") do hành động kéo dài liên tục ("for three hours") → "has been playing".'
    },
    {
      tenseId: 'present_perfect_continuous',
      group: 'present',
      source: 'ielts',
      verbInfo: 'feel – felt – felt',
      prompt: 'I _______ well lately. Maybe I should go to the doctor.',
      options: ['haven\'t been feeling', 'didn\'t feel', 'won\'t feel', 'am not feeling'],
      correctIndex: 0,
      explanation: 'Dấu hiệu "lately" (gần đây) nhấn mạnh tình trạng kéo dài đến hiện tại → Hiện tại hoàn thành tiếp diễn: "haven\'t been feeling".'
    },
    {
      tenseId: 'present_perfect_continuous',
      group: 'present',
      source: 'ielts',
      verbInfo: 'do – did – done',
      prompt: 'I _______ my homework for two hours, but I _______ yet.',
      options: ['have been doing / haven\'t finished', 'have done / haven\'t finished', 'is doing / isn\'t finishing', 'will do / will not finish'],
      correctIndex: 0,
      explanation: 'Vế 1 nhấn mạnh quá trình làm bài kéo dài 2 tiếng chưa xong → "have been doing"; vế 2 có "yet" → Hiện tại hoàn thành phủ định "haven\'t finished".'
    },
    {
      tenseId: 'present_perfect',
      group: 'present',
      source: 'ielts',
      verbInfo: 'cut – cut – cut',
      prompt: 'Melanie _______ her hand. It\'s bleeding heavily.',
      options: ['has cut', 'is cutting', 'cut', 'cuts'],
      correctIndex: 0,
      explanation: 'Hành động vừa xảy ra để lại hậu quả rõ rệt ở hiện tại ("It\'s bleeding heavily") → Hiện tại hoàn thành: "has cut".'
    },
    {
      tenseId: 'present_perfect',
      group: 'present',
      source: 'ielts',
      verbInfo: '',
      prompt: '"When will Mary be able to leave hospital?" — "Don\'t be so impatient. We cannot release her before we _______ the last test."',
      options: ['have completed', 'will have completed', 'will complete', 'completed'],
      correctIndex: 0,
      explanation: 'Trong mệnh đề thời gian tương lai sau "before", không dùng "will"; dùng Hiện tại hoàn thành "have completed" để nhấn mạnh hoàn tất trước rồi mới cho xuất viện.'
    },
    {
      tenseId: 'present_perfect_continuous',
      group: 'present',
      source: 'ielts',
      verbInfo: '',
      prompt: 'Where have you been? I _______ for you for the last half hour.',
      options: ['have been looking', 'am looking', 'will be looking', 'look'],
      correctIndex: 0,
      explanation: 'Dấu hiệu "for the last half hour" nhấn mạnh quá trình tìm kiếm liên tục đến hiện tại → "have been looking".'
    },
    {
      tenseId: 'present_simple',
      group: 'present',
      source: 'ielts',
      verbInfo: '',
      prompt: 'Hoang _______ his email four times a week in order not to miss anything important.',
      options: ['checks', 'will check', 'is checking', 'check'],
      correctIndex: 0,
      explanation: 'Tần suất lặp lại đều đặn ("four times a week") + chủ ngữ số ít "Hoang" → Hiện tại đơn: "checks".'
    },
    {
      tenseId: 'present_continuous',
      group: 'present',
      source: 'ielts',
      verbInfo: 'eat – ate – eaten',
      prompt: 'It\'s 7:00 p.m. now and we _______ dinner together. We usually _______ dinner at that time.',
      options: ['are having / eat', 'have / eat', 'have / are eating', 'are having / are eating'],
      correctIndex: 0,
      explanation: 'Vế 1 có "now" → Hiện tại tiếp diễn ("are having"); vế 2 có "usually" → Hiện tại đơn ("eat").'
    },
    {
      tenseId: 'present_continuous',
      group: 'present',
      source: 'ielts',
      verbInfo: 'ride – rode – ridden',
      prompt: 'I _______ a bike to school every day, but today I _______ to school by bus because my bike was stolen yesterday.',
      options: ['ride / am going', 'rode / went', 'ride / go', 'is riding / am going'],
      correctIndex: 0,
      explanation: 'Vế 1 là thói quen ("every day") → Hiện tại đơn ("ride"); vế 2 là sự thay đổi tạm thời hôm nay ("today") → Hiện tại tiếp diễn ("am going").'
    },

    // --- Past Tenses (28 câu — từ Exercise 11 & Test 2 / Exercise 12) ---
    {
      tenseId: 'past_perfect_continuous',
      group: 'past',
      source: 'ielts',
      verbInfo: '',
      prompt: 'She passed her examination because she _______ very hard.',
      options: ['had been studying', 'studied', 'was studying', 'studies'],
      correctIndex: 0,
      explanation: 'Nguyên nhân kéo dài xảy ra TRƯỚC kết quả quá khứ ("passed") → Quá khứ hoàn thành tiếp diễn: "had been studying".'
    },
    {
      tenseId: 'past_simple',
      group: 'past',
      source: 'ielts',
      verbInfo: 'go – went – gone',
      prompt: '_______ you _______ out last night, or were you tired?',
      options: ['Did / go', 'Did / went', 'Had / gone', 'Had / been going'],
      correctIndex: 0,
      explanation: 'Câu hỏi Quá khứ đơn ("last night"): Did + S + V1 nguyên mẫu → "Did / go" (không dùng "Did / went").'
    },
    {
      tenseId: 'past_continuous',
      group: 'past',
      source: 'ielts',
      verbInfo: '',
      prompt: 'This time yesterday I _______ tennis with my classmates.',
      options: ['was playing', 'played', 'had played', 'would play'],
      correctIndex: 0,
      explanation: 'Dấu hiệu "This time yesterday" (thời điểm cụ thể trong quá khứ) → Quá khứ tiếp diễn: "was playing".'
    },
    {
      tenseId: 'past_continuous',
      group: 'past',
      source: 'ielts',
      verbInfo: 'ring – rang – rung',
      prompt: 'The doorbell _______ while I _______ a shower.',
      options: ['rang / was taking', 'was ringing / took', 'had rung / took', 'had been ringing / took'],
      correctIndex: 0,
      explanation: 'Hành động đang diễn ra sau "while" chia Quá khứ tiếp diễn ("was taking"), hành động ngắn xen vào chia Quá khứ đơn ("rang").'
    },
    {
      tenseId: 'past_simple',
      group: 'past',
      source: 'ielts',
      verbInfo: 'break – broke – broken',
      prompt: 'The war _______ out three years ago.',
      options: ['broke', 'was breaking', 'had broken', 'have been breaking'],
      correctIndex: 0,
      explanation: 'Dấu hiệu "three years ago" dùng Quá khứ đơn: V2 của "break" là "broke".'
    },
    {
      tenseId: 'past_simple',
      group: 'past',
      source: 'ielts',
      verbInfo: '',
      prompt: 'She often goes to school by bike, but yesterday she _______ by bus.',
      options: ['travelled', 'have been travelling', 'had travelled', 'travels'],
      correctIndex: 0,
      explanation: 'Dấu hiệu "yesterday" chỉ sự việc đã chấm dứt trong quá khứ → Quá khứ đơn: "travelled".'
    },
    {
      tenseId: 'past_simple',
      group: 'past',
      source: 'ielts',
      verbInfo: 'do – did – done',
      prompt: 'It\'s time we _______ something to help him.',
      options: ['did', 'will do', 'had done', 'was doing'],
      correctIndex: 0,
      explanation: 'Cấu trúc giả định IELTS: "It\'s (high/about) time + S + V2/ed (Quá khứ đơn)" → "did".'
    },
    {
      tenseId: 'past_continuous',
      group: 'past',
      source: 'ielts',
      verbInfo: 'read – read – read',
      prompt: 'My mom and I _______ comic books at this time last night.',
      options: ['were reading', 'read', 'had been reading', 'have read'],
      correctIndex: 0,
      explanation: 'Dấu hiệu "at this time last night" + chủ ngữ số nhiều "My mom and I" → Quá khứ tiếp diễn: "were reading".'
    },
    {
      tenseId: 'past_continuous',
      group: 'past',
      source: 'ielts',
      verbInfo: '',
      prompt: 'At 10 p.m. last night, my younger brother _______ games online.',
      options: ['was playing', 'had been playing', 'will be playing', 'have been playing'],
      correctIndex: 0,
      explanation: 'Giờ cụ thể trong quá khứ ("At 10 p.m. last night") → Quá khứ tiếp diễn: "was playing".'
    },
    {
      tenseId: 'past_continuous',
      group: 'past',
      source: 'ielts',
      verbInfo: 'come – came – come',
      prompt: 'They _______ dinner when we _______.',
      options: ['were having / came', 'had / was coming', 'had had / came', 'come / will be coming'],
      correctIndex: 0,
      explanation: 'Hành động đang diễn ra ("were having dinner") thì có hành động khác xen vào ("when we came").'
    },
    {
      tenseId: 'past_continuous',
      group: 'past',
      source: 'ielts',
      verbInfo: '',
      prompt: 'At 8 a.m. yesterday they _______ breakfast while we _______ TV.',
      options: ['were having / were watching', 'are having / are watching', 'will be having / will be watching', 'will have had / will have watched'],
      correctIndex: 0,
      explanation: 'Hai hành động xảy ra song song tại thời điểm quá khứ ("At 8 a.m. yesterday ... while") → cả hai chia Quá khứ tiếp diễn.'
    },
    {
      tenseId: 'past_continuous',
      group: 'past',
      source: 'ielts',
      verbInfo: 'begin – began – begun',
      prompt: 'We _______ to the station when it _______ to rain.',
      options: ['were walking / began', 'had been walking / began', 'have been walking / begins', 'will be walking / begin'],
      correctIndex: 0,
      explanation: 'Đang đi bộ ra ga ("were walking") thì trời bất ngờ đổ mưa ("began").'
    },
    {
      tenseId: 'past_perfect',
      group: 'past',
      source: 'ielts',
      verbInfo: 'leave – left – left',
      prompt: 'Almost everybody _______ by the time we arrived.',
      options: ['had left', 'was leaving', 'have left', 'have been leaving'],
      correctIndex: 0,
      explanation: 'Cấu trúc "by the time + Quá khứ đơn (arrived)" → vế trước chia Quá khứ hoàn thành: "had left".'
    },
    {
      tenseId: 'past_perfect',
      group: 'past',
      source: 'ielts',
      verbInfo: 'leave – left – left',
      prompt: 'The secretary _______ until she _______ her work.',
      options: ['didn\'t leave / had finished', 'hadn\'t left / finish', 'don\'t leave / had finished', 'wasn\'t leaving / finished'],
      correctIndex: 0,
      explanation: 'Phải hoàn thành xong công việc trước ("had finished") rồi mới rời đi ("didn\'t leave") → "didn\'t leave / had finished".'
    },
    {
      tenseId: 'past_perfect',
      group: 'past',
      source: 'ielts',
      verbInfo: 'do – did – done',
      prompt: 'The teacher asked the boy why he _______ his homework.',
      options: ['hadn\'t done', 'have done', 'did', 'have been doing'],
      correctIndex: 0,
      explanation: 'Câu tường thuật ở quá khứ ("asked"): việc không làm bài xảy ra trước lúc cô giáo hỏi → lùi về Quá khứ hoàn thành: "hadn\'t done".'
    },
    {
      tenseId: 'past_perfect',
      group: 'past',
      source: 'ielts',
      verbInfo: 'go – went – gone',
      prompt: 'Hardly _______ a mile when it had a flat tyre.',
      options: ['had the car gone', 'did the car go', 'had the car go', 'do the car go'],
      correctIndex: 0,
      explanation: 'Cấu trúc đảo ngữ IELTS: "Hardly + had + S + V3 + when + S + V2" (vừa mới ... thì ...) → "had the car gone".'
    },
    {
      tenseId: 'past_perfect',
      group: 'past',
      source: 'ielts',
      verbInfo: '',
      prompt: 'The weather _______ far worse than we _______.',
      options: ['was / had expected', 'is / have expected', 'was / was expected', 'was / have been expecting'],
      correctIndex: 0,
      explanation: 'Sự kỳ vọng xảy ra trước thực tế thời tiết quá khứ → "was / had expected".'
    },
    {
      tenseId: 'past_perfect',
      group: 'past',
      source: 'ielts',
      verbInfo: 'go – went – gone',
      prompt: 'When she _______ her work, she _______ to the cinema.',
      options: ['had finished / went', 'finished / had gone', 'was finishing / had been going', 'had been finishing / was going'],
      correctIndex: 0,
      explanation: 'Hành động hoàn tất trước ("had finished") rồi mới đi xem phim ("went").'
    },
    {
      tenseId: 'past_perfect',
      group: 'past',
      source: 'ielts',
      verbInfo: '',
      prompt: 'The house _______ to the ground by the time the firemen _______.',
      options: ['had burned / arrived', 'burned / had arrived', 'was burning / arrived', 'burned / was arriving'],
      correctIndex: 0,
      explanation: 'Quy tắc "by the time": trước chia Quá khứ hoàn thành ("had burned"), sau chia Quá khứ đơn ("arrived").'
    },
    {
      tenseId: 'past_perfect_continuous',
      group: 'past',
      source: 'ielts',
      verbInfo: '',
      prompt: 'How long _______ English before she went to London?',
      options: ['had she been learning', 'did she learn', 'have she learnt', 'was she learning'],
      correctIndex: 0,
      explanation: 'Hỏi khoảng thời gian liên tục ("How long") trước một mốc quá khứ ("before she went") → Quá khứ hoàn thành tiếp diễn: "had she been learning".'
    },
    {
      tenseId: 'past_perfect_continuous',
      group: 'past',
      source: 'ielts',
      verbInfo: '',
      prompt: 'They _______ at the station for 90 minutes when the train finally arrived.',
      options: ['had been waiting', 'were waiting', 'will be learning', 'are learning'],
      correctIndex: 0,
      explanation: 'Nhấn mạnh thời lượng chờ đợi liên tục ("for 90 minutes") trước khi tàu đến ("arrived") → "had been waiting".'
    },
    {
      tenseId: 'past_perfect_continuous',
      group: 'past',
      source: 'ielts',
      verbInfo: 'sing – sang – sung',
      prompt: 'Frank caught the flu because he _______ in the rain too long.',
      options: ['had been singing', 'was singing', 'is singing', 'will be singing'],
      correctIndex: 0,
      explanation: 'Nguyên nhân kéo dài ("too long") trước lúc bị cảm cúm trong quá khứ ("caught the flu") → Quá khứ hoàn thành tiếp diễn: "had been singing".'
    },
    {
      tenseId: 'past_continuous',
      group: 'past',
      source: 'ielts',
      verbInfo: 'drive – drove – driven',
      prompt: 'We _______ to the hospital to visit Mike when he _______ to say that he was fine.',
      options: ['were driving / called', 'were driving / was calling', 'drove / called', 'drove / was calling'],
      correctIndex: 0,
      explanation: 'Đang lái xe tới bệnh viện ("were driving") thì Mike gọi điện cắt ngang ("called").'
    },
    {
      tenseId: 'past_simple',
      group: 'past',
      source: 'ielts',
      verbInfo: '',
      prompt: 'Last night, we _______ for you for ages, but you never _______ up.',
      options: ['waited / showed', 'would wait / showed', 'were waiting / were showing', 'waited / was showing'],
      correctIndex: 0,
      explanation: 'Kể lại hai sự việc đã chấm dứt vào tối qua ("Last night") → Quá khứ đơn: "waited / showed".'
    },
    {
      tenseId: 'past_continuous',
      group: 'past',
      source: 'ielts',
      verbInfo: 'fall – fell – fallen',
      prompt: 'My brother _______ at the road when he _______ into a hole.',
      options: ['wasn\'t looking / fell', 'wasn\'t looking / was falling', 'didn\'t look / has fallen', 'won\'t look / fall'],
      correctIndex: 0,
      explanation: 'Đang không nhìn đường (Quá khứ tiếp diễn "wasn\'t looking") thì ngã xuống hố (Quá khứ đơn "fell").'
    },
    {
      tenseId: 'past_perfect',
      group: 'past',
      source: 'ielts',
      verbInfo: 'understand – understood – understood',
      prompt: 'Linda only _______ the film after she _______ the book.',
      options: ['understood / had read', 'understood / read', 'had understood / read', 'understood / was reading'],
      correctIndex: 0,
      explanation: 'Quy tắc "after": mệnh đề sau "after" chia Quá khứ hoàn thành ("had read"), mệnh đề chính chia Quá khứ đơn ("understood").'
    },
    {
      tenseId: 'past_perfect',
      group: 'past',
      source: 'ielts',
      verbInfo: 'take – took – taken',
      prompt: '_______ you ever _______ on TV before you _______ in this reality show?',
      options: ['Had / appeared / took part', 'Have / appeared / took part', 'Did / appear / had taken part', 'Would / appear / took part'],
      correctIndex: 0,
      explanation: 'Hỏi trải nghiệm TRƯỚC một sự việc quá khứ ("before you took part") → vế trước chia Quá khứ hoàn thành, vế sau chia Quá khứ đơn.'
    },
    {
      tenseId: 'past_perfect_continuous',
      group: 'past',
      source: 'ielts',
      verbInfo: '',
      prompt: 'They stopped to take a rest because they _______ long enough.',
      options: ['had been working', 'have worked', 'worked', 'were working'],
      correctIndex: 0,
      explanation: 'Nhấn mạnh quá trình làm việc liên tục đủ lâu trước khi dừng nghỉ trong quá khứ ("stopped") → "had been working".'
    },

    // --- Future Tenses & Near Future (24 câu — từ Exercise 18 & Test 3 / Exercise 19) ---
    {
      tenseId: 'present_continuous',
      group: 'present',
      source: 'ielts',
      verbInfo: 'go – went – gone',
      prompt: 'He _______ to the theatre tonight. He has got a free ticket.',
      options: ['is going', 'goes', 'went', 'will go'],
      correctIndex: 0,
      explanation: 'Kế hoạch tương lai gần đã có sự chuẩn bị/sắp xếp cụ thể ("has got a free ticket") dùng Hiện tại tiếp diễn → "is going".'
    },
    {
      tenseId: 'future_simple',
      group: 'future',
      source: 'ielts',
      verbInfo: 'be – was/were – been',
      prompt: 'Not a cloud in the sky. It _______ another warm day.',
      options: ['is going to be', 'will be', 'is', 'may be'],
      correctIndex: 0,
      explanation: 'Dự đoán có căn cứ/dẫn chứng rõ rệt ngay trước mắt ("Not a cloud in the sky") dùng Tương lai gần (be going to + V1) → "is going to be".'
    },
    {
      tenseId: 'future_simple',
      group: 'future',
      source: 'ielts',
      verbInfo: '',
      prompt: 'The traffic is terrible. We _______ our flight.',
      options: ['are going to miss', 'miss', 'will miss', 'are missing'],
      correctIndex: 0,
      explanation: 'Có dấu hiệu thực tế rõ rệt ở hiện tại ("The traffic is terrible") → dự đoán chắc chắn dùng Tương lai gần: "are going to miss".'
    },
    {
      tenseId: 'future_continuous',
      group: 'future',
      source: 'ielts',
      verbInfo: '',
      prompt: 'I _______ my books for my readers at a book exhibition at this time tomorrow.',
      options: ['will be signing', 'am going to sign', 'will sign', 'will have been signing'],
      correctIndex: 0,
      explanation: 'Dấu hiệu "at this time tomorrow" dùng Tương lai tiếp diễn: will + be + V-ing → "will be signing".'
    },
    {
      tenseId: 'future_simple',
      group: 'future',
      source: 'ielts',
      verbInfo: 'tell – told – told',
      prompt: 'We _______ her the truth when she _______ home.',
      options: ['will tell / comes', 'will tell / will come', 'are going to tell / will come', 'are telling / comes'],
      correctIndex: 0,
      explanation: 'Mệnh đề chính dùng Tương lai đơn ("will tell"), mệnh đề thời gian sau "when" chia Hiện tại đơn ("comes") — không dùng "will" sau "when".'
    },
    {
      tenseId: 'future_perfect',
      group: 'future',
      source: 'ielts',
      verbInfo: '',
      prompt: 'In two months\' time, Raymond _______ from college with a degree and will be expecting a respected, well-paid job.',
      options: ['will have graduated', 'will be graduating', 'has graduated', 'has been graduating'],
      correctIndex: 0,
      explanation: 'Tính đến mốc "In two months\' time" việc tốt nghiệp đã hoàn tất để chuẩn bị xin việc → Tương lai hoàn thành: "will have graduated".'
    },
    {
      tenseId: 'future_perfect',
      group: 'future',
      source: 'ielts',
      verbInfo: '',
      prompt: 'They _______ our winter house by the time we _______ from our summer house.',
      options: ['will have painted / return', 'painted / had returned', 'will be painting / have returned', 'have been painting / have returned'],
      correctIndex: 0,
      explanation: 'Cấu trúc tương lai với "by the time": vế chính dùng Tương lai hoàn thành ("will have painted"), sau "by the time" chia Hiện tại đơn ("return").'
    },
    {
      tenseId: 'future_continuous',
      group: 'future',
      source: 'ielts',
      verbInfo: '',
      prompt: 'Next Saturday at this time, we _______ on the beach in Mexico.',
      options: ['will be relaxing', 'will relax', 'relax', 'are going to relax'],
      correctIndex: 0,
      explanation: 'Dấu hiệu "Next Saturday at this time" dùng Tương lai tiếp diễn → "will be relaxing".'
    },
    {
      tenseId: 'future_perfect_continuous',
      group: 'future',
      source: 'ielts',
      verbInfo: '',
      prompt: 'Let\'s take her some pizza and Coke. I\'m sure she will be tired when we get home, because she _______ the flat all afternoon.',
      options: ['will have been cleaning', 'will be cleaning', 'is going to clean', 'have been cleaning'],
      correctIndex: 0,
      explanation: 'Nguyên nhân liên tục ("all afternoon") dẫn đến kết quả mệt ở tương lai ("will be tired when we get home") → Tương lai hoàn thành tiếp diễn.'
    },
    {
      tenseId: 'future_continuous',
      group: 'future',
      source: 'ielts',
      verbInfo: '',
      prompt: 'If you need to reach us, we _______ at the Fairmont Hotel at that time.',
      options: ['will be staying', 'have been staying', 'are staying', 'had been staying'],
      correctIndex: 0,
      explanation: 'Hành động sẽ đang diễn ra tại thời điểm tương lai ("at that time") → Tương lai tiếp diễn: "will be staying".'
    },
    {
      tenseId: 'future_simple',
      group: 'future',
      source: 'ielts',
      verbInfo: '',
      prompt: 'We _______ you as soon as we arrive in Paris.',
      options: ['will call', 'call', 'have called', 'would call'],
      correctIndex: 0,
      explanation: 'Mệnh đề sau "as soon as" ở Hiện tại đơn ("arrive") → mệnh đề chính chia Tương lai đơn: "will call".'
    },
    {
      tenseId: 'future_simple',
      group: 'future',
      source: 'ielts',
      verbInfo: '',
      prompt: 'The sky is very dark. It _______.',
      options: ['is going to snow', 'snows', 'is snowing', 'will snow'],
      correctIndex: 0,
      explanation: 'Dự đoán có dấu hiệu rõ rệt trước mắt ("The sky is very dark") dùng Tương lai gần (be going to) → "is going to snow".'
    },
    {
      tenseId: 'future_simple',
      group: 'future',
      source: 'ielts',
      verbInfo: 'find – found – found',
      prompt: 'I haven\'t made up my mind yet. But I think I _______ something nice in my mum\'s wardrobe.',
      options: ['will find', 'am going to', 'am finding', 'was finding'],
      correctIndex: 0,
      explanation: 'Chưa có kế hoạch chắc chắn ("haven\'t made up my mind yet", "I think") dùng Tương lai đơn → "will find".'
    },
    {
      tenseId: 'future_perfect',
      group: 'future',
      source: 'ielts',
      verbInfo: '',
      prompt: 'By the end of next year, George _______ English for 2 years.',
      options: ['will have learned', 'will learn', 'has learned', 'would learn'],
      correctIndex: 0,
      explanation: 'Dấu hiệu "By the end of next year" dùng Tương lai hoàn thành: will + have + V3/ed → "will have learned".'
    },
    {
      tenseId: 'future_perfect',
      group: 'future',
      source: 'ielts',
      verbInfo: '',
      prompt: '"When will you send the message?" — "We _______ it by Friday."',
      options: ['will have delivered', 'will deliver', 'am going to deliver', 'will be delivering'],
      correctIndex: 0,
      explanation: 'Dấu hiệu "by + mốc thời gian tương lai (by Friday)" dùng Tương lai hoàn thành → "will have delivered".'
    },
    {
      tenseId: 'future_perfect',
      group: 'future',
      source: 'ielts',
      verbInfo: '',
      prompt: '"Can we start the party at 3 o\'clock?" — "I don\'t think so. All our guests _______ by then, I\'m afraid."',
      options: ['won\'t have arrived', 'don\'t arrive', 'haven\'t arrived', 'didn\'t arrive'],
      correctIndex: 0,
      explanation: 'Dấu hiệu "by then" (tính đến mốc 3 giờ tương lai) dùng Tương lai hoàn thành phủ định → "won\'t have arrived".'
    },
    {
      tenseId: 'future_perfect',
      group: 'future',
      source: 'ielts',
      verbInfo: 'go – went – gone',
      prompt: 'I know by the time they come to my house this evening, I _______ out for a walk.',
      options: ['will have gone', 'will go', 'will be going', 'shall go'],
      correctIndex: 0,
      explanation: 'Dấu hiệu "by the time + Hiện tại đơn (come)" dùng Tương lai hoàn thành → "will have gone".'
    },
    {
      tenseId: 'future_perfect',
      group: 'future',
      source: 'ielts',
      verbInfo: 'leave – left – left',
      prompt: 'They _______ the classroom by the end of the hour.',
      options: ['will have left', 'are going to leave', 'will be leaving', 'are leaving'],
      correctIndex: 0,
      explanation: 'Dấu hiệu "by the end of the hour" dùng Tương lai hoàn thành → "will have left".'
    },
    {
      tenseId: 'future_continuous',
      group: 'future',
      source: 'ielts',
      verbInfo: 'lie – lay – lain',
      prompt: 'I\'m going on holiday on Saturday. This time next week I _______ on a beach by the sea.',
      options: ['will be lying', 'will lie', 'am lying', 'should be lying'],
      correctIndex: 0,
      explanation: 'Dấu hiệu "This time next week" dùng Tương lai tiếp diễn. Chú ý V-ing của "lie" là "lying" → "will be lying".'
    },
    {
      tenseId: 'future_continuous',
      group: 'future',
      source: 'ielts',
      verbInfo: 'swim – swam – swum',
      prompt: 'When they _______ tomorrow, we _______ in the sea.',
      options: ['come / will be swimming', 'come / swim', 'are coming / swim', 'are coming / are swimming'],
      correctIndex: 0,
      explanation: 'Hành động sẽ đang diễn ra trong tương lai ("will be swimming") khi có hành động khác xen vào ("When they come" — Hiện tại đơn).'
    },
    {
      tenseId: 'future_simple',
      group: 'future',
      source: 'ielts',
      verbInfo: '',
      prompt: 'Tell him I _______ anything with him until I have spoken with my wife.',
      options: ['won\'t discuss', 'haven\'t discussed', 'don\'t discuss', 'didn\'t discuss'],
      correctIndex: 0,
      explanation: 'Mệnh đề sau "until" dùng Hiện tại hoàn thành ("have spoken") chỉ tương lai → mệnh đề chính chia Tương lai đơn phủ định: "won\'t discuss".'
    },
    {
      tenseId: 'future_perfect_continuous',
      group: 'future',
      source: 'ielts',
      verbInfo: '',
      prompt: 'My mom _______ for two days by the time I see her.',
      options: ['will have been travelling', 'has been travelling', 'will has been travelling', 'has been travelled'],
      correctIndex: 0,
      explanation: 'Kết hợp "for two days" + "by the time I see her" → Tương lai hoàn thành tiếp diễn: "will have been travelling" (không dùng "will has").'
    },
    {
      tenseId: 'future_perfect_continuous',
      group: 'future',
      source: 'ielts',
      verbInfo: '',
      prompt: 'I\'m going to retire soon. By the first of next July I _______ here for 25 years.',
      options: ['will have been working', 'have been working', 'had been working', 'have worked'],
      correctIndex: 0,
      explanation: 'Mốc tương lai ("By the first of next July") + khoảng thời gian ("for 25 years") → Tương lai hoàn thành tiếp diễn: "will have been working".'
    },
    {
      tenseId: 'future_simple',
      group: 'future',
      source: 'ielts',
      verbInfo: '',
      prompt: 'Listen! There\'s someone at the door. I _______ the door for you.',
      options: ['will open', 'am going to open', 'am opening', 'open'],
      correctIndex: 0,
      explanation: 'Quyết định tức thời ngay tại thời điểm nói (khi vừa nghe tiếng gõ cửa) dùng Tương lai đơn → "will open".'
    },

    // --- Mixed IELTS Revision (20 câu — từ Exercise 20 & Exercise 21) ---
    {
      tenseId: 'past_continuous',
      group: 'past',
      source: 'ielts',
      verbInfo: 'drive – drove – driven',
      prompt: 'While they _______ to Wyoming, their car ran out of gas.',
      options: ['were driving', 'drove', 'had been driving', 'have driven'],
      correctIndex: 0,
      explanation: 'Hành động đang diễn ra sau "While" ("were driving") thì xe hết xăng giữa đường ("ran out of gas").'
    },
    {
      tenseId: 'past_perfect_continuous',
      group: 'past',
      source: 'ielts',
      verbInfo: '',
      prompt: 'Alice looked much slimmer because she _______ for a few months.',
      options: ['had been dieting', 'has been dieting', 'was dieting', 'diets'],
      correctIndex: 0,
      explanation: 'Kết quả trong quá khứ ("looked much slimmer") từ quá trình ăn kiêng liên tục trước đó ("for a few months") → "had been dieting".'
    },
    {
      tenseId: 'future_perfect',
      group: 'future',
      source: 'ielts',
      verbInfo: 'sell – sold – sold',
      prompt: 'You are too slow. I\'m sure that by the time you phone them, they _______ that car to someone else.',
      options: ['will have sold', 'will sell', 'are going to sell', 'are selling'],
      correctIndex: 0,
      explanation: 'Dấu hiệu "by the time + Hiện tại đơn (phone)" → Tương lai hoàn thành: "will have sold".'
    },
    {
      tenseId: 'future_simple',
      group: 'future',
      source: 'ielts',
      verbInfo: 'send – sent – sent',
      prompt: 'As soon as they _______ my last book, I _______ you a copy with my autograph.',
      options: ['print / will send', 'will print / will send', 'had printed / will send', 'printed / will be sending'],
      correctIndex: 0,
      explanation: 'Cấu trúc "As soon as + Hiện tại đơn (print), S + will + V1 (will send)" — không dùng "will" trong mệnh đề "As soon as".'
    },
    {
      tenseId: 'past_perfect_continuous',
      group: 'past',
      source: 'ielts',
      verbInfo: '',
      prompt: 'Because the children _______ forward to seeing Harry Potter for so long, I took them even though it was really inconvenient for me.',
      options: ['had been looking', 'were looking', 'have been looking', 'looked'],
      correctIndex: 0,
      explanation: 'Mong chờ suốt thời gian dài ("for so long") TRƯỚC khi tôi dẫn đi trong quá khứ ("took them") → Quá khứ hoàn thành tiếp diễn.'
    },
    {
      tenseId: 'past_perfect',
      group: 'past',
      source: 'ielts',
      verbInfo: 'leave – left – left',
      prompt: 'When we _______ at the airport, we _______ that we _______ our passports at the office.',
      options: ['arrived / noticed / had left', 'arrived / had noticed / had left', 'have arrived / noticed / left', 'had arrived / have noticed / have left'],
      correctIndex: 0,
      explanation: 'Đến sân bay và nhận ra (2 hành động quá khứ nối tiếp: "arrived / noticed"), còn việc để quên hộ chiếu xảy ra TRƯỚC đó → "had left".'
    },
    {
      tenseId: 'present_continuous',
      group: 'present',
      source: 'ielts',
      verbInfo: 'go – went – gone',
      prompt: 'Generally he _______ to work by car, but today he _______ by bus because his car is in the garage.',
      options: ['goes / is going', 'went / went', 'was going / is going', 'has been going / goes'],
      correctIndex: 0,
      explanation: 'Thói quen chung ("Generally") chia Hiện tại đơn ("goes"); thay đổi tạm thời hôm nay ("today") chia Hiện tại tiếp diễn ("is going").'
    },
    {
      tenseId: 'past_perfect_continuous',
      group: 'past',
      source: 'ielts',
      verbInfo: '',
      prompt: 'He _______ for over three hours when he finished the report.',
      options: ['had been typing', 'will have typed', 'was typing', 'has been typing'],
      correctIndex: 0,
      explanation: 'Quá trình gõ máy liên tục hơn 3 tiếng ("for over three hours") tính đến lúc hoàn thành báo cáo trong quá khứ ("finished") → "had been typing".'
    },
    {
      tenseId: 'present_perfect_continuous',
      group: 'present',
      source: 'ielts',
      verbInfo: 'leave – left – left',
      prompt: 'Three days ago her boyfriend _______ her, and she _______ continually ever since.',
      options: ['left / has been crying', 'left / is crying', 'had left / cried', 'had left / was crying'],
      correctIndex: 0,
      explanation: 'Vế 1 có "Three days ago" → Quá khứ đơn ("left"); vế 2 có "continually ever since" → Hiện tại hoàn thành tiếp diễn ("has been crying").'
    },
    {
      tenseId: 'present_perfect',
      group: 'present',
      source: 'ielts',
      verbInfo: 'sell – sold – sold',
      prompt: 'This is the first customer we _______ something to today.',
      options: ['have sold', 'sold', 'had sold', 'were selling'],
      correctIndex: 0,
      explanation: 'Cấu trúc "This is the first + N + S + have/has + V3" dùng Hiện tại hoàn thành → "have sold".'
    },
    {
      tenseId: 'present_perfect',
      group: 'present',
      source: 'ielts',
      verbInfo: 'see – saw – seen',
      prompt: 'Yesterday on TV they _______ a heavy shower for today, but I _______ even a single drop yet.',
      options: ['announced / haven\'t seen', 'announced / am not seeing', 'announced / didn\'t see', 'have announced / haven\'t seen'],
      correctIndex: 0,
      explanation: 'Vế 1 có "Yesterday" → Quá khứ đơn ("announced"); vế 2 có "yet" ở hiện tại → Hiện tại hoàn thành ("haven\'t seen").'
    },
    {
      tenseId: 'future_perfect',
      group: 'future',
      source: 'ielts',
      verbInfo: 'forget – forgot – forgotten',
      prompt: 'You don\'t have to worry about the children; they _______ all about this by the end of the semester.',
      options: ['will have forgotten', 'will be forgetting', 'will forget', 'are going to forget'],
      correctIndex: 0,
      explanation: 'Dấu hiệu "by the end of the semester" dùng Tương lai hoàn thành: will + have + V3 ("forgotten").'
    },
    {
      tenseId: 'past_continuous',
      group: 'past',
      source: 'ielts',
      verbInfo: 'steal – stole – stolen',
      prompt: 'While she _______ for her sister outside the supermarket, someone _______ her handbag.',
      options: ['was waiting / stole', 'had to wait / had stolen', 'waited / had been stealing', 'had waited / was stealing'],
      correctIndex: 0,
      explanation: 'Đang đứng chờ ("was waiting") thì bị ai đó giật túi cắt ngang ("stole").'
    },
    {
      tenseId: 'past_perfect',
      group: 'past',
      source: 'ielts',
      verbInfo: 'begin – began – begun',
      prompt: 'The spokesperson _______ her speech yet when an angry audience member _______ shouting at her.',
      options: ['hadn\'t finished / began', 'won\'t finish / begins', 'didn\'t finish / was beginning', 'doesn\'t finish / is beginning'],
      correctIndex: 0,
      explanation: 'Chưa kết thúc bài phát biểu trước thời điểm quá khứ ("hadn\'t finished ... yet") thì khán giả bắt đầu la hét ("began").'
    },
    {
      tenseId: 'present_simple',
      group: 'present',
      source: 'ielts',
      verbInfo: 'have – had – had',
      prompt: 'She says she won\'t phone us until she _______ the information.',
      options: ['has', 'is having', 'will have', 'had'],
      correctIndex: 0,
      explanation: 'Mệnh đề trạng ngữ thời gian tương lai sau "until" dùng Hiện tại đơn ("has"), không dùng "will have".'
    },
    {
      tenseId: 'past_perfect',
      group: 'past',
      source: 'ielts',
      verbInfo: 'be – was/were – been',
      prompt: 'He _______ the mayor of the town for seven years until his death last year.',
      options: ['had been', 'has been', 'would have been', 'will have been'],
      correctIndex: 0,
      explanation: 'Khoảng thời gian 7 năm kéo dài cho đến một mốc trong quá khứ ("until his death last year") → Quá khứ hoàn thành: "had been".'
    },
    {
      tenseId: 'present_perfect_continuous',
      group: 'present',
      source: 'ielts',
      verbInfo: 'put – put – put',
      prompt: 'I _______ coal into the stove. That\'s why my hands are all dirty.',
      options: ['have been putting', 'had put', 'was putting', 'had been putting'],
      correctIndex: 0,
      explanation: 'Giải thích dấu vết hiện tại ("my hands are all dirty") do hành động vừa diễn ra liên tục → Hiện tại hoàn thành tiếp diễn.'
    },
    {
      tenseId: 'present_perfect_continuous',
      group: 'present',
      source: 'ielts',
      verbInfo: 'come – came – come',
      prompt: 'She _______ French since she _______ to Illinois.',
      options: ['has been studying / came', 'had studied / came', 'has studied / has come', 'studied / came'],
      correctIndex: 0,
      explanation: 'Quy tắc chuẩn với "since": trước "since" chia Hiện tại hoàn thành (hoặc HTHT tiếp diễn "has been studying"), sau "since" chia Quá khứ đơn ("came").'
    },
    {
      tenseId: 'present_perfect',
      group: 'present',
      source: 'ielts',
      verbInfo: 'make – made – made',
      prompt: 'Their children _______ lots of new friends since they _______ to that town.',
      options: ['have made / moved', 'were making / have moved', 'made / are moving', 'made / have been moving'],
      correctIndex: 0,
      explanation: 'Trước "since" dùng Hiện tại hoàn thành ("have made"), sau "since" dùng Quá khứ đơn ("moved").'
    },
    {
      tenseId: 'past_perfect',
      group: 'past',
      source: 'ielts',
      verbInfo: 'leave – left – left',
      prompt: 'After the guests _______, she went back into the living room and _______ off the light.',
      options: ['had left / switched', 'left / switched', 'had left / had switched', 'had left / was switching'],
      correctIndex: 0,
      explanation: 'Sau "After" là hành động xảy ra trước → Quá khứ hoàn thành ("had left"); vế chính là 2 hành động nối tiếp trong quá khứ → "went ... and switched".'
    }
  ];

  const ALL_TENSE_QUESTIONS = TENSE_QUESTIONS.concat(IELTS_TENSE_QUESTIONS);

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

  function isVariantPartOf(candidate, answerStr) {
    const c = String(candidate || '').trim().toLowerCase();
    const parts = String(answerStr || '')
      .toLowerCase()
      .split(/\s*\/\s*/)
      .map((p) => p.trim())
      .filter(Boolean);
    return parts.includes(c) || c === String(answerStr || '').trim().toLowerCase();
  }

  function makeSafeWrongForm(v1, v2, v3, fakeReg) {
    const candidates = [
      fakeReg,
      v1.endsWith('e') ? (v1 + 'n') : (v1 + 'en'),
      v1 + 'ied',
      v1 + 't',
      v1 + 'ed'
    ];
    for (let i = 0; i < candidates.length; i++) {
      const c = candidates[i];
      if (c && !isVariantPartOf(c, v2) && !isVariantPartOf(c, v3) && c !== v1) {
        return c;
      }
    }
    return v1 + 'en';
  }

  function pickSimilarV1Distractors(targetV1) {
    const first = String(targetV1 || '').charAt(0).toLowerCase();
    const sameStart = shuffle(IRREGULAR_VERBS.filter((row) => row[0] !== targetV1 && row[0].charAt(0).toLowerCase() === first));
    const out = sameStart.slice(0, 3).map((row) => row[0]);
    while (out.length < 3) {
      const rnd = IRREGULAR_VERBS[Math.floor(Math.random() * IRREGULAR_VERBS.length)];
      if (rnd && rnd[0] !== targetV1 && !out.includes(rnd[0])) out.push(rnd[0]);
    }
    return out;
  }

  function buildSingleIrregularQuestion(v, askForm) {
    const [v1, v2, v3, meaning, fakeReg, tier] = v;
    const isCommon = (tier || 'common') === 'common';
    const tierBadge = isCommon ? '⭐ Thông dụng' : '📚 Ít dùng';
    const wrong1 = makeSafeWrongForm(v1, v2, v3, fakeReg);
    const wrongEn = makeSafeWrongForm(v1, v2, v3, v1.endsWith('e') ? (v1 + 'n') : (v1 + 'en'));
    const ving = toIngForm(v1);
    const vs = toThirdPersonS(v1);
    const verbInfo = v1 + ' – ' + v2 + ' – ' + v3 + ' (' + meaning + ')';
    const speakText = v1 + ', ' + v2.split('/')[0].trim() + ', ' + v3.split('/')[0].trim();

    let mode = askForm || 'v2';
    // Avoid trivial V1 question when V1 === V2 === V3 (e.g. cut – cut – cut)
    if (mode === 'v1' && isVariantPartOf(v1, v2) && isVariantPartOf(v1, v3)) {
      mode = 'pair';
    }

    if (mode === 'v2') {
      const cand = [
        wrong1,
        !isVariantPartOf(v3, v2) ? v3 : wrongEn,
        !isVariantPartOf(v1, v2) ? v1 : vs,
        ving,
        vs
      ].filter((c) => c && !isVariantPartOf(c, v2));
      const opts = pickVerbDistractors(v2, cand);
      return shuffleQuestionOptions({
        tenseId: null,
        group: 'irregular',
        isIrregularDrill: true,
        tier: isCommon ? 'common' : 'rare',
        badge: tierBadge + ' • Cột V2',
        verbInfo,
        verbSpeak: speakText,
        prompt: 'Dạng Quá khứ đơn (cột V2) của động từ "' + v1 + '" (' + meaning + ') là gì?',
        options: opts,
        correctIndex: 0,
        explanation: 'Bảng động từ bất quy tắc: ' + v1 + ' (V1) → ' + v2 + ' (V2) → ' + v3 + ' (V3) — nghĩa: "' + meaning + '".'
      });
    }

    if (mode === 'v3') {
      const cand = [
        !isVariantPartOf(v2, v3) ? v2 : wrong1,
        wrong1,
        wrongEn,
        !isVariantPartOf(v1, v3) ? v1 : vs,
        ving
      ].filter((c) => c && !isVariantPartOf(c, v3));
      const opts = pickVerbDistractors(v3, cand);
      return shuffleQuestionOptions({
        tenseId: null,
        group: 'irregular',
        isIrregularDrill: true,
        tier: isCommon ? 'common' : 'rare',
        badge: tierBadge + ' • Cột V3',
        verbInfo,
        verbSpeak: speakText,
        prompt: 'Dạng Quá khứ phân từ (cột V3) của động từ "' + v1 + '" (' + meaning + ') là gì?',
        options: opts,
        correctIndex: 0,
        explanation: 'Bảng động từ bất quy tắc: ' + v1 + ' (V1) → ' + v2 + ' (V2) → ' + v3 + ' (V3) — nghĩa: "' + meaning + '".'
      });
    }

    if (mode === 'v1') {
      const shownForms = v2 === v3 ? ('"' + v2 + '"') : ('"' + v2 + ' / ' + v3 + '"');
      const opts = [v1].concat(pickSimilarV1Distractors(v1));
      return shuffleQuestionOptions({
        tenseId: null,
        group: 'irregular',
        isIrregularDrill: true,
        tier: isCommon ? 'common' : 'rare',
        badge: tierBadge + ' • Tìm gốc V1',
        verbInfo,
        verbSpeak: speakText,
        prompt: 'Động từ nguyên mẫu (V1) của dạng V2–V3 ' + shownForms + ' (' + meaning + ') là gì?',
        options: opts,
        correctIndex: 0,
        explanation: 'Động từ nguyên mẫu là "' + v1 + '": ' + v1 + ' (V1) → ' + v2 + ' (V2) → ' + v3 + ' (V3) — nghĩa: "' + meaning + '".'
      });
    }

    // mode === 'pair' (V2 – V3 pair)
    const correctPair = v2 + ' – ' + v3;
    const pairCandidates = [
      wrong1 + ' – ' + wrong1,
      v2 !== v3 ? (v3 + ' – ' + v2) : (v2 + ' – ' + wrong1),
      v2 !== v3 ? (v2 + ' – ' + v2) : (wrong1 + ' – ' + v3),
      !isVariantPartOf(v1, v2) ? (v1 + ' – ' + v3) : (v1 + ' – ' + wrong1),
      v2 !== v3 ? (v3 + ' – ' + v3) : (wrongEn + ' – ' + wrongEn)
    ].filter((p) => p && p !== correctPair);
    const pairOpts = [correctPair];
    pairCandidates.forEach((p) => {
      if (!pairOpts.includes(p) && pairOpts.length < 4) pairOpts.push(p);
    });
    while (pairOpts.length < 4) {
      const rnd = IRREGULAR_VERBS[Math.floor(Math.random() * IRREGULAR_VERBS.length)];
      const rp = rnd[1] + ' – ' + rnd[2];
      if (!pairOpts.includes(rp)) pairOpts.push(rp);
    }
    return shuffleQuestionOptions({
      tenseId: null,
      group: 'irregular',
      isIrregularDrill: true,
      tier: isCommon ? 'common' : 'rare',
      badge: tierBadge + ' • Cặp V2 – V3',
      verbInfo,
      verbSpeak: speakText,
      prompt: 'Chọn cặp V2 – V3 đúng của động từ "' + v1 + '" (' + meaning + '):',
      options: pairOpts,
      correctIndex: 0,
      explanation: 'Bảng động từ bất quy tắc: ' + v1 + ' (V1) → ' + v2 + ' (V2) → ' + v3 + ' (V3) — nghĩa: "' + meaning + '".'
    });
  }

  function getIrregularCounts() {
    let common = 0;
    let rare = 0;
    IRREGULAR_VERBS.forEach((v) => {
      if ((v[5] || 'common') === 'common') common++;
      else rare++;
    });
    return { total: IRREGULAR_VERBS.length, common, rare };
  }

  function buildDynamicIrregularFormQuestions(count, tierMode, askForm) {
    const mode = tierMode || 'irregular_common';
    let filteredVerbs = IRREGULAR_VERBS;
    let effectiveForm = askForm || 'mix';

    if (mode === 'irregular_common') {
      filteredVerbs = IRREGULAR_VERBS.filter((v) => (v[5] || 'common') === 'common');
    } else if (mode === 'irregular_rare') {
      filteredVerbs = IRREGULAR_VERBS.filter((v) => v[5] === 'rare');
    } else if (mode === 'irregular_v2') {
      effectiveForm = 'v2';
    } else if (mode === 'irregular_v3') {
      effectiveForm = 'v3';
    }
    if (!filteredVerbs.length) filteredVerbs = IRREGULAR_VERBS;

    const formCycle = effectiveForm === 'mix' ? ['v2', 'v3', 'pair', 'v1'] : [effectiveForm];
    const out = [];
    let round = 0;
    while (out.length < count && filteredVerbs.length > 0) {
      const batch = shuffle(filteredVerbs);
      for (let i = 0; i < batch.length && out.length < count; i++) {
        const form = formCycle[(i + round) % formCycle.length];
        out.push(buildSingleIrregularQuestion(batch[i], form));
      }
      round++;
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

  // Natural semantic verb+object collocations for extra English fill-in-the-blank questions
  // Format: [v1, v2, v3, objectPhrase, isIrregular]
  const ACTION_COLLOCATIONS = [
    ['write', 'wrote', 'written', 'weekly reports in the office', true],
    ['read', 'read', 'read', 'English articles in the library', true],
    ['teach', 'taught', 'taught', 'English grammar at the center', true],
    ['drive', 'drove', 'driven', 'to the city center', true],
    ['draw', 'drew', 'drawn', 'sketches in the art studio', true],
    ['build', 'built', 'built', 'wooden furniture in the workshop', true],
    ['speak', 'spoke', 'spoken', 'English with international visitors', true],
    ['swim', 'swam', 'swum', 'at the community sports center', true],
    ['run', 'ran', 'run', 'around the park lake', true],
    ['sing', 'sang', 'sung', 'acoustic songs on stage', true],
    ['cook', 'cooked', 'cooked', 'dinner for the whole family', false],
    ['study', 'studied', 'studied', 'academic vocabulary', false],
    ['clean', 'cleaned', 'cleaned', 'the conference room', false],
    ['repair', 'repaired', 'repaired', 'old bicycles in the garage', false],
    ['watch', 'watched', 'watched', 'science documentaries', false],
    ['practice', 'practiced', 'practiced', 'piano in the music hall', false],
    ['paint', 'painted', 'painted', 'the garden fence', false],
    ['prepare', 'prepared', 'prepared', 'the project presentation', false],
    ['translate', 'translated', 'translated', 'short stories into Vietnamese', false],
    ['design', 'designed', 'designed', 'educational mobile apps', false],
    ['review', 'reviewed', 'reviewed', 'grammar notes before exams', false],
    ['play', 'played', 'played', 'badminton after work', false],
    ['work', 'worked', 'worked', 'on the new software project', false],
    ['travel', 'traveled', 'traveled', 'by train across the country', false]
  ];

  const SUBJECT_PROFILES = [
    { text: 'She', lower: 'she', pronoun: 'she', plural: false },
    { text: 'He', lower: 'he', pronoun: 'he', plural: false },
    { text: 'My brother', lower: 'my brother', pronoun: 'he', plural: false },
    { text: 'Ms. Lan', lower: 'Ms. Lan', pronoun: 'she', plural: false },
    { text: 'Tom', lower: 'Tom', pronoun: 'he', plural: false },
    { text: 'David', lower: 'David', pronoun: 'he', plural: false },
    { text: 'They', lower: 'they', pronoun: 'they', plural: true },
    { text: 'We', lower: 'we', pronoun: 'we', plural: true },
    { text: 'The students', lower: 'the students', pronoun: 'they', plural: true },
    { text: 'My parents', lower: 'my parents', pronoun: 'they', plural: true }
  ];

  function uniqueFourOptions(correct, candidates) {
    const out = [correct];
    candidates.forEach((c) => {
      if (c && !out.includes(c) && out.length < 4) out.push(c);
    });
    return out;
  }

  function buildSingleTenseVerbDrill(tenseId, collocation, subj) {
    const [v1, v2, v3, objPhrase, isIrregular] = collocation;
    const vs = toThirdPersonS(v1);
    const ving = toIngForm(v1);
    const t = getTenseById(tenseId);
    const badge = t ? (t.nameVi + ' (' + t.nameEn + ')') : '12 Thì';
    const verbInfo = isIrregular ? (v1 + ' – ' + v2 + ' – ' + v3) : '';
    const isPl = Boolean(subj.plural);
    const S = subj.text;
    const sLow = subj.lower;
    const bePres = isPl ? 'are' : 'is';
    const bePresWrong = isPl ? 'is' : 'are';
    const bePast = isPl ? 'were' : 'was';
    const bePastWrong = isPl ? 'was' : 'were';
    const havePres = isPl ? 'have' : 'has';
    const havePresWrong = isPl ? 'has' : 'have';
    const presSimpleCorrect = isPl ? v1 : vs;
    const presSimpleWrong = isPl ? vs : v1;

    const specs = {
      present_simple: {
        correct: presSimpleCorrect,
        distractors: [presSimpleWrong, bePres + ' ' + ving, v2, havePres + ' ' + v3],
        prompt: S + ' usually _______ (' + v1 + ') ' + objPhrase + ' every weekend.',
        explanation: 'Hiện tại đơn (dấu hiệu "usually", "every weekend"): chủ ngữ "' + S + '" → "' + presSimpleCorrect + '".'
      },
      present_continuous: {
        correct: bePres + ' ' + ving,
        distractors: [presSimpleCorrect, bePresWrong + ' ' + ving, bePast + ' ' + ving, v2],
        prompt: 'Look! ' + S + ' _______ (' + v1 + ') ' + objPhrase + ' right now.',
        explanation: 'Hiện tại tiếp diễn (dấu hiệu "Look!", "right now"): ' + S + ' + ' + bePres + ' + V-ing → "' + bePres + ' ' + ving + '".'
      },
      present_perfect: {
        correct: havePres + ' ' + v3,
        distractors: [havePresWrong + ' ' + v3, v2 !== v3 ? (havePres + ' ' + v2) : v2, bePres + ' ' + ving, 'had ' + v3],
        prompt: S + ' _______ (' + v1 + ') ' + objPhrase + ' since 2021.',
        explanation: 'Hiện tại hoàn thành (dấu hiệu "since 2021"): ' + S + ' + ' + havePres + ' + V3/ed → "' + havePres + ' ' + v3 + '".'
      },
      present_perfect_continuous: {
        correct: havePres + ' been ' + ving,
        distractors: [havePresWrong + ' been ' + ving, bePres + ' ' + ving, 'had been ' + ving, v2],
        prompt: S + ' ' + (isPl ? 'are' : 'is') + ' tired now because ' + subj.pronoun + ' _______ (' + v1 + ') ' + objPhrase + ' for three hours.',
        explanation: 'Hiện tại hoàn thành tiếp diễn (kết quả mệt mỏi ở hiện tại + "for three hours"): ' + havePres + ' been + V-ing → "' + havePres + ' been ' + ving + '".'
      },
      past_simple: {
        correct: v2,
        distractors: [presSimpleCorrect, havePres + ' ' + v3, bePres + ' ' + ving, v3 !== v2 ? v3 : (v1 + 'ing')],
        prompt: 'Yesterday afternoon, ' + sLow + ' _______ (' + v1 + ') ' + objPhrase + '.',
        explanation: 'Quá khứ đơn (dấu hiệu "Yesterday afternoon"): dùng V2/ed → "' + v2 + '".'
      },
      past_continuous: {
        correct: bePast + ' ' + ving,
        distractors: [bePastWrong + ' ' + ving, bePres + ' ' + ving, v2, havePres + ' ' + v3],
        prompt: 'At 8 p.m. last night, ' + sLow + ' _______ (' + v1 + ') ' + objPhrase + '.',
        explanation: 'Quá khứ tiếp diễn (giờ cụ thể trong quá khứ "At 8 p.m. last night"): ' + S + ' + ' + bePast + ' + V-ing → "' + bePast + ' ' + ving + '".'
      },
      past_perfect: {
        correct: 'had ' + v3,
        distractors: [havePres + ' ' + v3, bePast + ' ' + ving, presSimpleCorrect, v2 !== v3 ? ('had ' + v2) : ('will have ' + v3)],
        prompt: 'Before the manager arrived, ' + sLow + ' _______ (' + v1 + ') ' + objPhrase + ' for the meeting.',
        explanation: 'Quá khứ hoàn thành (hành động hoàn tất trước mốc quá khứ "Before the manager arrived"): had + V3/ed → "had ' + v3 + '".'
      },
      past_perfect_continuous: {
        correct: 'had been ' + ving,
        distractors: [havePres + ' been ' + ving, bePres + ' ' + ving, 'will have been ' + ving, 'had ' + ving],
        prompt: S + ' _______ (' + v1 + ') ' + objPhrase + ' for two hours before the storm started.',
        explanation: 'Quá khứ hoàn thành tiếp diễn (quá trình liên tục "for two hours" trước mốc quá khứ "before the storm started"): had been + V-ing → "had been ' + ving + '".'
      },
      future_simple: {
        correct: 'will ' + v1,
        distractors: [v2, 'will ' + ving, havePres + ' ' + v3, 'will ' + vs],
        prompt: 'I think ' + sLow + ' _______ (' + v1 + ') ' + objPhrase + ' next week.',
        explanation: 'Tương lai đơn (dự đoán "I think ... next week"): will + V1 nguyên mẫu → "will ' + v1 + '".'
      },
      future_continuous: {
        correct: 'will be ' + ving,
        distractors: ['will ' + ving, v2, bePast + ' ' + ving, 'will have ' + v3],
        prompt: 'At 9 a.m. tomorrow, ' + sLow + ' _______ (' + v1 + ') ' + objPhrase + '.',
        explanation: 'Tương lai tiếp diễn (giờ cụ thể trong tương lai "At 9 a.m. tomorrow"): will + be + V-ing → "will be ' + ving + '".'
      },
      future_perfect: {
        correct: 'will have ' + v3,
        distractors: ['will ' + v1, v2, 'had ' + v3, v2 !== v3 ? ('will have ' + v2) : (havePres + ' ' + v3)],
        prompt: 'By 6 p.m. tomorrow, ' + sLow + ' _______ (' + v1 + ') ' + objPhrase + '.',
        explanation: 'Tương lai hoàn thành (mốc hoàn tất "By 6 p.m. tomorrow"): will + have + V3/ed → "will have ' + v3 + '".'
      },
      future_perfect_continuous: {
        correct: 'will have been ' + ving,
        distractors: ['will be ' + ving, havePres + ' been ' + ving, 'had been ' + ving, 'will have ' + ving],
        prompt: 'By next September, ' + sLow + ' _______ (' + v1 + ') ' + objPhrase + ' for five years.',
        explanation: 'Tương lai hoàn thành tiếp diễn ("By next September" + "for five years"): will + have + been + V-ing → "will have been ' + ving + '".'
      }
    };

    const spec = specs[tenseId] || specs.present_simple;
    return shuffleQuestionOptions({
      tenseId,
      group: t ? t.group : 'present',
      badge,
      verbInfo,
      prompt: spec.prompt,
      options: uniqueFourOptions(spec.correct, spec.distractors),
      correctIndex: 0,
      explanation: spec.explanation
    });
  }

  function buildDynamicTenseDrills(tenseIds, needed) {
    if (needed <= 0 || !tenseIds.length) return [];
    const combos = [];
    ACTION_COLLOCATIONS.forEach((col) => {
      SUBJECT_PROFILES.forEach((subj) => {
        combos.push({ col, subj });
      });
    });
    const shuffledCombos = shuffle(combos);
    const out = [];
    for (let i = 0; i < needed; i++) {
      const tid = tenseIds[i % tenseIds.length];
      const pair = shuffledCombos[i % shuffledCombos.length];
      out.push(buildSingleTenseVerbDrill(tid, pair.col, pair.subj));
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

    if (
      topic === 'irregular_all' ||
      topic === 'irregular_common' ||
      topic === 'irregular_rare' ||
      topic === 'irregular_v2' ||
      topic === 'irregular_v3' ||
      topic === 'irregular_context' ||
      topic === 'irregular_forms'
    ) {
      const normalizedTier = topic === 'irregular_forms' || topic === 'irregular_context' ? 'irregular_all' : topic;
      return buildDynamicIrregularFormQuestions(count, normalizedTier, opts.askForm || 'mix').slice(0, count);
    }

    if (topic === 'ielts_tenses') {
      const ieltsPool = IELTS_TENSE_QUESTIONS.map((q) => {
        const t = getTenseById(q.tenseId);
        return shuffleQuestionOptions(Object.assign({}, q, {
          badge: '📘 IELTS • ' + (t ? (t.nameVi + ' (' + t.nameEn + ')') : '12 Thì')
        }));
      });
      return shuffle(ieltsPool).slice(0, Math.min(count, ieltsPool.length));
    }

    const singleTense = getTenseById(topic);
    if (singleTense) {
      const curated = ALL_TENSE_QUESTIONS.filter((q) => q.tenseId === topic).map((q) =>
        shuffleQuestionOptions(Object.assign({}, q, {
          badge: (q.source === 'ielts' ? '📘 IELTS • ' : '') + singleTense.nameVi + ' (' + singleTense.nameEn + ')'
        }))
      );
      const extraNeeded = Math.max(0, count - curated.length);
      pool = curated.concat(buildDynamicTenseDrills([topic], extraNeeded));
      return shuffle(pool).slice(0, Math.min(count, pool.length));
    }

    if (topic === 'present' || topic === 'past' || topic === 'future') {
      const curated = ALL_TENSE_QUESTIONS.filter((q) => q.group === topic).map((q) => {
        const t = getTenseById(q.tenseId);
        return shuffleQuestionOptions(Object.assign({}, q, {
          badge: (q.source === 'ielts' ? '📘 IELTS • ' : '') + (t ? (t.nameVi + ' (' + t.nameEn + ')') : '12 Thì')
        }));
      });
      const groupTenseIds = TENSES.filter((t) => t.group === topic).map((t) => t.id);
      const extraNeeded = Math.max(0, count - curated.length);
      pool = curated.concat(buildDynamicTenseDrills(groupTenseIds, extraNeeded));
      return shuffle(pool).slice(0, Math.min(count, pool.length));
    }

    const curatedAll = ALL_TENSE_QUESTIONS.map((q) => {
      const t = getTenseById(q.tenseId);
      return shuffleQuestionOptions(Object.assign({}, q, {
        badge: (q.source === 'ielts' ? '📘 IELTS • ' : '') + (t ? (t.nameVi + ' (' + t.nameEn + ')') : '12 Thì')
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
    getIrregularCounts,
    getTenseById,
    buildGrammarQuizPool
  };
})(window);
