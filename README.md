# 🏠 Gia Đình Hạnh Phúc Trong Thời Kỳ Quá Độ

Trò chơi ôn tập **Chương 7 — Vấn đề gia đình trong thời kỳ quá độ lên chủ nghĩa xã hội** (MLN131).
Người dẫn tạo phòng trên máy chiếu, 8 đội dùng điện thoại quét QR để vào chơi.

---

## 1. Chạy thử trên máy mình

Cần cài **Node.js 18 trở lên** ([nodejs.org](https://nodejs.org)).

```bash
npm install
npm start
```

Mở trình duyệt:

| Vai trò | Địa chỉ |
|---|---|
| Người dẫn (máy chiếu) | http://localhost:3000/host |
| Đội chơi | http://localhost:3000/play |

Muốn điện thoại vào được khi chạy local: điện thoại phải **cùng wifi** với máy tính, rồi vào
`http://<IP-máy-tính>:3000/play` (xem IP bằng lệnh `ipconfig` trên Windows).

---

## 2. Đưa lên mạng bằng Render (miễn phí)

Repo đã `git init` và commit sẵn. Còn hai bước.

**Bước 1 — Đẩy code lên GitHub**

Tạo một repo **rỗng** tại [github.com/new](https://github.com/new) (đừng tích "Add a README",
sẽ đụng với commit sẵn có). Rồi chạy:

```bash
git remote add origin https://github.com/<tên-github>/<tên-repo>.git
git push -u origin main
```

**Bước 2 — Tạo service trên Render**

File `render.yaml` đã khai báo sẵn toàn bộ cấu hình, nên chỉ cần:

1. Vào [render.com](https://render.com), đăng nhập bằng tài khoản GitHub
2. **New +** → **Blueprint** → chọn repo vừa push → **Apply**
3. Chờ khoảng 2–3 phút

<details>
<summary>Hoặc tạo thủ công nếu không muốn dùng Blueprint</summary>

**New +** → **Web Service** → chọn repo, rồi điền:

| Ô | Giá trị |
|---|---|
| Language | `Node` |
| Build Command | `npm install` |
| Start Command | `node server.js` |
| Instance Type | **Free** |
</details>

Xong, bạn có địa chỉ dạng `https://ten-cua-ban.onrender.com`.
Vào `/host` để tạo phòng, mã QR sinh ra sẽ tự trỏ đúng về địa chỉ này.

**Lần sau muốn cập nhật:** `git push` là Render tự build lại, không phải làm gì thêm.

---

## ⚠️ 3. Lưu ý quan trọng cho ngày thuyết trình

**Gói Free của Render cho server ngủ sau 15 phút không có ai truy cập.**
Lần đánh thức đầu tiên mất khoảng **1 phút** — trang sẽ quay vòng vòng.

👉 **Hôm thuyết trình, mở trang `/host` trước giờ ít nhất 5 phút.** Khi góc phải màn hình hiện
🟢 *Đã kết nối* là server đã tỉnh và sẽ chạy mượt suốt buổi.

Checklist trước khi lên:

- [ ] Mở `/host` sớm 5 phút, thấy đèn 🟢 Đã kết nối
- [ ] Tạo phòng, thử vào bằng 1 điện thoại xem QR có hoạt động không
- [ ] Nếu wifi trường yếu: bảo các đội dùng 4G, hoặc bật **chế độ thủ công** (mục 4)
- [ ] Chuẩn bị 8 bảng giấy ghi A / B / C / D làm phương án dự phòng

---

## 4. Chế độ thủ công — phao cứu sinh khi mất mạng

Nếu hôm đó mạng chết hoàn toàn, vẫn chơi được bình thường:

1. Ở phòng chờ, bấm **“+ Thêm đội thủ công”** 8 lần để tạo 8 đội
2. Tích vào ô **“Chế độ thủ công (host bấm hộ các đội)”**
3. Vào game, các đội **giơ bảng A/B/C/D**, bạn bấm giúp trên màn hình

Có thể bật/tắt chế độ này **giữa chừng** — ví dụ 5 đội có mạng, 3 đội rớt mạng thì vẫn xử lý được.

**Phím tắt:** nhấn `Space` để chốt câu trả lời / sang vòng tiếp theo, khỏi phải rê chuột.

**Bị nhắc giờ?** Nút **“🏁 Kết thúc ngay”** có mặt ở cả màn hình câu hỏi lẫn màn hình công bố.
Bấm là nhảy thẳng tới bảng xếp hạng chung cuộc với số điểm hiện tại — vòng đang dở không được
tính. Có hộp thoại xác nhận nên không sợ bấm nhầm.

---

## 5. Luật chơi

Mỗi đội là một gia đình, bắt đầu với 3 chỉ số ở mức **50**:

| | Chỉ số |
|---|---|
| 💰 | Kinh tế |
| ❤️ | Hạnh phúc |
| 📚 | Giáo dục |

**15 vòng, khoảng 12–15 phút:**

| Vòng | Loại | Cơ chế |
|---|---|---|
| 1, 2, 3 | Tình huống gia đình | Mỗi phương án cộng/trừ khác nhau lên 3 chỉ số. Không có phương án nào toàn thắng |
| **4** | **Câu lý thuyết (event)** | Đúng → **+5 cả 3 chỉ số**, cộng thêm **1 điểm mỗi giây còn lại** |
| 5, 6, 7 | Tình huống | |
| **8** | **Câu lý thuyết (event)** | |
| 9, 10, 11 | Tình huống | |
| **12 → 15** | **Chặng cuối — 4 câu lý thuyết liền** | Cùng cách tính, nhưng đổi sang tông cam đào |

Vòng tình huống có **35 giây**, vòng lý thuyết **30 giây**.

**Cách tính điểm:**

```
Điểm = chỉ số THẤP NHẤT × 3      ← không phải tổng, cũng không phải trung bình
```

**Gia đình chỉ mạnh bằng mặt yếu nhất của nó.** Nâng chỉ số đang cao thì điểm không nhúc nhích;
muốn lên hạng phải cứu đúng cái đang tụt lại. Ví dụ:

| Đội | 💰 | ❤️ | 📚 | Tổng | Yếu nhất | **Điểm** |
|---|---|---|---|---|---|---|
| A | 15 | 74 | 125 | 214 | 💰 15 | **45** |
| B | 44 | 46 | 83 | 173 | 💰 44 | **132** ✅ |
| C | 48 | 33 | 52 | 133 | ❤️ 33 | **99** ✅ |

Đội A tổng cao nhất bảng (214) nhưng xếp **bét** vì bỏ đói kinh tế. Đội C tổng thấp nhất (133)
vẫn vượt được A — phản ánh đúng tinh thần *"phát triển toàn diện, tiến bộ, hạnh phúc và bền
vững"* của giáo trình.

Màn hình kết quả chỉ rõ chỉ số nào đang là mắt xích yếu, để đội biết phải cứu cái gì.
Nếu hai đội hoà điểm thì đội có tổng 3 chỉ số cao hơn đứng trên.

**Câu sự kiện có hiệu ứng riêng:** các vòng lý thuyết mở đầu một cụm (vòng 4, 8 và 12)
sẽ chiếu một màn công bố toàn màn hình bắn giấy vụn confetti trước khi hiện câu hỏi. Đồng hồ chỉ
bắt đầu chạy sau khi màn này tắt nên các đội không bị mất giây trả lời nào. Suốt vòng đó, màn hình
giữ viền nét đứt và ngả màu — tím cho câu lý thuyết lẻ, cam đào cho chặng cuối — để cả lớp còn
nhận ra đây là câu ăn điểm lớn.

**Ở vòng sự kiện, trả lời càng nhanh cộng càng nhiều.** Ngoài mức cơ bản, đội trả lời đúng còn
được thưởng thêm **tính theo số giây còn lại trên đồng hồ**, giảm dần về 0 khi hết giờ:

```
Được cộng = 5  +  số giây còn lại trên đồng hồ
```

**Đồng hồ tụt 1 giây thì phần thưởng tụt đúng 1 điểm.** Con số các đội đang nhìn trên đồng hồ
chính là số điểm thưởng còn lại — không cần giải thích công thức gì thêm với cả lớp.

| Bấm khi đồng hồ còn | Thưởng tốc độ | Tổng cộng vào mỗi chỉ số |
|---|---|---|
| 30/30 giây | +30 | **+35** |
| 20/30 giây | +20 | **+25** |
| 10/30 giây | +10 | **+15** |
| 1/30 giây | +1 | **+6** |

Màn hình điện thoại in thẳng ra *"Bấm khi đồng hồ còn 22/30 giây"* để đội tự đối chiếu được.

Thưởng này cộng **đều cả ba chỉ số** nên không phá bài học cân bằng — nó thưởng kiến thức và
phản xạ, còn thứ quyết định thứ hạng vẫn là chỉ số yếu nhất. Đội trả lời đúng mà chậm vẫn nhận
đủ mức cơ bản, không ai bị phạt.

⚠️ **Chế độ thủ công tắt thưởng tốc độ**, vì lúc đó máy đo tốc độ bấm của người dẫn chứ không
phải tốc độ nghĩ của các đội — đội nào được bấm trước sẽ ăn oan. Mọi đội trả lời đúng đều nhận
đúng mức cơ bản như nhau.

**Âm thanh — chỉ phát ở máy chiếu, điện thoại các đội hoàn toàn im lặng.**

| Nghe thấy gì | Lúc nào |
|---|---|
| Nhạc nền phòng chờ | trang chủ, và màn tạo phòng / phòng chờ / kết thúc của người dẫn |
| Nhạc nền lúc chơi | các vòng tình huống và màn công bố kết quả |
| Tiếng thông báo | ngay khi màn công bố câu sự kiện hiện lên |
| Nhạc riêng của câu sự kiện | suốt các vòng lý thuyết |
| Tiếng "tinh" | mỗi khi có thêm một đội chốt đáp án |

Góc trên bên phải có **nút bật/tắt tiếng**. Trình duyệt không cho phát nhạc trước khi bạn chạm
vào trang, nên nút sẽ **nhấp nháy vàng** và ghi "Bấm để bật tiếng" — chạm vào bất kỳ đâu trên
trang là nhạc tự lên, không cần bấm đúng nút đó. Lựa chọn tắt tiếng được nhớ lại cho lần sau.

💡 Mở trang chủ và bấm thử một cái **trước giờ thuyết trình** để nhạc sẵn sàng, khỏi loay hoay
trước cả lớp.

---

## 6. Sửa nội dung câu hỏi

Toàn bộ nội dung nằm trong **một file duy nhất: `game-data.js`**. Không cần đụng vào code khác.

```js
{
  type: 'situation',              // 'situation' | 'theory'
  tag: 'Chăm sóc người cao tuổi', // nhãn nhỏ hiện trên màn hình
  seconds: 30,                    // thời gian trả lời
  title: 'Tiêu đề ngắn',
  text: 'Nội dung tình huống…',
  options: [
    // Vòng tình huống: e = [kinh tế, hạnh phúc, giáo dục]
    { key: 'A', text: 'Phương án A', e: [5, -12, -5] },
    // Vòng lý thuyết: đánh dấu đáp án đúng
    { key: 'B', text: 'Phương án B', correct: true }
  ],
  best: 'C',                      // (tuỳ chọn) phương án tối ưu, hiện vương miện 👑
  lesson: 'Phần liên hệ giáo trình. Dùng **chữ đậm** và > để trích dẫn.'
}
```

Sửa xong thì `git push`, Render tự deploy lại sau khoảng 2 phút.

Muốn đổi số vòng thì chỉ cần thêm/bớt phần tử trong mảng `ROUNDS` — code tự chạy theo,
không phải sửa gì thêm.

---

## 7. Cấu trúc file

```
├─ server.js         Server: HTTP + WebSocket, luật chơi, chấm điểm
├─ game-data.js      ★ TOÀN BỘ NỘI DUNG CÂU HỎI — sửa ở đây
├─ package.json
├─ test-sim.js       Test tự động (giả lập 1 host + 8 đội)
├─ shots.js          Chụp ảnh màn hình để kiểm tra giao diện
│                    (cần cài thêm: npm i -D playwright)
└─ public/
   ├─ index.html     Trang chủ: chọn vai Host hay Đội chơi
   ├─ host.html      Màn hình máy chiếu
   ├─ host.js
   ├─ play.html      Màn hình điện thoại
   ├─ play.js
   └─ style.css
```

Chạy test bất cứ lúc nào để chắc chắn không hỏng gì:

```bash
npm start          # cửa sổ 1
node test-sim.js   # cửa sổ 2
```

---

## 8. Vài chi tiết kỹ thuật đã xử lý sẵn

- **Chống gian lận** — đáp án đúng và bảng điểm cộng/trừ **không bao giờ** được gửi xuống điện
  thoại trong lúc đang hỏi. Học sinh có mở DevTools cũng không thấy được đáp án.
- **Tự vào lại** — điện thoại khoá màn hình hoặc rớt wifi sẽ tự động vào lại đúng đội cũ, giữ
  nguyên điểm (lưu token trong `localStorage`).
- **Heartbeat 25 giây** — chống proxy của trường tự cắt kết nối để lâu không hoạt động.
- **Host F5 không mất phòng** — mã phòng lưu trong `sessionStorage`, tải lại trang là khôi phục.
- **Không trả lời bị phạt nhẹ** ở vòng tình huống (−3 💰 / −5 ❤️ / −3 📚) để các đội không
  ngồi im chờ xem đội khác chọn gì.
- Chỉ số bị chặn trong khoảng **0–200**, không âm và không phi mã.

---

*Nguồn nội dung: Giáo trình Chủ nghĩa xã hội khoa học (2021), Chương 7, tr.239–268.*
