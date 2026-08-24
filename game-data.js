/**
 * NỘI DUNG GAME "GIA ĐÌNH HẠNH PHÚC TRONG THỜI KỲ QUÁ ĐỘ"
 * Bám giáo trình Chủ nghĩa xã hội khoa học (2021), Chương 7, tr.239–268
 *
 * ===== CÁCH SỬA NỘI DUNG =====
 * Mỗi vòng là 1 object trong mảng ROUNDS bên dưới.
 *   type    : 'situation' (tình huống) | 'theory' (câu lý thuyết = event) | 'case' (case ông Hùng)
 *   seconds : thời gian trả lời
 *   options : mảng 4 phương án.
 *             - Vòng tình huống : mỗi phương án có e = [kinh tế, hạnh phúc, giáo dục]
 *             - Vòng lý thuyết  : phương án đúng đặt correct: true
 *   lesson  : câu liên hệ giáo trình, hiện lên màn hình sau khi công bố kết quả
 *
 * Cứ 3 vòng tình huống thì có 1 vòng lý thuyết (vòng 4, 8, 12).
 * Vòng lý thuyết trả lời đúng được cộng CẢ 3 chỉ số.
 * 3 vòng cuối là case ông Hùng, hệ số x3.
 */

// Điểm thưởng khi trả lời đúng câu lý thuyết (cộng đều cả 3 chỉ số)
const THEORY_BONUS = 12;
// Điểm thưởng mỗi câu đúng ở vòng case ông Hùng (đã nhân hệ số 3)
const CASE_BONUS = 15;

// Thưởng TỐC ĐỘ ở vòng sự kiện: trả lời càng sớm cộng càng nhiều, tối đa bằng
// con số dưới đây, giảm tuyến tính về 0 khi hết giờ.
// Đây là phần cộng THÊM lên trên mức cơ bản ở trên — đội trả lời đúng mà chậm
// vẫn nhận đủ mức cũ, không ai bị thiệt đi so với trước.
const THEORY_SPEED_BONUS = 6;
const CASE_SPEED_BONUS = 8;

const ROUNDS = [
  /* ============ VÒNG 1 ============ */
  {
    type: 'situation',
    tag: 'Chăm sóc người cao tuổi',
    seconds: 30,
    title: 'Ông bà không kham nổi việc đưa đón cháu',
    text: 'Ông bà 68 tuổi, sức khoẻ giảm rõ rệt, không còn đủ sức đưa đón hai cháu đi học mỗi ngày. Gia đình bạn quyết định thế nào?',
    options: [
      { key: 'A', text: 'Vẫn để ông bà đưa đón như cũ, đó là "nếp nhà", con cái không can thiệp', e: [5, -12, -5] },
      { key: 'B', text: 'Thuê xe đưa đón, thông báo cho ông bà là từ nay ông bà nghỉ', e: [-10, -4, 0] },
      { key: 'C', text: 'Họp gia đình hỏi ý ông bà trước; thuê xe đưa đón nhưng ông bà vẫn ra cổng đón cháu mỗi chiều', e: [-5, 15, 10] },
      { key: 'D', text: 'Mai nghỉ việc ở nhà lo toàn bộ', e: [-20, 4, 0] }
    ],
    best: 'C',
    lesson: 'Phương án C đúng ở chỗ giữ được **quyền quyết định** cho ông bà. Trong gia đình mới, người cao tuổi là **chủ thể** có quyền quyết định về đời sống của mình, không phải đối tượng được sắp đặt. Phương án D còn đẩy gánh nặng chăm sóc lên vai người phụ nữ — đi ngược tinh thần giải phóng phụ nữ khỏi lao động gia đình nặng nhọc.'
  },

  /* ============ VÒNG 2 ============ */
  {
    type: 'situation',
    tag: 'Bình đẳng giới',
    seconds: 30,
    title: 'Ai làm việc nhà?',
    text: 'Hai vợ chồng cùng đi làm 8 tiếng như nhau. Về đến nhà, việc bếp núc – giặt giũ – dọn dẹp chia thế nào?',
    options: [
      { key: 'A', text: 'Vợ lo hết, vì "đàn ông không quen bếp núc"', e: [0, -15, -5] },
      { key: 'B', text: 'Chia đôi theo lịch cụ thể dán ở bếp, con lớn cũng có phần việc', e: [0, 15, 10] },
      { key: 'C', text: 'Thuê giúp việc toàn thời gian, hai vợ chồng dồn sức tăng ca', e: [-15, -5, -5] },
      { key: 'D', text: 'Ai rảnh người đó làm, không quy định gì cả', e: [0, 0, -2] }
    ],
    best: 'B',
    lesson: 'Đây là **chế độ hôn nhân tiến bộ**: vợ chồng bình đẳng, có nghĩa vụ và quyền ngang nhau. Cho con tham gia việc nhà còn thực hiện luôn **chức năng nuôi dưỡng, giáo dục** — dạy con lao động và trách nhiệm. Phương án A là tàn dư của tư tưởng gia trưởng cần xoá bỏ.'
  },

  /* ============ VÒNG 3 ============ */
  {
    type: 'situation',
    tag: 'Nuôi dạy con cái',
    seconds: 30,
    title: 'Con xin học thêm 3 môn',
    text: 'Con đang học lớp 8, xin học thêm 3 môn để thi trường chuyên. Học phí bằng khoảng 1/3 thu nhập cả nhà.',
    options: [
      { key: 'A', text: 'Đồng ý cả 3 môn, cắt mọi khoản chi khác của gia đình', e: [-20, -6, 15] },
      { key: 'B', text: 'Bàn với con, chọn 1 môn con yếu nhất; 2 môn còn lại tự học, bố mẹ kèm 30 phút mỗi tối', e: [-7, 10, 12] },
      { key: 'C', text: 'Từ chối: "ngày xưa bố mẹ có học thêm đâu mà vẫn nên người"', e: [0, -10, -12] },
      { key: 'D', text: 'Vay tiền cho con học đủ cả 3 môn', e: [-25, -10, 15] }
    ],
    best: 'B',
    lesson: 'Giáo dục gia đình đã được **xã hội hoá** — nhà trường và dịch vụ giáo dục gánh phần lớn. Nhưng gia đình vẫn là **chủ thể giáo dục đầu tiên và suốt đời**. Việc bố mẹ kèm con 30 phút mỗi tối chính là giữ lại phần mà không dịch vụ nào thay được. Phương án A và D bỏ quên **chức năng kinh tế và tổ chức tiêu dùng**: chi tiêu vượt khả năng thì cả nhà cùng khổ.'
  },

  /* ============ VÒNG 4 — LÝ THUYẾT (EVENT) ============ */
  {
    type: 'theory',
    tag: 'Bồi dưỡng kiến thức gia đình',
    seconds: 20,
    title: 'Câu 1 — Khái niệm gia đình',
    text: 'Gia đình được hình thành, duy trì và củng cố chủ yếu dựa trên MẤY quan hệ cơ bản?',
    options: [
      { key: 'A', text: '2 quan hệ: hôn nhân và huyết thống' },
      { key: 'B', text: '3 quan hệ: hôn nhân, huyết thống và nuôi dưỡng', correct: true },
      { key: 'C', text: '4 quan hệ: hôn nhân, huyết thống, nuôi dưỡng và kinh tế' },
      { key: 'D', text: '3 quan hệ: hôn nhân, huyết thống và kinh tế' }
    ],
    lesson: 'Ba quan hệ cơ bản: **hôn nhân** (quan hệ khởi đầu), **huyết thống** (cha mẹ – con cái, giữa các thế hệ), **nuôi dưỡng** (nghĩa vụ vật chất và tinh thần, được pháp luật thừa nhận). Lưu ý quan hệ nuôi dưỡng là quan hệ **hai chiều**: cha mẹ nuôi con khi con nhỏ, con phụng dưỡng cha mẹ khi cha mẹ già.'
  },

  /* ============ VÒNG 5 ============ */
  {
    type: 'situation',
    tag: 'Cân bằng công việc – gia đình',
    seconds: 30,
    title: 'Cơ hội thăng chức',
    text: 'Bạn được đề nghị thăng chức, lương tăng 40%, nhưng phải đi công tác 2 tuần mỗi tháng.',
    options: [
      { key: 'A', text: 'Nhận ngay, cơ hội hiếm có, gia đình sẽ thông cảm', e: [20, -15, -6] },
      { key: 'B', text: 'Nhận, nhưng thoả thuận rút còn 1 tuần/tháng và gọi video với con mỗi tối', e: [12, 5, 2] },
      { key: 'C', text: 'Từ chối để ở bên gia đình', e: [-5, 8, 0] },
      { key: 'D', text: 'Nhận và bắt cả nhà chuyển theo nơi công tác', e: [15, -6, -10] }
    ],
    best: 'B',
    lesson: 'Gia đình là **tế bào của xã hội** nhưng cũng là **tổ ấm mang lại giá trị hạnh phúc**. Phát triển kinh tế hộ gia đình là một trong bốn phương hướng xây dựng gia đình Việt Nam, nên phương án C không phải lúc nào cũng tối ưu. Vấn đề là **thương lượng**, không phải hy sinh một chiều.'
  },

  /* ============ VÒNG 6 ============ */
  {
    type: 'situation',
    tag: 'Con nghiện mạng xã hội',
    seconds: 30,
    title: 'Con dùng điện thoại 6 tiếng mỗi ngày',
    text: 'Con 14 tuổi dùng điện thoại trung bình 6 tiếng/ngày, điểm số sa sút, ít nói chuyện với cả nhà.',
    options: [
      { key: 'A', text: 'Tịch thu điện thoại, cấm hoàn toàn', e: [0, -12, 5] },
      { key: 'B', text: 'Cùng con lập thoả thuận giờ dùng; bố mẹ cũng cất điện thoại trong bữa cơm', e: [0, 12, 12] },
      { key: 'C', text: 'Kệ, "lớn lên khắc tự biết điều chỉnh"', e: [0, -5, -15] },
      { key: 'D', text: 'Thuê gia sư kèm cặp, còn chuyện điện thoại thì không nhắc tới', e: [-12, -5, 8] }
    ],
    best: 'B',
    lesson: 'Chức năng **nuôi dưỡng, giáo dục** không thực hiện được bằng mệnh lệnh. Gia đình giáo dục con chủ yếu bằng **nêu gương và lối sống hằng ngày** — bố mẹ cất điện thoại thì lời nói mới có trọng lượng. Đây cũng là **chức năng thoả mãn nhu cầu tâm sinh lý**: đứa trẻ tìm đến mạng xã hội thường vì thiếu kết nối trong chính gia đình mình.'
  },

  /* ============ VÒNG 7 ============ */
  {
    type: 'situation',
    tag: 'Người thân gặp vấn đề sức khoẻ',
    seconds: 30,
    title: 'Bà nội nhập viện',
    text: 'Bà nội nhập viện 2 tuần, cần người trực đêm. Cả nhà ai cũng bận đi làm.',
    options: [
      { key: 'A', text: 'Thuê người chăm hoàn toàn, cả nhà đi làm bình thường', e: [-15, -12, 0] },
      { key: 'B', text: 'Con cháu chia ca trực đêm, ban ngày thuê thêm điều dưỡng', e: [-8, 15, 5] },
      { key: 'C', text: 'Mai nghỉ việc hẳn để trực toàn bộ', e: [-18, -4, -5] },
      { key: 'D', text: 'Chỉ gửi tiền viện phí, không ai tới thăm vì quá bận', e: [-5, -22, -6] }
    ],
    best: 'B',
    lesson: 'Nghĩa vụ phụng dưỡng cha mẹ là nghĩa vụ **pháp lý** theo Luật Hôn nhân và Gia đình, không chỉ là đạo lý — và là nghĩa vụ **không thể chuyển giao**. Dịch vụ chỉ **bổ trợ**, không **thay thế**. Phương án A và D chính là chỗ mà lời cảnh báo của ông Hùng trở thành đúng.'
  },

  /* ============ VÒNG 8 — LÝ THUYẾT (EVENT) ============ */
  {
    type: 'theory',
    tag: 'Bồi dưỡng kiến thức gia đình',
    seconds: 20,
    title: 'Câu 2 — Biến đổi chức năng kinh tế',
    text: 'Trong thời kỳ quá độ lên CNXH, gia đình Việt Nam chuyển từ đơn vị SẢN XUẤT sang chủ yếu là đơn vị gì?',
    options: [
      { key: 'A', text: 'Đơn vị tiêu dùng', correct: true },
      { key: 'B', text: 'Đơn vị sản xuất hàng hoá quy mô lớn' },
      { key: 'C', text: 'Đơn vị phân phối của cải xã hội' },
      { key: 'D', text: 'Đơn vị hành chính cơ sở' }
    ],
    lesson: 'Gia đình từ chỗ **tự sản xuất** phần lớn dịch vụ cho mình (tự nấu, tự chăm, tự đưa đón) chuyển sang **mua dịch vụ từ thị trường**. Đây là quy luật khách quan do trình độ phát triển của lực lượng sản xuất, **không phải là biểu hiện suy đồi đạo đức**. Câu hỏi đúng không phải "có nên thuê không" mà là "thời gian tiết kiệm được đem dùng vào đâu".'
  },

  /* ============ VÒNG 9 ============ */
  {
    type: 'situation',
    tag: 'Vai trò các thành viên',
    seconds: 30,
    title: '"Giờ ông bà thành người thừa"',
    text: 'Sau khi gia đình thuê giúp việc, ông bà rảnh rỗi hẳn nhưng hay buồn. Một hôm ông nói: "Giờ ông bà thành người thừa trong nhà này rồi."',
    options: [
      { key: 'A', text: 'Động viên "ông bà cứ nghỉ ngơi cho khoẻ, đừng suy nghĩ nhiều"', e: [0, -8, -5] },
      { key: 'B', text: 'Nhờ ông bà kể chuyện dòng họ cho cháu 30 phút mỗi tối và chủ trì mâm cơm Chủ nhật', e: [0, 18, 15] },
      { key: 'C', text: 'Đăng ký cho ông bà đi du lịch dài ngày cho khuây khoả', e: [-15, 5, 0] },
      { key: 'D', text: 'Trả lại toàn bộ việc nhà cho ông bà như trước', e: [8, -10, -5] }
    ],
    best: 'B',
    lesson: 'Đây là chữ **GIỮ VAI TRÒ, KHÔNG CHỈ GIỮ NGƯỜI**. Ông bà phản ứng không chỉ vì lo mất nghĩa tình, mà vì **mất vai trò** — bị "cho về hưu" khỏi chính gia đình mình. Giải pháp là chuyển ông bà từ "lao động phục vụ" sang **"người giữ hồn gia đình"**: bỏ việc nặng, giữ việc mang giá trị. Đây cũng là cách cứu **kênh truyền tải văn hoá liên thế hệ** ông bà → cháu.'
  },

  /* ============ VÒNG 10 ============ */
  {
    type: 'situation',
    tag: 'Tổ chức đời sống gia đình',
    seconds: 30,
    title: '10 tiếng dôi ra mỗi tuần',
    text: 'Nhờ dùng dịch vụ, cả nhà tiết kiệm được khoảng 10 tiếng mỗi tuần. Số thời gian đó dùng vào đâu?',
    options: [
      { key: 'A', text: 'Cả hai vợ chồng nhận thêm việc ngoài giờ để bù tiền thuê dịch vụ', e: [18, -18, -8] },
      { key: 'B', text: '5 bữa tối chung mỗi tuần không điện thoại, Chủ nhật cả nhà cùng nấu ăn', e: [0, 20, 10] },
      { key: 'C', text: 'Ai nghỉ ngơi theo ý người nấy, không quy định gì', e: [0, 0, 0] },
      { key: 'D', text: 'Xếp kín lịch học thêm cho hai đứa con', e: [-10, -10, 12] }
    ],
    best: 'B',
    lesson: 'Đây là câu **then chốt của cả trò chơi**. Việc thuê dịch vụ tự nó không làm mất chức năng gia đình. Nguy cơ mất thật sự chỉ xảy ra khi gia đình dừng lại ở chỗ mua dịch vụ mà **không tái phân bổ thời gian cho nhau**. Chọn A thì đúng là lời cảnh báo của ông Hùng đã thành sự thật.'
  },

  /* ============ VÒNG 11 ============ */
  {
    type: 'situation',
    tag: 'Truyền thống và hiện đại',
    seconds: 30,
    title: 'Tết: về quê hay đi du lịch?',
    text: 'Ông muốn cả nhà về quê 5 ngày lo giỗ chạp và thăm họ hàng. Hai đứa con muốn đi du lịch biển.',
    options: [
      { key: 'A', text: 'Theo ý ông, huỷ toàn bộ kế hoạch du lịch', e: [-5, 2, 5] },
      { key: 'B', text: 'Về quê 3 ngày lo việc họ, rồi cả nhà (kể cả ông bà) đi biển gần đó 2 ngày', e: [-8, 15, 8] },
      { key: 'C', text: 'Con cháu đi du lịch, ông bà tự về quê một mình', e: [-8, -15, -6] },
      { key: 'D', text: 'Không đi đâu cả, ở nhà cho tiết kiệm', e: [10, -8, 0] }
    ],
    best: 'B',
    lesson: 'Đây chính là phương hướng thứ ba của giáo trình: **kế thừa giá trị của gia đình truyền thống đồng thời tiếp thu những tiến bộ của nhân loại về gia đình**. Không phải chọn "hoặc truyền thống, hoặc hiện đại" — tư duy "hoặc – hoặc" là cái sai chung của cả ông Hùng lẫn vợ chồng Đức – Mai.'
  },

  /* ============ VÒNG 12 — LÝ THUYẾT (EVENT) ============ */
  {
    type: 'theory',
    tag: 'Bồi dưỡng kiến thức gia đình',
    seconds: 20,
    title: 'Câu 3 — Chức năng gia đình',
    text: 'Chức năng nào của gia đình NGÀY CÀNG giữ vị trí quan trọng hơn trong xã hội hiện đại?',
    options: [
      { key: 'A', text: 'Tái sản xuất ra con người' },
      { key: 'B', text: 'Kinh tế và tổ chức tiêu dùng' },
      { key: 'C', text: 'Nuôi dưỡng, giáo dục' },
      { key: 'D', text: 'Thoả mãn nhu cầu tâm sinh lý, duy trì tình cảm gia đình', correct: true }
    ],
    lesson: 'Khi nhiều chức năng khác được **xã hội hoá** (giáo dục chuyển sang nhà trường, sản xuất chuyển ra thị trường), thì chức năng **thoả mãn nhu cầu tâm sinh lý, duy trì tình cảm** lại tăng lên. Trước áp lực của xã hội hiện đại, gia đình ngày càng là chỗ dựa tinh thần mà không thiết chế nào thay thế được.'
  },

  /* ============ VÒNG 13, 14, 15 — CASE ÔNG HÙNG (hệ số x3) ============ */
  {
    type: 'case',
    tag: 'Case gia đình ông Hùng · Câu 1/3',
    seconds: 40,
    title: 'Bản chất mâu thuẫn là gì?',
    text: 'Ông Hùng (68 tuổi) phản đối kịch liệt khi vợ chồng con trai là Đức – Mai đề nghị thuê giúp việc theo giờ và gửi cháu đi day-care. Ông nói con cháu "thuê người làm thay chữ hiếu". Theo lý luận Chương 7, BẢN CHẤT của mâu thuẫn này là gì?',
    options: [
      { key: 'A', text: 'Xung đột giữa người có hiếu và người bất hiếu' },
      { key: 'B', text: 'Xung đột giữa hai mô hình tổ chức chức năng gia đình, trong quá trình chuyển từ xã hội nông nghiệp – truyền thống sang công nghiệp – đô thị', correct: true },
      { key: 'C', text: 'Xung đột về tiền bạc giữa hai thế hệ trong gia đình' },
      { key: 'D', text: 'Xung đột do ông Hùng bảo thủ, không chịu tiếp thu cái mới' }
    ],
    lesson: 'Nhìn thành "có hiếu – bất hiếu" là cách nhìn **bề mặt**. Ông Hùng đồng nhất **chức năng** với **hình thức thực hiện chức năng** làm một: với ông, có hiếu nghĩa là **tự tay** làm. Đức – Mai tách hai thứ đó ra, nhưng lại quên mất phần tình cảm không thể thuê được.'
  },
  {
    type: 'case',
    tag: 'Case gia đình ông Hùng · Câu 2/3',
    seconds: 40,
    title: 'Chức năng nào bị đe doạ nghiêm trọng nhất?',
    text: 'Trong tình huống trên, chức năng nào bị đe doạ nghiêm trọng nhất — và trớ trêu là CẢ HAI BÊN đều đang vì chính chức năng đó mà tranh cãi?',
    options: [
      { key: 'A', text: 'Tái sản xuất ra con người' },
      { key: 'B', text: 'Kinh tế và tổ chức tiêu dùng' },
      { key: 'C', text: 'Nuôi dưỡng, giáo dục' },
      { key: 'D', text: 'Thoả mãn nhu cầu tâm sinh lý, duy trì tình cảm gia đình', correct: true }
    ],
    lesson: 'Đức – Mai muốn cha mẹ có bác sĩ theo dõi huyết áp và có bạn bè trò chuyện — **đúng là** nhu cầu tâm sinh lý. Ông Hùng muốn được ở giữa con cháu — **cũng đúng là** nhu cầu tâm sinh lý. Vấn đề nằm chỗ khác: quyết định được đưa ra **CHO** ông bà chứ không phải **CÙNG** ông bà. Chính **cách ra quyết định**, chứ không phải nội dung quyết định, mới là thứ gây tổn thương.'
  },
  {
    type: 'case',
    tag: 'Case gia đình ông Hùng · Câu 3/3',
    seconds: 40,
    title: 'Giải pháp dung hoà',
    text: 'Đâu là hướng giải quyết đúng tinh thần "xây dựng gia đình Việt Nam trong thời kỳ quá độ lên CNXH"?',
    options: [
      { key: 'A', text: 'Giữ nguyên mô hình cũ, tuyệt đối không thuê dịch vụ, ông bà tiếp tục lo cơm nước và đưa đón cháu' },
      { key: 'B', text: 'Thuê dịch vụ trọn gói, con cái tập trung kiếm tiền để lo cho cha mẹ đầy đủ về vật chất' },
      { key: 'C', text: 'Dịch vụ gánh việc nặng, còn gia đình giữ bốn thứ: quyền quyết định của ông bà, vai trò của ông bà, thời gian bên nhau, và trách nhiệm phụng dưỡng trực tiếp', correct: true },
      { key: 'D', text: 'Đưa ông bà vào viện dưỡng lão ở hẳn để luôn có bác sĩ theo dõi sức khoẻ' }
    ],
    lesson: 'Đây là công thức **4 GIỮ**: GIỮ QUYỀN QUYẾT ĐỊNH · GIỮ VAI TRÒ · GIỮ THỜI GIAN BÊN NHAU · GIỮ TRÁCH NHIỆM PHỤNG DƯỠNG. Phương án A ép hai người 68 tuổi sức khoẻ suy giảm tiếp tục gánh việc nặng — đó là **bất hiếu núp bóng truyền thống**. Phương án B biến chữ "thuê" thành vật thay thế cho chữ "thương".\n\n> *Hiện đại hoá gia đình không phải là thay thế tình thân bằng dịch vụ. Đó là dùng dịch vụ để gánh bớt phần việc, nhằm dành lại thời gian cho phần mà chỉ người thân mới làm được.*'
  }
];

module.exports = { ROUNDS, THEORY_BONUS, CASE_BONUS, THEORY_SPEED_BONUS, CASE_SPEED_BONUS };
