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

**Trạng thái: ĐÃ XONG, ĐÃ DEPLOY.** 65/65 test đạt.
Đang chạy ở https://gia-dinh-hanh-phuc.onrender.com

---

## Công nghệ (ràng buộc: phải miễn phí)

| Lớp | Chọn gì | Lý do |
|---|---|---|
| Server | Node.js ≥18 + `ws` | 1 tiến trình, HTTP tĩnh + WebSocket **cùng cổng** → không dính CORS |
| Hosting | Render gói Free | 750 giờ/tháng, HTTPS sẵn (điện thoại bắt buộc cần HTTPS) |
| Lưu trữ | **RAM** (`Map` trong Node) | Game chỉ sống 15 phút, cố tình **không** dùng database |
| Frontend | HTML/CSS/JS thuần | Không framework, không build step → deploy chỉ là `node server.js` |
| QR | Gói `qrcode`, sinh **phía server** | Trả về data-URL, client không cần thư viện nào |
| Font | Google Fonts qua thẻ `<link>` | Baloo 2 + Nunito + Patrick Hand — 3 dòng HTML, vẫn không build step |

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
   ├─ eventfx.js     Màn công bố câu sự kiện: overlay + giấy vụn canvas (dùng chung)
   ├─ sound.js       Nhạc nền + tiếng báo — CHỈ nạp ở index.html và host.html
   ├─ sound/         6 file mp3 (~9MB, có commit vào git vì Render deploy từ git)
   └─ style.css      CSS dùng chung (biến màu/mực, nút sticker, 4 phương án, chỉ số)
```

---

## Giao diện — "VỞ NHÁP"

Giấy kem, nét mực vẽ tay, khối màu phẳng kiểu bút màu, **bóng CỨNG lệch** kiểu miếng dán.
Không gradient, không kính mờ, không quầng sáng — chiều sâu đến từ **viền mực dày + bóng đặc**.
Toàn bộ token ở `:root` trong `public/style.css`.
**Sửa màu thì sửa biến, đừng ghi mã màu thẳng vào component.**

| Nhóm | Biến | Dùng ở đâu |
|---|---|---|
| Giấy | `--paper` nền · `--paper-2` chìm · `--card` mặt thẻ | nền trang, `.card`, `.panel` |
| Mực | `--ink` chính · `--ink-2` phụ · `--ink-3` mờ · `--line` viền · `--lw` độ dày nét | chữ và **mọi** đường viền |
| Màu bút | `--lemon` `--sky` `--peach` `--mint` `--lilac` `--rose` | nút, nhãn, dải màu phương án |
| Bóng cứng | `--hard-sm` `--hard` `--hard-lg` | mọi bề mặt nổi |
| Ba chỉ số | `--eco` `--hap` `--edu` | chữ số chỉ số, cột bảng |
| Bốn phương án | `--a` `--b` `--c` `--d` → biến cục bộ `--tint` | viên chữ cái `.kk`, dải mép trên |
| Font | `--display` Baloo 2 · `--sans` Nunito · `--hand` Patrick Hand | tiêu đề · thân bài · nhãn viết tay |
| Nhịp | `--spring` (nảy) · `--ease` (mượt) · `--snap` (bấm nút) | mọi transition/animation |

**Nguyên tắc đã theo — giữ cho nhất quán:**

- **Bóng phải CỨNG** (`4px 4px 0`, blur = 0). Đổi sang bóng tán mờ là mất sạch chất sticker,
  giao diện lập tức trông như một bản Material Design nhạt nhoà.
- **Vật lý nút bấm:** rê chuột thì dịch `translate(-2px,-2px)` và bóng dài ra; bấm thì dịch
  `translate(4px,4px)` và bóng **về 0** — đúng bằng khoảng lệch của bóng, nên cảm giác như
  miếng dán bị ấn lún xuống mặt giấy. `.btn`, `.opt`, `.choice` đều theo công thức này.
- **KHÔNG tô kín 4 phương án bằng màu.** Thẻ là giấy trắng; phân biệt bằng **viên chữ cái tròn
  `.kk` tô màu** + **dải màu 7px ở mép trên**.
- ⚠️ **Viên `.kk` là thứ DUY NHẤT phân biệt 4 phương án.** Cả `host.js` lẫn `play.js` đều phải
  render nó. Đã có lần `play.js` chỉ render `.shape` (mà CSS ẩn đi) → 4 ô trắng y hệt nhau,
  đội không biết mình bấm gì.
- **Hai lớp nền của `body`:** `::before` rải hoạ tiết doodle (SVG data-URI, nét `rgba(38,49,77,.062)`
  — đậm hơn là chữ đọc mệt), `::after` phủ vân giấy `feTurbulence` với `mix-blend-mode: multiply`.
- **Chữ Việt cần line-height rộng hơn Latin** (dấu chồng `ộ ế ữ` dễ bị cắt). Tiêu đề để tối
  thiểu 1.26. Xem thêm bẫy #5 về font.
- **Emoji chỉ ở chỗ có chức năng:** 💰❤️📚 cho ba chỉ số và avatar đội. Icon còn lại là SVG inline
  vẽ bằng `stroke="#26314d"` cho khớp màu mực.
- **Số luôn `tabular-nums`** để cột điểm không nhảy khi cập nhật.
- Màn câu hỏi của host giãn hết chiều cao màn hình (`#scQuestion` là flex column, `#qOptions`
  `flex:1`) — vì `body` là flex column, thanh trên phải ghi rõ `width:100%` không sẽ co lại giữa.
- Đồng hồ đếm ngược tô bằng `stroke: url(#timerGrad)` — **`<defs>` gradient đó nằm trong
  `host.html`**, xoá là vòng đếm mất màu.

**Font nạp từ Google Fonts** (3 thẻ `<link>` trong mỗi file HTML, không có build step).
Wifi lớp chết thì rơi về `Segoe UI` — bố cục giữ nguyên, chỉ mất chất viết tay.
---

## Luật chơi (phần logic quan trọng nhất)

3 chỉ số, đều bắt đầu ở **50**, bị chặn trong khoảng **[0, 300]**:
💰 `eco` Kinh tế · ❤️ `hap` Hạnh phúc · 📚 `edu` Giáo dục

**Nhịp 15 vòng — cứ 3 tình huống thì 1 câu lý thuyết:**

| Vòng | `type` | Cơ chế |
|---|---|---|
| 1–3, 5–7, 9–11 | `situation` | Mỗi phương án có `e: [eco, hap, edu]` cộng/trừ khác nhau. Không phương án nào toàn thắng |
| 4, 8 | `theory` | 30s. Đúng → `+THEORY_BONUS` (5) lên **cả 3** chỉ số, cộng thêm 1 điểm mỗi giây còn lại → tối đa **+35** |
| 12–15 | `theory` | Cụm lý thuyết **chặng cuối**, 4 câu liền. Cùng cách tính, nhưng đổi sang tông cam đào |

Vòng tình huống để **35 giây**, vòng lý thuyết **30 giây** (`seconds` trong `game-data.js`).
Không còn loại `case` — bộ đề chỉ còn `situation` và `theory`.

**Thưởng tốc độ ở vòng sự kiện** — `speedBonusOf()` trong `server.js`:

```js
secondsLeft = ceil((deadline − answeredAt) / 1000)      // kẹp vào [0, r.seconds]
speed       = secondsLeft × SPEED_PER_SECOND            // 1 điểm mỗi giây còn lại
gained      = THEORY_BONUS + speed                      // cộng đều lên CẢ 3 chỉ số
```

Ba điểm dễ làm sai:

- **Tính theo GIÂY, và làm tròn LÊN** — để `secondsLeft` khớp đúng con số đội nhìn thấy trên
  đồng hồ đếm ngược lúc bấm (`host.js` và `play.js` đều hiện `Math.ceil`). Nhờ vậy người dẫn
  giải thích được ngay: "đồng hồ còn 15/20 giây thì ăn 3/4 mức thưởng", và màn hình điện thoại
  in thẳng ra "Bấm khi đồng hồ còn 13/20 giây". Đổi sang mili-giây là số thưởng hết khớp với
  thứ đang hiện trên màn hình.
- Kẹp trên bằng **`r.seconds`**, tức đúng độ dài cửa sổ trả lời. Thiếu chỗ kẹp này thì đội bấm
  ngay lúc overlay vừa tắt sẽ ăn thêm cả mấy giây `INTRO_MS` của màn công bố.
- Đây là phần cộng **THÊM** lên trên `THEORY_BONUS`, không phải chia nhỏ mức cơ bản ra. Đội trả
  lời đúng mà chậm vẫn được +5, không ai về tay không.
- **`STAT_MAX` phải nới theo.** Thưởng tối đa 35/vòng × 6 vòng lý thuyết = 210, cộng với 50 điểm
  khởi đầu và phần tình huống thì trần 200 cũ bị đụng — mà đụng trần là các đội hoà điểm hàng
  loạt, mất hẳn ý nghĩa xếp hạng. Hiện để **300**, và `test-sim.js` có canh riêng việc này.
  Đổi `STAT_MAX` thì nhớ sửa luôn thang thanh chỉ số trong `statsHtml()` của `play.js`.
- **Chế độ thủ công trả về 0.** Lúc đó dấu thời gian đo tốc độ bấm của host chứ không phải tốc
  độ nghĩ của đội — đội nào được host bấm trước sẽ ăn oan. Server đặt luôn `speedMax = 0` trong
  payload để client biết mà ẩn phần "trả lời nhanh" đi.

Vì thưởng tốc độ cộng **đều cả ba chỉ số**, nó không đụng gì tới bài học cân bằng: nó thưởng
kiến thức và phản xạ, còn thứ quyết định thứ hạng vẫn là chỉ số yếu nhất.

`round:reveal` mang thêm `speedMax` (mức tối đa của vòng) và mỗi phần tử `results` có `speed`
(đội đó ăn được bao nhiêu), `secondsLeft` (đồng hồ còn mấy giây lúc bấm) cùng `gained`
(tổng cộng vào mỗi chỉ số).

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

**Câu sự kiện — màn công bố có giấy vụn confetti**

`introFor(idx)` trong `server.js` quyết định vòng nào được mở màn: **mọi vòng `theory`** và
chỉ vòng lý thuyết **MỞ ĐẦU một cụm** — tức vòng lý thuyết mà vòng ngay trước nó không phải
lý thuyết. Với bộ đề hiện tại là vòng 4, 8 và 12; vòng 13–15 nằm trong cụm cuối nên không lặp
lại cho đỡ lê thê.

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
| Giấy vụn rơi | canvas `.ev-amb` — `startEventAmbient()` / `stopEventAmbient()` trong `eventfx.js` |
| Viền mực nét đứt nhấp nháy quanh câu hỏi | `.ev-on::before` |
| Nền ngả màu thở + viên chữ cái lắc nhịp | `.ev-on::after` qua biến `--ev-wash`, và `.ev-on .opt .kk` |

Client bật lớp giấy vụn ngay sau khi overlay tắt và **tắt ở `round:reveal` / `game:over` /
`game:reset`** — quên tắt là điện thoại chạy canvas cả buổi, nóng máy và tụt pin.

⚠️ Ba bẫy đã gặp ở lớp giấy vụn:

- `.ev-amb` là **canvas**, tức replaced element: `inset: 0` KHÔNG kéo giãn nó như `div`.
  Phải ghi rõ `width: 100%; height: 100%`, không thì canvas nằm bẹp 300×150px ở góc trên trái.
- Lớp này để `z-index: 5`, tức **nằm trước nội dung**. Để phía sau thì thẻ phương án che gần hết,
  nhìn từ cuối lớp coi như không thấy gì.
- **Nền là giấy SÁNG.** Không dùng `globalCompositeOperation = 'lighter'` (hạt sáng tan biến hết
  trên nền kem) và không bào alpha để tạo đuôi (vệt mờ trên giấy trông bẩn). Mỗi mảnh phải
  `stroke` viền mực, không thì màu pastel chìm nghỉm. Bản dark mode cũ làm ngược lại cả ba điểm.

Vòng sự kiện giữ class `.ev-on` suốt vòng để nhận ra cả sau khi overlay tắt, cộng thêm
`.ev-case` ở **cụm lý thuyết chặng cuối** để đổi nền sang tông cam đào (câu lý thuyết lẻ là tím).
Client biết được nhờ cờ `finalBlock` do `publicRound()` gửi kèm, không tự suy ra từ số vòng.

---

## Âm thanh

`public/sound.js` — API gọn: `Sound.music(tên)` đổi nhạc nền (tự cross-fade 600ms),
`Sound.sfx(tên)` phát tiếng báo, `Sound.mount(el)` gắn nút bật/tắt.

⚠️ **Chỉ nạp ở `index.html` và `host.html`. TUYỆT ĐỐI không nạp ở `play.html`** — 8 điện thoại
cùng phát nhạc trong lớp là thảm hoạ, và mỗi máy lệch nhau vài trăm mili-giây nên nghe như tiếng
vọng. Âm thanh là việc của cái máy chiếu.

| Bản | File | Phát ở đâu |
|---|---|---|
| `lobbyHome` | `Background_Lobby.mp3` | trang chủ `/` |
| `lobbyHost` | `Background_Lobby_01.mp3` | `/host` — màn tạo phòng, phòng chờ, và màn kết thúc |
| `ingame` | `Background_InGame.mp3` | vòng tình huống thường + màn công bố kết quả |
| `eventTime` | `Event_Time.mp3` | suốt vòng lý thuyết |
| `event` | `Event.mp3` | tiếng báo lúc màn công bố câu sự kiện bật lên |
| `notify` | `Notification.mp3` | mỗi khi có thêm một đội chốt đáp án |

Ba chỗ dễ vướng:

- **Trình duyệt chặn autoplay** cho tới khi người dùng chạm vào trang. `sound.js` bắt cú
  `pointerdown`/`keydown` đầu tiên ở bất kỳ đâu để nhạc tự lên, và nút tiếng nhấp nháy
  (`.sndbtn.nudge`) chừng nào chưa được phép — người dẫn không phải nhớ bấm nút nào.
- **Tiếng báo đội chốt đáp án so theo số đếm**, không phát theo từng `host:state`: biến
  `lastAnswered` trong `host.js`. Server gửi state cả khi có đội vào/ra nên phát bừa là kêu loạn.
- **Màn công bố câu sự kiện tắt nhạc nền trước** (`Sound.music(null)`) rồi mới `sfx('event')`,
  để tiếng thông báo nghe rõ. Hết overlay mới bật `eventTime`.

`Background_Lobby_01.mp3` gần 6MB nên server đặt `Cache-Control: public, max-age=604800` riêng
cho `.mp3` — các file khác vẫn `no-cache` để sửa giao diện là thấy ngay.

Có thêm **thanh kéo âm lượng** (`Sound.mountVolume(el)` gắn vào một `<input type="range">`).
Nó là **hệ số chung** nhân với mức riêng của từng bản nhạc trong `TRACKS`, nên kéo nhỏ vẫn giữ
nguyên tương quan giữa nhạc nền và tiếng báo. Kéo thanh lúc đang tắt tiếng thì tự bật lại.
⚠️ `setGain()` phải `clearInterval(_fade)` trước khi gán `volume`, không thì cross-fade đang chạy
sẽ ghi đè lại giá trị vừa kéo.

Nút tắt tiếng nhớ lựa chọn trong `localStorage` khoá `gdMuted`, âm lượng ở khoá `gdVol`. Đây là ngoại lệ có chủ ý của
bẫy #6 bên dưới: nó là thiết lập của riêng từng máy, không phải state chung của ván chơi.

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
`round:reveal` mang thêm `speedMax`, và mỗi `results[i]` có `speed` + `gained` — xem mục
Thưởng tốc độ ở phần Luật chơi.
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

**5. Font thiếu bộ chữ Việt — kiểm tra TRƯỚC khi đưa vào `--display` / `--sans` / `--hand`.**
Georgia thiếu chữ Việt dựng sẵn: "xếp" hiện thành "xế´p" (ê + dấu sắc rời). Đã kiểm tra bằng
ảnh chụp thật, và Georgia đã bị loại khỏi dự án vì lý do này.

Với font Google, kiểm tra bằng một lệnh — nếu không in ra dòng `/* vietnamese */` thì **đừng dùng**:

```bash
curl -s -A "Mozilla/5.0" "https://fonts.googleapis.com/css2?family=Ten+Font&display=swap" | grep vietnamese
```

Đã kiểm: **Baloo 2 ✅ · Nunito ✅ · Patrick Hand ✅ · Grandstander ✅ · Shantell Sans ✅ ·
Quicksand ✅ · Be Vietnam Pro ✅** — nhưng **Caveat ❌ và Fredoka ❌ KHÔNG có bộ chữ Việt**
(Caveat là lựa chọn "chữ viết tay" hiển nhiên nhất, may mà kiểm tra trước khi dùng).
Font hệ thống an toàn: Cambria, Constantia, Palatino Linotype, Times New Roman, Segoe UI.
Thêm font mới thì vẫn phải soi lại bộ chữ `ữ ự ế ộ ượ ỗ ỹ` bằng ảnh chụp.

**6. Không dùng `localStorage` cho state chung.** Chỉ dùng cho token đội (tự vào lại),
`sessionStorage` cho phiên host, và `gdMuted` cho nút tắt tiếng. Toàn bộ state game nằm ở server.

**7. `animation: ... both` GIẾT CHẾT `:hover` và `:active`.**
Đây là bug đã có thật và im lặng suốt một thời gian: toàn bộ vật lý sticker trên thẻ phương án
đã chết mà nhìn ảnh tĩnh không phát hiện ra.

Animation có `fill-mode: both`/`forwards` giữ luôn giá trị khung hình cuối **sau khi chạy xong**,
ở tầng cascade cao hơn mọi khai báo thường. Nên `.opt { animation: pop .5s both }` cộng với
`.opt:hover { transform: ... }` thì cái `transform: none` của khung cuối sẽ đè, hover và bấm
không nhúc nhích gì cả.

```css
.stagger > * { animation: pop .5s var(--spring) backwards; }   /* ĐÚNG */
.stagger > * { animation: pop .5s var(--spring) both; }        /* SAI — chết hover */
```

Quy tắc: animation vào màn mà khung cuối **trùng trạng thái nghỉ** (`transform: none`) thì dùng
`backwards` — vẫn giữ được trạng thái đầu trước khi chạy, mà chạy xong thì trả quyền cho CSS
thường. Chỉ dùng `both` khi khung cuối **khác** trạng thái nghỉ và phần tử đó **không có** hover
(ví dụ `.mark` giữ độ nghiêng `rotate(-3deg)`, `.evfx-in`, `.fast`).

Kiểm tra bằng trình duyệt thật, đừng tin ảnh tĩnh:

```js
const t0 = await el.evaluate(e => getComputedStyle(e).transform);
await el.hover({ force: true });
const t1 = await el.evaluate(e => getComputedStyle(e).transform);
// t0 === t1  ->  hover đang bị đè
```

`force: true` là bắt buộc nếu phần tử có animation lặp vô hạn — Playwright chờ "element stable"
sẽ treo. Thẻ nào vừa trôi lặp vừa bấm được thì thêm `animation-play-state: paused` lúc hover,
vừa dễ bấm vừa hết treo test.

---

## Cách test

```bash
npm start            # cửa sổ 1
node test-sim.js     # cửa sổ 2  → phải ra "🎉 TẤT CẢ TEST ĐỀU ĐẠT"
```

`test-sim.js` phủ: tạo phòng, 8 đội vào, chặn mã sai / tên trùng, chơi hết 15 vòng, chống rò rỉ
đáp án, xếp hạng giảm dần, chỉ số trong [0,300] và không đụng trần, đúng công thức min×3, đội lệch
chỉ số thua đội đều tay, tự vào lại giữ nguyên điểm, chế độ thủ công, thêm đội thủ công, kết thúc
ngay giữa chừng, thưởng tốc độ ở vòng sự kiện (bấm sớm ăn nhiều hơn bấm muộn, sai/bỏ lượt không
có, thủ công tắt hẳn).

Mục 10 cố tình **chờ thật 8 giây** để so đội bấm sớm với đội bấm muộn — đừng rút ngắn, chênh
lệch nhỏ quá thì khẳng định mất ý nghĩa. Cả bài test mất khoảng 40 giây.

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
  type: 'situation',              // 'situation' | 'theory'
  tag: 'Chăm sóc người cao tuổi', // nhãn nhỏ trên màn hình
  seconds: 30,
  title: 'Tiêu đề ngắn',
  text: 'Nội dung tình huống…',
  options: [
    { key: 'A', text: '…', e: [5, -12, -5] },   // vòng situation
    { key: 'B', text: '…', correct: true }       // vòng theory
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
| Tiếng đếm ngược 5 giây cuối | Đã có nhạc nền và tiếng báo (xem mục Âm thanh), còn thiếu tiếng tích tắc lúc sắp hết giờ |
| Xuất kết quả | Nút tải bảng xếp hạng ra CSV/ảnh để nộp thầy làm minh chứng |
| Biểu đồ tiến triển | Đồ thị 3 chỉ số qua 15 vòng ở màn hình kết thúc |
| Đồng hồ đếm ngược trên điện thoại | Hiện chỉ có số giây ở thanh trên, chưa có vòng tròn như host |
| Chọn số vòng trước khi chơi | Tạm thời dùng nút "🏁 Kết thúc ngay" nếu bị nhắc giờ |
| Đa dạng thứ tự phương án | Xáo trộn A/B/C/D mỗi đội để chống nhìn bài nhau |

---

## Tài liệu liên quan (nằm trong Claude Project "MLN131")

- `claude/ke-hoach-thuyet-trinh-chuong-7.md` — kế hoạch thuyết trình đầy đủ, công thức **4 GIỮ**,
  bảng soi 4 chức năng vào tình huống thực tế
- `claude/game-gia-dinh-hanh-phuc.md` — tóm tắt thiết kế game
