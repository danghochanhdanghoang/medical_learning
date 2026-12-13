import type { AppData, ClinicalCase, ClinicalTest, KnowledgeCard, QuizQuestion } from './types';

const shoulderLessonId = 'lesson-shoulder-cuff';
const source = 'Mẫu học tập – cần đối chiếu giáo trình và tài liệu của cơ sở đào tạo.';

const test = (id: string, name: string, target: string, position: string, procedure: string, positiveFinding: string, interpretation: string, limitations: string): ClinicalTest => ({
  id, name, target, position, procedure, positiveFinding, interpretation, limitations,
});

const cards: KnowledgeCard[] = [
  {
    id: 'muscle-supra', lessonId: shoulderLessonId, title: 'Cơ trên gai (Supraspinatus)', kind: 'muscle',
    origin: 'Hố trên gai xương vai.',
    insertion: 'Diện trên củ lớn xương cánh tay.',
    pathway: 'Gân đi từ hố trên gai hướng ra ngoài, chạy dưới mỏm cùng vai và phía trên chỏm xương cánh tay, sau đó bám vào diện trên củ lớn.',
    function: 'Hỗ trợ khởi đầu động tác dạng vai và tiếp tục hỗ trợ dạng vai; góp phần ép, giữ vững chỏm xương cánh tay trong ổ chảo.',
    innervation: 'Thần kinh trên vai (suprascapular nerve), chủ yếu C5–C6.',
    tests: [
      test('jobe', 'Jobe / Empty Can', 'Chủ yếu cơ/gân trên gai.', 'Ngồi hoặc đứng. Nâng tay khoảng 90° trong mặt phẳng xương vai; xoay trong để ngón cái hướng xuống.', 'Người khám tạo lực đẩy cánh tay xuống; người bệnh giữ tư thế và chống lại lực cản.', 'Đau hoặc yếu khi chống lực, đặc biệt khi so sánh với bên đối diện.', 'Gợi ý giảm chức năng hoặc tổn thương vùng gân trên gai trong bối cảnh phù hợp.', 'Đau và yếu có thể chịu ảnh hưởng bởi nhiều cấu trúc; không dùng đơn độc để kết luận rách gân.'),
      test('full-can', 'Full Can', 'Chủ yếu cơ/gân trên gai.', 'Tay nâng trong mặt phẳng xương vai khoảng 90°, ngón cái hướng lên.', 'Người khám tạo lực đẩy xuống trong khi người bệnh chống lại.', 'Đau hoặc yếu khi giữ tư thế chống lực.', 'Có thể dùng như một biến thể đánh giá cơ/gân trên gai.', 'Cần kết hợp bệnh sử, ROM, sức cơ và các nghiệm pháp khác.'),
    ],
    memoryHook: 'Trên gai: gân đi dưới mỏm cùng vai; hỗ trợ dạng vai; nhớ Jobe.',
    commonConfusion: 'Không nhầm diện bám tận của cơ trên gai với cơ dưới gai và cơ tròn bé: cả ba bám vào các diện khác nhau của củ lớn.',
    source, status: 'needs-verification', notes: '', imageUrl: '/shoulder-reference.webp',
  },
  {
    id: 'muscle-infra', lessonId: shoulderLessonId, title: 'Cơ dưới gai (Infraspinatus)', kind: 'muscle',
    origin: 'Hố dưới gai xương vai.',
    insertion: 'Diện giữa củ lớn xương cánh tay.',
    pathway: 'Gân đi từ mặt sau xương vai hướng ra ngoài, qua phía sau khớp ổ chảo – cánh tay và bám vào diện giữa củ lớn.',
    function: 'Xoay ngoài cánh tay; đồng thời góp phần ổn định chỏm xương cánh tay.',
    innervation: 'Thần kinh trên vai (suprascapular nerve), chủ yếu C5–C6.',
    tests: [
      test('resisted-er', 'Xoay ngoài chống lực (Resisted External Rotation)', 'Chủ yếu cơ dưới gai và cơ tròn bé.', 'Khuỷu gấp 90°, cánh tay sát thân; có thể đặt khăn cuộn giữa khuỷu và thân.', 'Yêu cầu người bệnh xoay ngoài trong khi người khám tạo lực cản theo hướng xoay trong.', 'Đau hoặc yếu khi xoay ngoài chống lực.', 'Đánh giá chức năng nhóm cơ xoay ngoài; cần phân biệt đau, yếu và hạn chế vận động.', 'Không cô lập hoàn toàn từng cơ trong nhóm xoay ngoài.'),
      test('er-lag', 'External Rotation Lag Sign', 'Nhóm cơ xoay ngoài, thường chú ý cơ dưới gai.', 'Người khám đưa vai bệnh nhân đến tư thế xoay ngoài thụ động phù hợp, khuỷu gấp.', 'Yêu cầu người bệnh giữ tư thế xoay ngoài khi người khám buông hỗ trợ.', 'Cánh tay tự trôi về xoay trong, không giữ được tư thế.', 'Có thể gợi ý suy giảm chức năng gân/cơ xoay ngoài trong bối cảnh phù hợp.', 'Cần lưu ý đau, cứng khớp và khả năng hợp tác của người bệnh.'),
    ],
    memoryHook: 'Dưới gai: nằm phía sau; xoay ngoài; thần kinh trên vai.',
    commonConfusion: 'Cơ dưới gai và cơ trên gai cùng nhận thần kinh trên vai nhưng chức năng chính khác nhau.',
    source, status: 'needs-verification', notes: '', imageUrl: '',
  },
  {
    id: 'muscle-teres-minor', lessonId: shoulderLessonId, title: 'Cơ tròn bé (Teres Minor)', kind: 'muscle',
    origin: 'Phần trên của bờ ngoài xương vai (mặt sau).',
    insertion: 'Diện dưới củ lớn xương cánh tay.',
    pathway: 'Cơ đi chếch ra ngoài và lên trên ở mặt sau khớp vai; gân bám vào diện dưới củ lớn.',
    function: 'Xoay ngoài cánh tay, hỗ trợ khép cánh tay và góp phần ổn định khớp ổ chảo – cánh tay.',
    innervation: 'Thần kinh nách (axillary nerve), chủ yếu C5–C6.',
    tests: [
      test('hornblower', 'Hornblower’s Sign', 'Thường dùng để đánh giá chức năng cơ tròn bé trong bối cảnh nghi yếu xoay ngoài khi dạng vai.', 'Vai dạng khoảng 90°, khuỷu gấp; tư thế có thể điều chỉnh theo khả năng người bệnh.', 'Yêu cầu người bệnh xoay ngoài cánh tay, đưa bàn tay lên gần miệng; người khám quan sát khả năng thực hiện và duy trì.', 'Không thể thực hiện hoặc duy trì xoay ngoài ở tư thế này, có thể xuất hiện bù trừ.', 'Gợi ý suy giảm chức năng cơ tròn bé/nhóm xoay ngoài trong bối cảnh phù hợp.', 'Kết quả chịu ảnh hưởng của đau, cứng khớp và các cơ xoay ngoài khác.'),
    ],
    memoryHook: 'Tròn bé: xoay ngoài; thần kinh nách; nhớ Hornblower.',
    commonConfusion: 'Cơ tròn bé nhận thần kinh nách, khác với cơ trên gai và dưới gai nhận thần kinh trên vai.',
    source, status: 'needs-verification', notes: '', imageUrl: '',
  },
  {
    id: 'muscle-subscap', lessonId: shoulderLessonId, title: 'Cơ dưới vai (Subscapularis)', kind: 'muscle',
    origin: 'Hố dưới vai ở mặt trước xương vai.',
    insertion: 'Mấu củ bé xương cánh tay.',
    pathway: 'Gân đi từ mặt trước xương vai hướng ra ngoài, chạy ở phía trước khớp ổ chảo – cánh tay và bám vào mấu củ bé.',
    function: 'Xoay trong cánh tay; hỗ trợ khép và góp phần ổn định phía trước khớp ổ chảo – cánh tay.',
    innervation: 'Thần kinh dưới vai trên và dưới (upper and lower subscapular nerves), các rễ chủ yếu C5–C7.',
    tests: [
      test('lift-off', 'Lift-off Test', 'Cơ dưới vai.', 'Mu bàn tay đặt ở vùng thắt lưng phía sau; chỉ thực hiện nếu người bệnh đủ tầm vận động.', 'Yêu cầu người bệnh đưa bàn tay rời khỏi lưng; có thể thêm lực cản nhẹ.', 'Không thể nhấc tay khỏi lưng hoặc yếu/đau rõ khi chống lực.', 'Gợi ý giảm chức năng cơ dưới vai trong bối cảnh phù hợp.', 'Không phù hợp nếu người bệnh không thể đưa tay ra sau lưng do đau hoặc hạn chế ROM.'),
      test('belly-press', 'Belly-Press Test', 'Cơ dưới vai.', 'Lòng bàn tay đặt trước bụng, khuỷu tay hướng ra trước.', 'Yêu cầu người bệnh ép bàn tay vào bụng, cố giữ khuỷu tay ở trước thân.', 'Khuỷu tay tụt ra sau hoặc người bệnh phải gập cổ tay/duỗi vai để bù trừ.', 'Gợi ý suy giảm chức năng cơ dưới vai.', 'Cần quan sát bù trừ và so sánh hai bên; không kết luận từ một dấu hiệu đơn lẻ.'),
      test('bear-hug', 'Bear-Hug Test', 'Cơ dưới vai.', 'Đặt bàn tay lên vai đối diện, khuỷu tay hướng ra trước.', 'Người khám cố kéo bàn tay khỏi vai; người bệnh giữ bàn tay áp vào vai.', 'Yếu hoặc không giữ được bàn tay áp vào vai khi có lực kéo.', 'Có thể hỗ trợ đánh giá chức năng cơ dưới vai.', 'Kết quả cần được diễn giải cùng các nghiệm pháp khác và bối cảnh lâm sàng.'),
    ],
    memoryHook: 'Dưới vai: nằm trước; xoay trong; bám mấu củ bé; nhớ Lift-off/Belly-Press/Bear-Hug.',
    commonConfusion: 'Cơ dưới vai là cơ chóp xoay duy nhất bám vào mấu củ bé; ba cơ còn lại bám vào các diện của củ lớn.',
    source, status: 'needs-verification', notes: '', imageUrl: '',
  },
];

const questions: QuizQuestion[] = [
  { id: 'q1', lessonId: shoulderLessonId, prompt: 'Gân cơ nào đi dưới mỏm cùng vai trước khi bám tận?', options: ['Cơ trên gai', 'Cơ dưới gai', 'Cơ tròn bé', 'Cơ dưới vai'], answerIndex: 0, explanation: 'Gân cơ trên gai đi dưới mỏm cùng vai và phía trên chỏm xương cánh tay trước khi bám vào diện trên củ lớn.', relatedCardIds: ['muscle-supra'] },
  { id: 'q2', lessonId: shoulderLessonId, prompt: 'Cơ nào bám tận vào mấu củ bé xương cánh tay?', options: ['Cơ trên gai', 'Cơ dưới gai', 'Cơ tròn bé', 'Cơ dưới vai'], answerIndex: 3, explanation: 'Gân cơ dưới vai bám tận vào mấu củ bé. Ba cơ chóp xoay còn lại bám vào các diện của củ lớn.', relatedCardIds: ['muscle-subscap'] },
  { id: 'q3', lessonId: shoulderLessonId, prompt: 'Chức năng vận động chính của cơ dưới gai là gì?', options: ['Xoay trong', 'Xoay ngoài', 'Gấp khuỷu', 'Duỗi cổ tay'], answerIndex: 1, explanation: 'Cơ dưới gai là một cơ quan trọng tham gia xoay ngoài cánh tay và ổn định khớp vai.', relatedCardIds: ['muscle-infra'] },
  { id: 'q4', lessonId: shoulderLessonId, prompt: 'Jobe / Empty Can chủ yếu được dùng để đánh giá cơ nào?', options: ['Cơ dưới vai', 'Cơ tròn bé', 'Cơ trên gai', 'Cơ nhị đầu cánh tay'], answerIndex: 2, explanation: 'Jobe / Empty Can thường dùng để đánh giá cơ/gân trên gai. Đau hoặc yếu là dấu hiệu cần diễn giải cùng các dữ kiện khác.', relatedCardIds: ['muscle-supra'] },
  { id: 'q5', lessonId: shoulderLessonId, prompt: 'Nhóm nghiệm pháp nào thường dùng để đánh giá cơ dưới vai?', options: ['Lift-off, Belly-Press, Bear-Hug', 'Neer, Hawkins-Kennedy', 'Speed, Yergason', 'Apprehension, Relocation'], answerIndex: 0, explanation: 'Lift-off, Belly-Press và Bear-Hug là các nghiệm pháp thường dùng đánh giá chức năng cơ dưới vai.', relatedCardIds: ['muscle-subscap'] },
  { id: 'q6', lessonId: shoulderLessonId, prompt: 'Cơ trên gai và cơ dưới gai nhận chi phối thần kinh chủ yếu từ đâu?', options: ['Thần kinh nách', 'Thần kinh trên vai', 'Thần kinh quay', 'Thần kinh cơ bì'], answerIndex: 1, explanation: 'Cả cơ trên gai và cơ dưới gai nhận chi phối từ thần kinh trên vai, chủ yếu C5–C6.', relatedCardIds: ['muscle-supra', 'muscle-infra'] },
  { id: 'q7', lessonId: shoulderLessonId, prompt: 'Cơ tròn bé nhận chi phối thần kinh nào?', options: ['Thần kinh nách', 'Thần kinh trên vai', 'Thần kinh giữa', 'Thần kinh trụ'], answerIndex: 0, explanation: 'Cơ tròn bé nhận chi phối từ thần kinh nách, chủ yếu C5–C6.', relatedCardIds: ['muscle-teres-minor'] },
  { id: 'q8', lessonId: shoulderLessonId, prompt: 'Khi AROM hạn chế nhiều hơn PROM, nhận định nào phù hợp nhất?', options: ['Có thể liên quan đau, yếu cơ hoặc kiểm soát vận động', 'Chắc chắn là đông cứng khớp vai', 'Chắc chắn đứt hoàn toàn gân', 'Không cần khám thêm'], answerIndex: 0, explanation: 'AROM hạn chế nhiều hơn PROM có thể liên quan đau, yếu cơ hoặc kiểm soát vận động. Không đủ dữ kiện để kết luận một chẩn đoán.', relatedCardIds: [] },
  { id: 'q9', lessonId: shoulderLessonId, prompt: 'Khi cả AROM và PROM đều hạn chế, hướng suy luận nào cần được cân nhắc?', options: ['Chỉ yếu cơ đơn thuần', 'Có thể có hạn chế cấu trúc khớp/bao khớp', 'Luôn là tổn thương thần kinh quay', 'Không liên quan khớp vai'], answerIndex: 1, explanation: 'Cả AROM và PROM cùng hạn chế có thể gợi ý hạn chế cấu trúc khớp hoặc bao khớp; cần xem kiểu hạn chế và bối cảnh lâm sàng.', relatedCardIds: [] },
  { id: 'q10', lessonId: shoulderLessonId, prompt: 'Một nghiệm pháp đơn lẻ dương tính có đủ để xác định rách gân chóp xoay không?', options: ['Có, luôn luôn', 'Không, cần phối hợp bệnh sử và nhiều dấu hiệu khám', 'Chỉ cần làm một lần', 'Chỉ cần so sánh với cổ tay'], answerIndex: 1, explanation: 'Không nên dùng một nghiệm pháp đơn lẻ để tự xác định chẩn đoán. Cần phối hợp bệnh sử, ROM, sức cơ và các nghiệm pháp phù hợp.', relatedCardIds: [] },
];

const cases: ClinicalCase[] = [
  { id: 'case1', lessonId: shoulderLessonId, title: 'Ca 1 – Đau khi dạng vai', scenario: 'Người bệnh đau mặt ngoài vai khi nâng tay sang bên. Khi khám, đau và yếu khi giữ tay ở tư thế dạng trong mặt phẳng xương vai chống lại lực đẩy xuống.', prompt: 'Nghiệm pháp nào phù hợp để đánh giá cơ trên gai?', options: ['Jobe / Empty Can', 'Belly-Press', 'Lift-off', 'Hornblower’s Sign'], answerIndex: 0, explanation: 'Jobe / Empty Can đánh giá chủ yếu cơ/gân trên gai. Kết quả cần đặt trong tổng thể bệnh sử và khám vai.', relatedCardIds: ['muscle-supra'] },
  { id: 'case2', lessonId: shoulderLessonId, title: 'Ca 2 – Khó giữ xoay trong', scenario: 'Người bệnh đặt lòng bàn tay lên bụng và được yêu cầu ép bàn tay vào bụng. Khi thực hiện, khuỷu tay tụt ra sau và người bệnh phải bù trừ.', prompt: 'Nghiệm pháp nào đang được mô tả?', options: ['Xoay ngoài chống lực', 'Belly-Press', 'Jobe', 'Neer'], answerIndex: 1, explanation: 'Belly-Press đánh giá chức năng cơ dưới vai. Khuỷu tay tụt ra sau có thể là dấu hiệu bù trừ.', relatedCardIds: ['muscle-subscap'] },
];

export function createSeedData(): AppData {
  return {
    version: 1,
    courses: [{ id: 'course-phcn', title: 'Phục hồi chức năng', description: 'Giải phẫu chức năng, khám lâm sàng và phục hồi chức năng.' }],
    lessons: [{ id: shoulderLessonId, courseId: 'course-phcn', title: 'Viêm quanh khớp vai – giải phẫu chóp xoay và khám lâm sàng', description: 'Học nguyên ủy, bám tận, đường đi gân, chức năng, thần kinh chi phối và nghiệm pháp khám.', createdAt: Date.now() }],
    cards: structuredClone(cards), questions: structuredClone(questions), cases: structuredClone(cases), reviews: {}, sessions: [], settings: { dailyTarget: 15 },
  };
}
