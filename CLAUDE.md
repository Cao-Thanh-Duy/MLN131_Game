# CLAUDE.md — Ngữ cảnh dự án

> File này Claude Code tự đọc mỗi khi mở dự án. Đọc hết trước khi sửa code.

---

## Dự án là gì

Game web nhiều người chơi, dùng cho phần **trò chơi ôn tập ≤15 phút** của bài thuyết trình
môn **MLN131 — Chương 7: Vấn đề gia đình trong thời kỳ quá độ lên chủ nghĩa xã hội**.

- Người dẫn mở `/host` trên **máy chiếu**, tạo phòng → hiện mã 4 ký tự + QR
- **8 đội** quét QR bằng điện thoại, vào `/play`, nhập tên đội
- Chơi 15 vòng, khoảng 12–15 phút
- Nguồn nội dung: Giáo trình Chủ nghĩa xã hội khoa học (2021), tr.239–268

**Trạng thái: ĐÃ XONG VÀ CHẠY ĐƯỢC.** 52/52 test đạt. Chưa deploy lên Render.

---

## Công nghệ (ràng buộc: phải miễn phí)

| Lớp | Chọn gì | Lý do |
|---|---|---|
| Server | Node.js ≥18 + `ws` | 1 tiến trình, HTTP tĩnh + WebSocket **cùng cổng** → không dính CORS |
| Hosting | Render gói Free | 750 giờ/tháng, HTTPS sẵn (điện thoại bắt buộc cần HTTPS) |
| Lưu trữ | **RAM** (`Map` trong Node) | Game chỉ sống 15 phút, cố tình **không** dùng database |
| Frontend | HTML/CSS/JS thuần | Không framework, không build step → deploy chỉ là `node server.js` |
| QR | Gói `qrcode`, sinh **phía server** | Trả về data-URL, client không cần thư viện nào |

**Đã loại trừ, đừng đề xuất lại:**
- Vercel / Netlify — serverless, không giữ WebSocket lâu dài
- Firebase / Supabase — thêm phụ thuộc ngoài, không cần thiết cho state sống 15 phút
- Cloudflare Workers + Durable Objects — có cân nhắc, người dùng chọn Render vì dễ deploy hơn
- React / Vue / bundler — thêm build step mà không được gì

---

## Bản đồ file

```
├─ server.js         Server: HTTP tĩnh + WebSocket, vòng chơi, chấm điểm
├─ game-data.js      ★ TOÀN BỘ NỘI DUNG 15 VÒNG — sửa nội dung chỉ ở đây
├─ package.json      deps: ws, qrcode (KHÔNG thêm devDependencies — Render cài cả devDeps)
├─ test-sim.js       Test tự động: giả lập 1 host + 8 đội chơi hết 15 vòng
├─ shots.js          Chụp ảnh màn hình để soi giao diện (cài rời, xem mục "Cách test")
├─ README.md         Hướng dẫn cho người dùng cuối (deploy, luật chơi, sửa câu hỏi)
└─ public/
   ├─ index.html     Trang chủ: chọn vai Host / Đội chơi
   ├─ host.html      Màn hình máy chiếu (markup + CSS riêng)
   ├─ host.js        Logic host
   ├─ play.html      Màn hình điện thoại
   ├─ play.js        Logic người chơi
   ├─ eventfx.js     Màn công bố câu sự kiện: overlay + pháo hoa canvas (dùng chung)
   └─ style.css      CSS dùng chung (biến màu, nút, 4 phương án kiểu Kahoot, chỉ số)
```

---

## Giao diện — "đêm học thuật"

Nền xanh đen sâu có quầng sáng trôi rất nhạt, bề mặt kính tối, chiều sâu tạo bằng **bóng đen
nhiều lớp + viền sáng mép trên + nghiêng 3D khi tương tác**. Toàn bộ token ở `:root` trong
`public/style.css`.
**Sửa màu thì sửa biến, đừng ghi mã màu thẳng vào component.**

| Nhóm | Biến | Dùng ở đâu |
|---|---|---|
| Nền | `--bg-0` `--bg-1` + `body::before` quầng sáng | nền trang |
| Bề mặt | `--glass` kính tối · `--solid` đặc · `--sunk` ô chìm · `--hair` viền | `.card`, `.panel`, `.opt` |
| Chữ | `--ink` chính · `--ink-2` phụ · `--ink-3` mờ | mọi chỗ có chữ |
| Thương hiệu | `--grad` (chàm→tím) · `--grad-2` (chàm→lơ) | nút chính, `.eyebrow`, điểm số, hạng 1 |
| Chiều sâu | `--sh-1`…`--sh-4` · `--glow` · `--edge` | mọi bề mặt nổi |
| Ba chỉ số | `--eco` `--hap` `--edu` | thanh chỉ số, cột bảng |
| Bốn phương án | `--a1/--a2` … `--d1/--d2` | viên chữ cái `.kk`, quầng `--tint` |
| Nhịp | `--spring` (nảy) · `--ease` (mượt) | mọi transition/animation |

**Nguyên tắc đã theo — giữ cho nhất quán:**

- **KHÔNG tô kín 4 phương án bằng màu đặc kiểu Kahoot.** Thẻ phương án là kính trắng; phân biệt
  bằng **viên chữ cái gradient `.kk`** + **quầng sáng màu hắt từ mép dưới** (`--tint`).
- ⚠️ **Viên `.kk` là thứ DUY NHẤT phân biệt 4 phương án.** Cả `host.js` lẫn `play.js` đều phải
  render nó. Đã có lần `play.js` chỉ render `.shape` (mà CSS ẩn đi) → 4 ô trắng y hệt nhau,
  đội không biết mình bấm gì.
- **Chiều sâu = bóng nhiều lớp + `--edge`.** `--edge` là viền sáng 1px ở mép trên, thứ tạo cảm
  giác "khối" rõ nhất. Bóng luôn đi kèm `--edge` trong cùng một `box-shadow`.
- **Chuyển động có nảy.** Dùng `--spring` cho tương tác, `--ease` cho chuyển cảnh.
  `.stagger` cho lưới vào theo bậc thang. Mọi animation đã tắt dưới `prefers-reduced-motion`.
- **Nền tối thì bóng phải ĐEN** (`--sh-*` dùng `rgba(0,0,0,…)`). Bóng ngả xanh trên nền tối
  không nhìn thấy gì, phân tầng sẽ phẳng lì.
- **Chữ Việt cần line-height rộng hơn Latin** (dấu chồng `ộ ế ữ` dễ bị cắt, nhất là khi dùng
  `background-clip:text`). Tiêu đề để tối thiểu ~1.2. Xem thêm bẫy #5 về font.
- **Emoji chỉ ở chỗ có chức năng:** 💰❤️📚 cho ba chỉ số và avatar đội. Icon còn lại là SVG inline.
- **Số luôn `tabular-nums`** để cột điểm không nhảy khi cập nhật.
- Màn câu hỏi của host giãn hết chiều cao màn hình (`#scQuestion` là flex column, `#qOptions`
  `flex:1`) — vì `body` là flex column, thanh trên phải ghi rõ `width:100%` không sẽ co lại giữa.
- Đồng hồ đếm ngược tô bằng `stroke: url(#timerGrad)` — **`<defs>` gradient đó nằm trong
  `host.html`**, xoá là vòng đếm mất màu.

---

## Luật chơi (phần logic quan trọng nhất)

3 chỉ số, đều bắt đầu ở **50**, bị chặn trong khoảng **[0, 200]**:
💰 `eco` Kinh tế · ❤️ `hap` Hạnh phúc · 📚 `edu` Giáo dục

**Nhịp 15 vòng — cứ 3 tình huống thì 1 câu lý thuyết:**

| Vòng | `type` | Cơ chế |
|---|---|---|
| 1–3, 5–7, 9–11 | `situation` | Mỗi phương án có `e: [eco, hap, edu]` cộng/trừ khác nhau. Không phương án nào toàn thắng |
| 4, 8, 12 | `theory` | Đúng → `+THEORY_BONUS` (12) lên **cả 3** chỉ số |
| 13, 14, 15 | `case` | Case ông Hùng, hệ số ×3 → đúng `+CASE_BONUS` (15) lên cả 3 |

**Công thức tính điểm — ĐỪNG ĐỔI THÀNH TỔNG, cũng đừng đổi thành trung bình:**

```js
score = min(eco, hap, edu) × 3     // "mắt xích yếu nhất"
```

Đây là điểm mấu chốt **về mặt nội dung học thuật**, không phải chi tiết kỹ thuật tuỳ ý. Gia đình
chỉ mạnh bằng mặt yếu nhất của nó: nâng chỉ số đã cao thì điểm **không nhúc nhích**, phải nâng
đúng cái đang tụt lại. Nhân 3 để thang điểm khớp với tổng — cả ba bằng nhau thì điểm = tổng.

| Đội | 💰 | ❤️ | 📚 | Tổng | Yếu nhất | Điểm |
|---|---|---|---|---|---|---|
| A | 15 | 74 | 125 | **214** | 15 | 45 |
| B | 44 | 46 | 83 | 173 | 44 | **132** ✅ |
| C | 48 | 33 | 52 | 133 | 33 | **99** ✅ |

Đội A tổng cao nhất bảng nhưng xếp bét vì bỏ đói 💰. Đội C tổng thấp nhất vẫn vượt A. Trò chơi
*chứng minh bằng cơ chế* tinh thần "phát triển toàn diện, tiến bộ, hạnh phúc và bền vững".
Đổi sang tổng điểm là phá hỏng toàn bộ ý nghĩa của bài.

Hàm `scoreOf()` trong `server.js` gửi kèm `weakest`, `weakestKey`, `weakestLabel`, `total` vào
**mọi** payload có `score`, để host và điện thoại hiện được "yếu nhất: Kinh tế 44 × 3" — đội nhìn
là biết ngay phải cứu chỉ số nào.

`min×3` rất hay hoà điểm, nên `standingsOf()` xếp phụ theo **tổng 3 chỉ số** giảm dần.

*Lịch sử: trung bình nhân `∛(eco×hap×edu)` → `trung bình − độ lệch chuẩn` → công thức hiện tại.
Cả ba đều phạt lệch chỉ số; bản này dễ giải thích cho lớp nhất.*

Bỏ lượt ở vòng `situation` bị phạt nhẹ `-3 / -5 / -3` để đội không ngồi im chờ xem đội khác chọn.

**Câu sự kiện — màn công bố có pháo hoa**

`introFor(idx)` trong `server.js` quyết định vòng nào được mở màn: **mọi vòng `theory`** và
**chỉ vòng `case` ĐẦU TIÊN** (vòng 13). Vòng 14–15 không lặp lại cho đỡ lê thê.

Cơ chế thời gian — chỗ dễ làm hỏng nhất:

```js
room.deadline   = now + INTRO_MS + seconds*1000   // đã CỘNG THÊM màn công bố
room.introUntil = now + INTRO_MS                  // trước mốc này mọi đáp án bị bỏ qua
```

Nhờ vậy các đội **không mất giây trả lời nào**. Client hiện câu hỏi trước rồi mới phủ overlay,
và chỉ gọi `startTimer()` **sau khi** overlay tắt — nếu đảo thứ tự này, lúc overlay mờ đi sẽ loé
thấy màn hình vòng trước, và đồng hồ sẽ chạy sai vì `deadline` đã bao gồm cả `INTRO_MS`.

Chặn 2 lớp: overlay che nút bấm, **và** server từ chối `player:answer` / `host:answer` khi
`Date.now() < room.introUntil`. Đừng bỏ lớp server — client có thể bị F5 giữa chừng.

**Hiệu ứng chạy SUỐT vòng sự kiện** (không chỉ lúc công bố) gồm 3 lớp:

| Lớp | Ở đâu |
|---|---|
| Tàn lửa bay lên | canvas `.ev-amb` — `startEventAmbient()` / `stopEventAmbient()` trong `eventfx.js` |
| Viền gradient chảy quanh câu hỏi | `.ev-on::before` — gradient + `mask-composite` khoét ruột |
| Quầng thở + viên chữ cái đập nhịp | `.ev-on::after` và `.ev-on .opt .kk` |

Client bật lớp tàn lửa ngay sau khi overlay tắt và **tắt ở `round:reveal` / `game:over` /
`game:reset`** — quên tắt là điện thoại chạy canvas cả buổi, nóng máy và tụt pin.

⚠️ Hai bẫy đã gặp ở lớp tàn lửa:

- `.ev-amb` là **canvas**, tức replaced element: `inset: 0` KHÔNG kéo giãn nó như `div`.
  Phải ghi rõ `width: 100%; height: 100%`, không thì canvas nằm bẹp 300×150px ở góc trên trái.
- Lớp này để `z-index: 5`, tức **nằm trước nội dung**. Để phía sau thì thẻ phương án che gần hết,
  nhìn từ cuối lớp coi như không thấy gì.

Vòng sự kiện giữ class `.ev-on` suốt vòng để nhận ra cả sau khi overlay tắt.

---

## Giao thức WebSocket

Endpoint `/ws`. Mọi message là JSON có trường `type`.

**Client → Server**

| Type | Ai gửi | Ghi chú |
|---|---|---|
| `host:create` | host | kèm `origin` để sinh link QR |
| `host:resume` | host | `{code, hostToken}` — khôi phục sau khi F5 |
| `host:start` / `host:reveal` / `host:next` / `host:reset` | host | |
| `host:end` | host | Dừng ngay, công bố kết quả. Vòng đang dở không tính điểm |
| `host:manual` | host | `{on}` bật/tắt chế độ thủ công |
| `host:answer` | host | `{teamId, option}` bấm hộ đội |
| `host:addTeam` / `host:removeTeam` / `host:renameTeam` | host | |
| `player:join` | đội | `{code, name}` |
| `player:rejoin` | đội | `{code, token}` — tự vào lại khi rớt mạng |
| `player:answer` | đội | `{option}` — chỉ nhận **một lần**, không đổi được |

**Server → Client**

`room:created` · `host:state` · `round:start` · `round:reveal` · `game:over` · `game:reset` ·
`player:joined` · `player:self` · `player:answered` · `room:manual` · `error`

`round:start` mang thêm `intro` (`null` ở vòng thường) — xem mục Câu sự kiện bên dưới.
`game:over` mang thêm `early` / `stoppedAt` khi host bấm "Kết thúc ngay".

---

## ⚠️ Bẫy đã gặp — đừng lặp lại

**1. Trường `type` trong payload đè lên tên message.**
Đây là bug đã tốn thời gian debug. Hàm `send()` giờ đặt `type` **sau cùng**:

```js
JSON.stringify({ ...payload, type })   // ĐÚNG
JSON.stringify({ type, ...payload })   // SAI — payload.type sẽ đè lên
```

Vì lý do đó, `round:reveal` dùng tên trường **`roundType`** chứ không phải `type`. Nếu thêm
message mới có trường tên `type`, phải đổi tên trường đó.

**2. Không được gửi đáp án đúng xuống client khi đang hỏi.**
`publicRound()` trong `server.js` cố tình cắt bỏ `correct`, `e`, `best`, `lesson`. Học sinh mở
DevTools trên điện thoại cũng không thấy được đáp án. `test-sim.js` có test canh việc này —
nếu sửa `publicRound()` mà quên, test sẽ đỏ. **Giữ nguyên hành vi này.**

**3. Render gói Free ngủ sau 15 phút không có traffic, đánh thức mất ~1 phút.**
Không sửa được bằng code. Đã xử lý bằng: đèn báo trạng thái trên host + dặn trong README là mở
trang trước giờ 5 phút.

**4. Đừng thêm `devDependencies` vào `package.json`.**
Render chạy `npm install` sẽ cài luôn cả devDeps → tải Playwright nặng và chậm. Playwright cố ý
để cài riêng khi cần chụp ảnh.

**5. Georgia làm vỡ dấu tiếng Việt — đừng đưa lại vào `--serif`.**
Georgia thiếu chữ Việt dựng sẵn: "xếp" hiện thành "xế´p" (ê + dấu sắc rời). Đã kiểm tra bằng
ảnh chụp thật. Các font an toàn: **Cambria, Constantia, Palatino Linotype, Times New Roman,
Noto Serif, Segoe UI**. Thêm font mới vào `--serif` hay `--sans` thì phải soi lại bộ chữ
`ữ ự ế ộ ượ ỗ ỹ` trước.

**6. Không dùng `localStorage` cho state chung.** Chỉ dùng cho token đội (tự vào lại) và
`sessionStorage` cho phiên host. Toàn bộ state game nằm ở server.

---

## Cách test

```bash
npm start            # cửa sổ 1
node test-sim.js     # cửa sổ 2  → phải ra "🎉 TẤT CẢ TEST ĐỀU ĐẠT"
```

`test-sim.js` phủ: tạo phòng, 8 đội vào, chặn mã sai / tên trùng, chơi hết 15 vòng, chống rò rỉ
đáp án, xếp hạng giảm dần, chỉ số trong [0,200], đúng công thức min×3, đội lệch
chỉ số thua đội đều tay, tự vào lại giữ nguyên điểm, chế độ thủ công, thêm đội thủ công, kết thúc
ngay giữa chừng.

**Sửa code xong luôn chạy lại test này.**

Muốn soi giao diện bằng ảnh chụp thật:

```bash
npm i playwright-core --no-save     # --no-save để package.json không dính devDeps (bẫy #4)
node shots.js                       # ảnh ra thư mục tạm, đường dẫn in ở cuối
SHOTS_DIR=./anh node shots.js       # hoặc chỉ định chỗ lưu
```

Script dùng **trình duyệt sẵn có trên máy** (Edge → Chrome → Chromium) nên không phải tải
~150MB browser về. Nó chụp 11 màn hình phủ cả host lẫn điện thoại, và in ra mọi lỗi console
gặp phải — chạy xong nhớ đọc dòng cuối.

---

## Sửa nội dung câu hỏi

Toàn bộ trong `game-data.js`, mảng `ROUNDS`. Thêm/bớt phần tử là code tự chạy theo, không phải
sửa gì thêm ở `server.js` hay client.

```js
{
  type: 'situation',              // 'situation' | 'theory' | 'case'
  tag: 'Chăm sóc người cao tuổi', // nhãn nhỏ trên màn hình
  seconds: 30,
  title: 'Tiêu đề ngắn',
  text: 'Nội dung tình huống…',
  options: [
    { key: 'A', text: '…', e: [5, -12, -5] },   // vòng situation
    { key: 'B', text: '…', correct: true }       // vòng theory / case
  ],
  best: 'C',        // tuỳ chọn, hiện vương miện 👑 lúc công bố
  lesson: 'Liên hệ giáo trình. Hỗ trợ **đậm**, *nghiêng*, và > trích dẫn.'
}
```

---

## Việc chưa làm — chỗ có thể code tiếp

| Việc | Ghi chú |
|---|---|
| **Deploy lên Render** | Chưa làm. Các bước ở mục 2 của `README.md` |
| Âm thanh | Chưa có. Tiếng đếm ngược + tiếng công bố kết quả sẽ tăng không khí lớp |
| Xuất kết quả | Nút tải bảng xếp hạng ra CSV/ảnh để nộp thầy làm minh chứng |
| Biểu đồ tiến triển | Đồ thị 3 chỉ số qua 15 vòng ở màn hình kết thúc |
| Đồng hồ đếm ngược trên điện thoại | Hiện chỉ có số giây ở thanh trên, chưa có vòng tròn như host |
| Chọn số vòng trước khi chơi | Tạm thời dùng nút "🏁 Kết thúc ngay" nếu bị nhắc giờ |
| Đa dạng thứ tự phương án | Xáo trộn A/B/C/D mỗi đội để chống nhìn bài nhau |

---

## Tài liệu liên quan (nằm trong Claude Project "MLN131")

- `claude/ke-hoach-thuyet-trinh-chuong-7.md` — kế hoạch thuyết trình đầy đủ, công thức **4 GIỮ**,
  bảng soi 4 chức năng vào case ông Hùng. Nội dung game bám sát file này
- `claude/game-gia-dinh-hanh-phuc.md` — tóm tắt thiết kế game
