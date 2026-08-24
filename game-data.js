/**
 * NỘI DUNG GAME "GIA ĐÌNH HẠNH PHÚC TRONG THỜI KỲ QUÁ ĐỘ"
 * Bám giáo trình Chủ nghĩa xã hội khoa học (2021), Chương 7, tr.239–268
 *
 * ===== CÁCH SỬA NỘI DUNG =====
 * Mỗi vòng là 1 object trong mảng ROUNDS bên dưới.
 *   type    : 'situation' (tình huống) | 'theory' (câu lý thuyết = câu sự kiện)
 *   seconds : thời gian trả lời — tình huống 35s, lý thuyết 30s
 *   options : mảng 4 phương án.
 *             - Vòng tình huống : mỗi phương án có e = [kinh tế, hạnh phúc, giáo dục]
 *             - Vòng lý thuyết  : phương án đúng đặt correct: true
 *   lesson  : câu liên hệ giáo trình, hiện lên màn hình sau khi công bố kết quả
 *
 * Nhịp 15 vòng: 3 tình huống → 1 lý thuyết → 3 tình huống → 1 lý thuyết →
 * 3 tình huống → rồi 4 câu lý thuyết liền một mạch làm chặng cuối.
 * Vòng lý thuyết chính là vòng sự kiện: có màn công bố, hiệu ứng riêng,
 * và thưởng tốc độ tính theo từng giây.
 */

// Cộng cho mọi câu lý thuyết trả lời đúng, bất kể nhanh chậm (đều cả 3 chỉ số)
const THEORY_BONUS = 5;

// Thưởng tốc độ: MỖI GIÂY còn lại trên đồng hồ ăn thêm ngần này điểm.
// Để 1 nghĩa là đồng hồ tụt 1 giây thì phần thưởng tụt đúng 1 điểm — con số
// đội nhìn trên đồng hồ chính là số điểm thưởng đang còn.
const SPEED_PER_SECOND = 1;

const ROUNDS = [
  /* ============ VÒNG 1 ============ */
  {
    type: 'situation',
    tag: 'Cân bằng công việc – gia đình',
    seconds: 35,
    title: 'Dự án lớn đúng lúc con cần kèm học',
    text: 'Công ty giao dự án lớn, làm thêm giờ sẽ có thưởng rất cao. Nhưng đó cũng là lúc con bạn cần kèm cặp học hành. Bạn chọn?',
    options: [
      { key: 'A', text: 'Làm thêm để lấy thưởng', e: [20, -10, -10] },
      { key: 'B', text: 'Từ chối dự án để ở nhà với con', e: [-20, 10, 10] },
      { key: 'C', text: 'Làm nhưng thuê gia sư giỏi cho con', e: [10, -5, 5] },
      { key: 'D', text: 'Làm nửa thời gian, dành nửa tối cho con', e: [0, 5, 5] }
    ],
    best: 'D',
    lesson: 'Gia đình vừa là **tế bào của xã hội**, vừa là **tổ ấm mang lại giá trị hạnh phúc**. Phương án A và B đều hy sinh một chiều: A bỏ đói tổ ấm để chạy theo kinh tế, B bỏ đói kinh tế trong khi phát triển kinh tế hộ gia đình là một trong bốn phương hướng xây dựng gia đình Việt Nam.\n\nPhương án C đúng một nửa — thuê gia sư là **xã hội hoá giáo dục**, nhưng tiền không mua được sự có mặt của cha mẹ. D giữ được cả ba vì nó **thương lượng** thay vì đánh đổi.'
  },

  /* ============ VÒNG 2 ============ */
  {
    type: 'situation',
    tag: 'Kinh tế và tổ chức tiêu dùng',
    seconds: 35,
    title: 'Đổi xe sang hay để dành học phí?',
    text: 'Vợ chồng bạn tranh cãi về việc chi tiêu. Vợ muốn dùng tiền tiết kiệm để đổi xe sang, chồng muốn để dành cho con học trường quốc tế.',
    options: [
      { key: 'A', text: 'Nghe vợ đổi xe để giải toả căng thẳng', e: [-10, 10, -5] },
      { key: 'B', text: 'Gửi tiền học phí cho con ngay', e: [-10, -5, 15] },
      { key: 'C', text: 'Thống nhất gửi tiết kiệm, giữ lại khoản chi vừa phải', e: [0, 5, 5] },
      { key: 'D', text: 'Chỉ nghe theo chồng, sống tằn tiện', e: [10, -10, 0] }
    ],
    best: 'C',
    lesson: 'Đây là **chức năng kinh tế và tổ chức tiêu dùng**: gia đình không chỉ kiếm tiền mà còn phải quyết định tiêu tiền vào đâu cho cả nhà cùng có lợi.\n\nĐiều đáng chú ý là A và D sai không phải vì chọn xe hay chọn học, mà vì **một người áp đặt lên người kia**. Chế độ hôn nhân tiến bộ đòi hỏi vợ chồng **bình đẳng, có quyền và nghĩa vụ ngang nhau** — kể cả trong chuyện tiền bạc.\n\n> Quyết định đúng mà đạt được bằng cách áp đặt thì vẫn làm hỏng quan hệ vợ chồng.'
  },

  /* ============ VÒNG 3 ============ */
  {
    type: 'situation',
    tag: 'Giáo dục và định hướng nghề',
    seconds: 35,
    title: 'Nghề truyền thống hay lập trình?',
    text: 'Ông bà nội muốn cháu theo truyền thống gia đình (học nghề thủ công), nhưng con bạn muốn học lập trình (công nghệ).',
    options: [
      { key: 'A', text: 'Bắt con nghe ông bà để giữ nếp nhà', e: [0, -10, -5] },
      { key: 'B', text: 'Cấm ông bà can thiệp, ép con học lập trình', e: [0, -5, 5] },
      { key: 'C', text: 'Giải thích cho con và ông bà, tìm hướng dung hoà', e: [0, 10, 10] },
      { key: 'D', text: 'Mặc kệ, để con tự quyết', e: [-5, 0, -5] }
    ],
    best: 'C',
    lesson: 'Đây là **gia đình quá độ** đúng nghĩa: cái cũ chưa mất hẳn, cái mới chưa định hình xong, hai thế hệ va nhau ngay trong một mái nhà.\n\nA giữ nếp nhà bằng cách hy sinh đứa cháu; B bảo vệ đứa cháu bằng cách gạt ông bà ra rìa. Cả hai đều **cắt đứt một quan hệ** để giữ quan hệ còn lại. D nghe có vẻ tôn trọng con nhưng thực chất là **bỏ chức năng giáo dục** — buông tay không phải là tôn trọng.'
  },

  /* ============ VÒNG 4 — CÂU LÝ THUYẾT ============ */
  {
    type: 'theory',
    tag: 'Bồi dưỡng kiến thức',
    seconds: 30,
    title: 'Câu 1 — Cơ sở hình thành gia đình',
    text: 'Cơ sở hình thành gia đình trong thời kỳ quá độ lên chủ nghĩa xã hội dựa trên ba mối quan hệ cơ bản nào?',
    options: [
      { key: 'A', text: 'Quan hệ hôn nhân, quan hệ huyết thống và quan hệ nuôi dưỡng', correct: true },
      { key: 'B', text: 'Quan hệ tình yêu, quan hệ kinh tế và quan hệ giáo dục' },
      { key: 'C', text: 'Quan hệ sản xuất, quan hệ pháp lý và quan hệ xã hội' },
      { key: 'D', text: 'Quan hệ dòng họ, quan hệ chính trị và quan hệ tâm lý' }
    ],
    lesson: 'Ba quan hệ cơ bản: **hôn nhân** (quan hệ khởi đầu), **huyết thống** (cha mẹ – con cái, giữa các thế hệ), **nuôi dưỡng** (nghĩa vụ vật chất và tinh thần, được pháp luật thừa nhận).\n\nLưu ý quan hệ nuôi dưỡng là quan hệ **hai chiều**: cha mẹ nuôi con khi con nhỏ, con phụng dưỡng cha mẹ khi cha mẹ già. Chính quan hệ nuôi dưỡng làm nên gia đình ở những trường hợp không có huyết thống — con nuôi vẫn là con.'
  },

  /* ============ VÒNG 5 ============ */
  {
    type: 'situation',
    tag: 'Chăm sóc người cao tuổi',
    seconds: 35,
    title: 'Cha mẹ già muốn ở lại quê',
    text: 'Cha mẹ già muốn ở quê, bạn muốn đón lên thành phố để chăm sóc y tế. Cha mẹ từ chối vì đã sống quen ở quê.',
    options: [
      { key: 'A', text: 'Cưỡng ép đón cha mẹ lên', e: [-5, -10, -5] },
      { key: 'B', text: 'Để cha mẹ ở quê tự lo', e: [0, -20, -10] },
      { key: 'C', text: 'Thuê dịch vụ chăm sóc tại quê', e: [-10, 5, 0] },
      { key: 'D', text: 'Về quê thăm nom thường xuyên, thuyết phục từ từ', e: [-10, 15, 5] }
    ],
    best: 'D',
    lesson: 'Trong gia đình mới, người cao tuổi là **chủ thể có quyền quyết định về đời sống của mình**, không phải đối tượng để con cái sắp đặt. Vì thế A tuy xuất phát từ lòng hiếu nhưng vẫn sai về cách làm.\n\nC là **xã hội hoá việc chăm sóc** — hợp lý, nhưng dịch vụ chỉ thay được phần chăm sóc thể chất. Phần **thoả mãn nhu cầu tâm sinh lý, tình cảm** thì không cộng đồng nào làm thay gia đình được, nên D vẫn hơn.'
  },

  /* ============ VÒNG 6 ============ */
  {
    type: 'situation',
    tag: 'Bình đẳng giới',
    seconds: 35,
    title: 'Ai là trụ cột trong nhà?',
    text: 'Vợ bạn muốn làm chủ gia đình, nhưng theo quan niệm truyền thống, bạn phải là trụ cột. Bạn xử lý sao?',
    options: [
      { key: 'A', text: 'Ép vợ phải nghe theo mình', e: [0, -15, 0] },
      { key: 'B', text: 'Nhường quyền quyết định hoàn toàn cho vợ', e: [0, 0, 0] },
      { key: 'C', text: 'Cùng bàn bạc, phân chia công việc theo năng lực', e: [5, 10, 5] },
      { key: 'D', text: 'Ly thân để đỡ cãi vã', e: [-10, -20, -20] }
    ],
    best: 'C',
    lesson: 'Chú ý phương án B **không được điểm nào cả**, dù nghe rất "nhường nhịn". Đổi người áp đặt thì vẫn là áp đặt — chưa phải bình đẳng.\n\n**Bình đẳng không phải là đổi ngôi, mà là cùng bàn bạc.** Chế độ hôn nhân tiến bộ xác định vợ chồng có **quyền và nghĩa vụ ngang nhau** trong mọi vấn đề của gia đình. Phân chia theo năng lực chứ không theo giới tính chính là xoá bỏ tàn dư của tư tưởng gia trưởng.'
  },

  /* ============ VÒNG 7 ============ */
  {
    type: 'situation',
    tag: 'Nuôi dưỡng, giáo dục',
    seconds: 35,
    title: 'Con bị ảnh hưởng xấu từ mạng xã hội',
    text: 'Phát hiện con có hành vi tiêu cực do ảnh hưởng của mạng xã hội. Bạn sẽ?',
    options: [
      { key: 'A', text: 'Cấm đoán tuyệt đối, thu điện thoại', e: [0, -10, 0] },
      { key: 'B', text: 'Mặc kệ, coi đó là xu thế hiện đại', e: [0, 0, -20] },
      { key: 'C', text: 'Đồng hành cùng con, hướng dẫn chọn lọc thông tin', e: [0, 10, 15] },
      { key: 'D', text: 'Chi tiền cho con đi học khoá tâm lý đắt tiền', e: [-15, 0, 5] }
    ],
    best: 'C',
    lesson: '**Chức năng nuôi dưỡng, giáo dục không thực hiện được bằng mệnh lệnh.** Gia đình giáo dục con chủ yếu bằng **nêu gương và lối sống hằng ngày**, nên A chỉ cắt được cái điện thoại chứ không cắt được nguyên nhân.\n\nD là phản xạ quen thuộc của thời nay: gặp vấn đề thì mua dịch vụ. Nhưng giáo dục gia đình đã được xã hội hoá phần lớn rồi, phần **còn lại mới là phần không ai thay được** — và đó đúng là phần D né tránh.'
  },

  /* ============ VÒNG 8 — CÂU LÝ THUYẾT ============ */
  {
    type: 'theory',
    tag: 'Bồi dưỡng kiến thức',
    seconds: 30,
    title: 'Câu 2 — Tế bào của xã hội',
    text: 'Tại sao gia đình được ví như là "tế bào của xã hội"?',
    options: [
      { key: 'A', text: 'Vì gia đình là đơn vị cơ sở sản xuất ra con người, quyết định sự tồn tại và phát triển của xã hội', correct: true },
      { key: 'B', text: 'Vì gia đình là đơn vị cơ sở tạo ra của cải, góp phần duy trì hoạt động của xã hội' },
      { key: 'C', text: 'Vì gia đình là đơn vị cơ sở giáo dục, góp phần hình thành những chuẩn mực chung của xã hội' },
      { key: 'D', text: 'Vì gia đình là đơn vị cơ sở tổ chức đời sống, góp phần duy trì những giá trị chung của xã hội' }
    ],
    lesson: 'Cả bốn phương án đều nói đúng một việc gia đình có làm, nhưng chỉ A nêu được **lý do gốc**: gia đình là nơi **tái sản xuất ra chính con người** — không có gia đình thì không có xã hội.\n\n> "Gia đình là tế bào của xã hội" — muốn có một xã hội lành mạnh thì phải quan tâm xây dựng tế bào gia đình tốt.\n\nB, C, D là những **chức năng khác** của gia đình, quan trọng nhưng các thiết chế xã hội khác cũng làm được phần nào.'
  },

  /* ============ VÒNG 9 ============ */
  {
    type: 'situation',
    tag: 'Xây dựng gia đình văn hoá',
    seconds: 35,
    title: 'Danh hiệu Gia đình văn hoá',
    text: 'Bạn cần đạt danh hiệu "Gia đình văn hoá" để được công ty khen thưởng. Bạn sẽ?',
    options: [
      { key: 'A', text: 'Làm hồ sơ giả để đạt thành tích', e: [10, -5, -10] },
      { key: 'B', text: 'Bỏ qua, không quan tâm', e: [0, 0, 0] },
      { key: 'C', text: 'Thắt chặt nếp sống gia đình, thực chất hoá các tiêu chí', e: [0, 10, 10] },
      { key: 'D', text: 'Chỉ làm cho có lệ', e: [0, 0, -5] }
    ],
    best: 'C',
    lesson: 'Xây dựng **gia đình văn hoá** là một chủ trương thật, nhưng giá trị của nó nằm ở **nếp sống thực chất** chứ không ở tấm bằng treo tường.\n\nA còn phản tác dụng kép: được tiền thưởng nhưng dạy con rằng gian dối là cách đạt mục tiêu — đúng thứ mà chức năng giáo dục của gia đình phải chống lại. Đây là ví dụ rõ nhất cho thấy **chỉ số kinh tế tăng không đồng nghĩa gia đình mạnh lên**.'
  },

  /* ============ VÒNG 10 ============ */
  {
    type: 'situation',
    tag: 'Chức năng kinh tế',
    seconds: 35,
    title: 'Lời rủ đầu tư kiếm tiền nhanh',
    text: 'Một người bạn rủ bạn đầu tư kinh doanh để kiếm tiền nhanh, mặc dù bạn thấy không minh bạch.',
    options: [
      { key: 'A', text: 'Tham gia để có tiền lo cho gia đình', e: [20, -15, -15] },
      { key: 'B', text: 'Từ chối thẳng thừng', e: [0, 5, 5] },
      { key: 'C', text: 'Tham gia thử xem sao', e: [-10, -5, -5] },
      { key: 'D', text: 'Rủ cả gia đình cùng tham gia', e: [10, -20, -20] }
    ],
    best: 'B',
    lesson: 'Đây là vòng dễ mắc bẫy nhất: A cho **+20 kinh tế**, con số to nhất cả ván. Nhưng nó đổi lấy −15 hạnh phúc và −15 giáo dục.\n\nVì điểm chung cuộc lấy theo **chỉ số thấp nhất**, phương án hào nhoáng này thường **kéo tụt** thứ hạng chứ không nâng lên. Chức năng kinh tế của gia đình là tạo nguồn sống **ổn định và chính đáng**, không phải tối đa hoá thu nhập bằng mọi giá.'
  },

  /* ============ VÒNG 11 ============ */
  {
    type: 'situation',
    tag: 'Hôn nhân tiến bộ',
    seconds: 35,
    title: 'Mâu thuẫn lớn, nguy cơ đổ vỡ',
    text: 'Bạn gặp mâu thuẫn lớn với vợ/chồng, khả năng đổ vỡ cao. Bạn sẽ?',
    options: [
      { key: 'A', text: 'Ly hôn ngay để giải thoát', e: [0, -10, -10] },
      { key: 'B', text: 'Chịu đựng vì con cái', e: [0, -5, -5] },
      { key: 'C', text: 'Cùng đi tư vấn tâm lý, nỗ lực hàn gắn', e: [-5, 15, 10] },
      { key: 'D', text: 'Cãi vã cho bõ tức', e: [0, -15, -5] }
    ],
    best: 'C',
    lesson: 'Hôn nhân tiến bộ bao gồm **tự nguyện** — và tự nguyện thì cũng bao hàm **quyền ly hôn** khi quan hệ đã thực sự chết. Giáo trình không coi ly hôn là điều xấu tuyệt đối, nên A chỉ bị trừ vừa phải chứ không phải phương án tệ nhất.\n\nB mới là điều đáng bàn: "chịu đựng vì con" thường được ca ngợi, nhưng một tổ ấm chỉ còn hình thức thì **không thực hiện được chức năng thoả mãn nhu cầu tâm sinh lý** cho ai cả — kể cả đứa con mà nó viện dẫn.\n\nC được điểm cao vì nó **cố gắng trước khi kết luận**.'
  },

  /* ============ VÒNG 12 — MỞ MÀN CHẶNG CUỐI ============ */
  {
    type: 'theory',
    tag: 'Chặng cuối',
    seconds: 30,
    title: 'Câu 3 — Chức năng đặc thù',
    text: 'Chức năng nào sau đây được giáo trình khẳng định là chức năng đặc thù của gia đình, không một cộng đồng nào có thể thay thế được?',
    options: [
      { key: 'A', text: 'Chức năng kinh tế và tổ chức tiêu dùng trong đời sống gia đình' },
      { key: 'B', text: 'Chức năng giáo dục và xã hội hoá các thành viên trong gia đình' },
      { key: 'C', text: 'Chức năng tái sản xuất ra con người và duy trì thế hệ trong xã hội', correct: true },
      { key: 'D', text: 'Chức năng chính trị và tham gia quản lý các hoạt động xã hội' }
    ],
    lesson: 'Từ khoá là **"không cộng đồng nào thay thế được"**. Kinh tế thì doanh nghiệp làm được, giáo dục thì nhà trường làm được — nhưng **tái sản xuất ra con người** thì chỉ gia đình.\n\nĐây cũng là chức năng nối thẳng gia đình với xã hội: nó quyết định **mật độ dân cư và nguồn nhân lực** của cả quốc gia, nên vừa là việc riêng của mỗi nhà vừa là việc chung của toàn xã hội.'
  },

  /* ============ VÒNG 13 ============ */
  {
    type: 'theory',
    tag: 'Chặng cuối',
    seconds: 30,
    title: 'Câu 4 — Giải phóng phụ nữ',
    text: 'Theo V.I.Lênin, bước đi chủ yếu để thủ tiêu "chế độ nô lệ gia đình" và giải phóng phụ nữ là gì?',
    options: [
      { key: 'A', text: 'Phát triển kinh tế thị trường và mở rộng các cơ hội việc làm' },
      { key: 'B', text: 'Xoá bỏ chế độ tư hữu về tư liệu sản xuất và tạo cơ sở bình đẳng', correct: true },
      { key: 'C', text: 'Mở rộng giáo dục công cộng và nâng cao trình độ của phụ nữ' },
      { key: 'D', text: 'Cải thiện quan hệ hôn nhân và hoàn thiện các quy định pháp luật' }
    ],
    lesson: 'A, C, D đều là những việc **cần làm**, nhưng theo Lênin chúng chỉ là biện pháp bề mặt. Gốc rễ của bất bình đẳng nam nữ nằm ở **chế độ tư hữu về tư liệu sản xuất** — nó biến gia đình thành một đơn vị kinh tế mà người phụ nữ lệ thuộc.\n\n> Xoá bỏ chế độ tư hữu mới tạo được **cơ sở kinh tế** cho bình đẳng thật sự, chứ không dừng ở bình đẳng ghi trên giấy.'
  },

  /* ============ VÒNG 14 ============ */
  {
    type: 'theory',
    tag: 'Chặng cuối',
    seconds: 30,
    title: 'Câu 5 — Chế độ hôn nhân tiến bộ',
    text: 'Nội dung cơ bản của chế độ hôn nhân tiến bộ trong thời kỳ quá độ lên chủ nghĩa xã hội là gì?',
    options: [
      { key: 'A', text: 'Hôn nhân tự nguyện, một vợ một chồng, bình đẳng và được pháp luật bảo đảm', correct: true },
      { key: 'B', text: 'Hôn nhân tự nguyện, nhiều vợ nhiều chồng, bình đẳng và được pháp luật bảo đảm' },
      { key: 'C', text: 'Hôn nhân do gia đình sắp đặt, một vợ một chồng và được pháp luật bảo đảm' },
      { key: 'D', text: 'Hôn nhân dựa trên địa vị xã hội, ưu tiên truyền thống và không cần pháp luật' }
    ],
    lesson: 'Bốn chữ khoá phải đủ cả bốn: **tự nguyện · một vợ một chồng · vợ chồng bình đẳng · được pháp luật bảo đảm**.\n\nThiếu chữ cuối thì ba chữ đầu chỉ là mong muốn. Hôn nhân được đăng ký và bảo hộ bằng pháp luật chính là thứ biến quyền bình đẳng thành **quyền có thể đòi được** khi bị xâm phạm.'
  },

  /* ============ VÒNG 15 ============ */
  {
    type: 'theory',
    tag: 'Chặng cuối',
    seconds: 30,
    title: 'Câu 6 — Gia đình quá độ',
    text: 'Thuật ngữ "gia đình quá độ" được dùng để chỉ hiện tượng nào trong xã hội Việt Nam hiện nay?',
    options: [
      { key: 'A', text: 'Gia đình đang chuyển biến từ xã hội nông nghiệp cổ truyền sang xã hội công nghiệp hiện đại', correct: true },
      { key: 'B', text: 'Gia đình đang chuyển biến từ xã hội truyền thống sang xã hội hiện đại và không còn giá trị cũ' },
      { key: 'C', text: 'Gia đình đang chuyển biến từ xã hội nông nghiệp sang xã hội công nghiệp và không còn chức năng kinh tế' },
      { key: 'D', text: 'Gia đình đang chuyển biến từ xã hội cổ truyền sang xã hội hiện đại và chỉ còn một thế hệ' }
    ],
    lesson: 'B, C, D sai đúng ở **vế sau**: "không còn giá trị cũ", "không còn chức năng kinh tế", "chỉ còn một thế hệ". Quá độ nghĩa là **đang chuyển**, chứ không phải đã cắt đứt với cái cũ.\n\nĐó cũng là toàn bộ tinh thần của ván chơi hôm nay: gia đình Việt Nam hiện nay mang trong mình cả cái truyền thống lẫn cái hiện đại, và nhiệm vụ là **kế thừa có chọn lọc** — giữ cái tốt của nếp nhà cũ, tiếp thu cái tiến bộ của đời sống mới, hướng tới gia đình *no ấm, tiến bộ, hạnh phúc, văn minh*.'
  }
];

module.exports = { ROUNDS, THEORY_BONUS, SPEED_PER_SECOND };
