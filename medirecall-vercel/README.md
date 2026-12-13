# MediRecall – Sổ tay ghi nhớ Y khoa

Ứng dụng học và ôn tập kiến thức y khoa, viết bằng React + TypeScript + Vite. Dự án không cần backend hoặc API key để chạy.

## Chạy trên máy tính

Yêu cầu Node.js 20 trở lên.

```bash
npm install
npm run dev
```

Mở URL mà Vite hiển thị (thường là `http://localhost:5173`).

## Build thử trước khi deploy

```bash
npm run build
npm run preview
```

Thư mục build đầu ra là `dist`.

## Deploy lên Vercel

### Cách 1: GitHub (khuyên dùng)

1. Giải nén thư mục dự án.
2. Tạo repository GitHub mới và upload toàn bộ nội dung thư mục `medirecall-vercel` lên repository.
3. Đăng nhập [Vercel](https://vercel.com), chọn **Add New → Project**.
4. Import repository GitHub vừa tạo.
5. Vercel thường tự nhận diện Vite. Kiểm tra cấu hình:
   - Framework Preset: `Vite`
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Install Command: `npm install`
6. Nhấn **Deploy**. Sau khi build thành công, Vercel cấp URL website.

### Cách 2: Vercel CLI

```bash
npm install -g vercel
vercel
```

Làm theo hướng dẫn trong terminal. Khi muốn deploy production:

```bash
vercel --prod
```

## Chức năng

- Tạo môn học, cụm bài học, thẻ kiến thức và câu hỏi trắc nghiệm.
- Mỗi thẻ cơ/gân có sáu nhóm ghi nhớ: nguyên ủy, bám tận, đường đi, chức năng, thần kinh chi phối, nghiệm pháp.
- Flashcard tự sinh từ các trường kiến thức; đánh giá Chưa nhớ / Khó / Tốt / Dễ.
- Lặp lại ngắt quãng với lịch ôn cơ bản.
- Quiz có giải thích, trò chơi nối cặp, thử thách 60 giây và ca lâm sàng.
- Theo dõi tiến độ, mục tiêu học và đồng hồ học tập.
- Xuất/nhập JSON để sao lưu và chuyển dữ liệu.
- Có dữ liệu mẫu cho cụm bài Viêm quanh khớp vai – chóp xoay.

## Lưu ý về dữ liệu

Bản này lưu dữ liệu trong `localStorage` của trình duyệt. Vì vậy:

- Dữ liệu không tự đồng bộ giữa các trình duyệt hoặc thiết bị.
- Nếu xóa dữ liệu trang web hoặc đổi thiết bị, cần nhập file JSON đã xuất trước đó.
- Muốn đồng bộ nhiều thiết bị, cần bổ sung backend (ví dụ Supabase/Firebase) ở một giai đoạn sau.

## Lưu ý y khoa

Nội dung khởi tạo là mẫu học tập, cần đối chiếu giáo trình và hướng dẫn lâm sàng. Nghiệm pháp khám không nên được dùng riêng lẻ để kết luận chẩn đoán. Ứng dụng chỉ hỗ trợ học tập, không thay thế đánh giá của nhân viên y tế.
