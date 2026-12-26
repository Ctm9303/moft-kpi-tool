import React from "react";
import Link from "next/link";
import { ShieldCheck, HelpCircle, Home, Lock, MapPin, Camera, Database } from "lucide-react";

const FAQS = [
  {
    q: "Làm thế nào để chấm công chống gian lận trên KAS Portal?",
    a: "Nhân viên KAS vào mục Chấm công (/portal/attendance), bấm CHẤM CÔNG (CHECK IN), cấp quyền vị trí GPS thực tế để hệ thống ghi nhận tọa độ & sai số, sau đó chụp trực tiếp hoặc tải ảnh khuôn mặt để bắt đầu tính giờ làm việc.",
  },
  {
    q: "Nếu đang khảo sát cửa hàng dở dang mà thoát ra thì dữ liệu có mất không?",
    a: "Không. Hệ thống tự động lưu bản nháp cục bộ sau mỗi thay đổi. Khi quay lại cửa hàng đó, hệ thống sẽ hiện thông báo nhắc còn 1 bản chưa lưu và bạn có thể xem/tiếp tục trong mục Lịch sử.",
  },
  {
    q: "Tại sao nhập sai mật khẩu 5 lần lại không đăng nhập được?",
    a: "Để chống tấn công dò mật khẩu (Brute-force), hệ thống tự động khóa tạm thời tài khoản trong 15 phút sau 5 lần nhập sai liên tiếp và ghi vết vào Nhật ký hệ thống (Audit Logs).",
  },
  {
    q: "AI YOLO26 nhận diện bao nhiêu nhãn và cách tính KPI như thế nào?",
    a: "Mô hình AI nhận diện 10 nhãn trọng tâm (các dòng Heineken, Tiger, Lốc, Đối thủ, Ủ đảo, Thùng). Sau khi AI tự điền form và Admin/QC phê duyệt (Approved), hệ thống tự động tính NND, FS (%), Price Compliance và Perfect Store lên HeiView.",
  },
  {
    q: "Phiên làm việc kéo dài bao lâu nếu không thao tác?",
    a: "Vì lý do an toàn thông tin, nếu không có thao tác trong 30 phút liên tục, hệ thống sẽ tự động đăng xuất và yêu cầu xác thực lại.",
  },
];

export default function PrivacyFaqPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-8 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Top bar */}
        <div className="flex items-center justify-between bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold text-slate-900">
                Chính sách Bảo mật &amp; Câu hỏi Thường gặp (FAQ)
              </h1>
              <p className="text-xs text-slate-500">
                Hệ thống Quản lý Merchandising &amp; Theo dõi KPI — Smollan MOFT (Heineken Vietnam)
              </p>
            </div>
          </div>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0"
          >
            <Home className="w-3.5 h-3.5" />
            Trang chủ
          </Link>
        </div>

        {/* Chính sách bảo mật */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-emerald-800 flex items-center gap-2">
            <Lock className="w-4 h-4" />
            1. Chính sách Bảo mật &amp; An toàn Dữ liệu
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <div className="font-bold text-slate-800 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-emerald-600" /> Mã hóa mật khẩu &amp; Xác thực Token
              </div>
              <p>Toàn bộ mật khẩu được băm một chiều bằng thuật toán Bcrypt, xác thực bằng Laravel Sanctum Bearer Token và tự khóa tạm 15 phút nếu nhập sai quá 5 lần.</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <div className="font-bold text-slate-800 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-emerald-600" /> Dữ liệu GPS &amp; Khuôn mặt chấm công
              </div>
              <p>Tọa độ GPS và ảnh khuôn mặt chỉ dùng để đối soát hiện trường chống gian lận chấm công và lưu trữ an toàn trong cơ sở dữ liệu nội bộ.</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <div className="font-bold text-slate-800 flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-emerald-600" /> Phân quyền RBAC chặt chẽ
              </div>
              <p>Phân tách hoàn toàn 4 vai trò (ADMIN, AUDITOR, KAS, CLIENT). Người dùng không thể truy cập trái phép phân hệ ngoài quyền hạn.</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <div className="font-bold text-slate-800 flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-emerald-600" /> Nhật ký truy vết (Audit Logs)
              </div>
              <p>Mọi thao tác phê duyệt KPI, xóa dữ liệu, chấm công và đổi mật khẩu đều được ghi nhận đầy đủ vào bảng nhật ký hệ thống MySQL.</p>
            </div>
          </div>
        </section>

        {/* Câu hỏi thường gặp */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-indigo-800 flex items-center gap-2">
            <HelpCircle className="w-4 h-4" />
            2. Câu hỏi Thường gặp (FAQ)
          </h2>
          <div className="divide-y divide-slate-100">
            {FAQS.map((item, idx) => (
              <div key={idx} className="py-3.5 space-y-1">
                <h3 className="text-xs font-extrabold text-slate-900">
                  {idx + 1}. {item.q}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
