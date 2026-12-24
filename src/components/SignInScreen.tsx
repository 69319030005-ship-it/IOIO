import { useState } from 'react';
import { BookOpen, ShieldCheck, PieChart, BellRing, Loader2, AlertCircle } from 'lucide-react';
import { useAuthLedger } from './AuthLedgerContext';

const HERO_IMAGE = '/src/assets/images/signin_finance_desk_1798107325306.jpg';

export function SignInScreen() {
  const { signInWithGoogle, authLoading, authError, clearAuthError } = useAuthLedger();
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="min-h-screen bg-[#F6F7F6] flex flex-col">
      <header className="w-full max-w-[1200px] mx-auto px-6 py-5 flex items-center justify-between gap-8">
        <span className="font-display text-lg font-bold tracking-tight text-[#141A16] whitespace-nowrap shrink-0">
          สมุดเงิน
        </span>
        <button
          type="button"
          onClick={() => void signInWithGoogle()}
          disabled={authLoading}
          className="px-4 py-2 text-sm font-medium text-[#14532D] border border-[#14532D]/25 bg-white hover:bg-[#EBF3EE] rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
        >
          เข้าสู่ระบบ
        </button>
      </header>

      <main className="flex-1 flex items-center w-full max-w-[1200px] mx-auto px-6 pb-14 pt-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch w-full">
          {/* Left column: Clear copy + Google Auth */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <h1
              className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-[#141A16] leading-[1.22] mb-5"
              style={{ textWrap: 'balance' }}
            >
              บันทึกรายรับ–รายจ่ายให้ชัดเจน เห็นภาพรวมการเงินทันที
            </h1>

            <p className="text-[15px] sm:text-base text-[#526057] leading-relaxed max-w-xl mb-8">
              ติดตามรายรับ รายจ่าย สัดส่วนค่าใช้จ่ายรายหมวดหมู่ และตั้งงบแจ้งเตือนรายเดือนได้ในที่เดียว
              ข้อมูลของคุณจะถูกจัดเก็บแยกบัญชีและอัปเดตแบบเรียลไทม์
            </p>

            {authError && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-3 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-[#991B1B]"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p>{authError}</p>
                </div>
                <button
                  type="button"
                  onClick={clearAuthError}
                  className="text-xs font-medium underline underline-offset-2 shrink-0 hover:text-red-900"
                >
                  ปิด
                </button>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-10">
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                disabled={authLoading}
                className="inline-flex items-center justify-center gap-3 px-6 py-3.5 text-sm font-semibold text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
              >
                {authLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    กำลังเข้าสู่ระบบ...
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#FFFFFF"
                        d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
                      />
                    </svg>
                    เข้าสู่ระบบด้วย Google
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-8 border-t border-[#E0E5E1]">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-[#141A16] mb-1">
                  <PieChart className="w-4 h-4 text-[#14532D] shrink-0" />
                  <span>กราฟสัดส่วน</span>
                </div>
                <p className="text-xs text-[#526057] leading-relaxed">
                  แยกค่าใช้จ่ายตามหมวดหมู่และแนวโน้ม 6 เดือน
                </p>
              </div>
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-[#141A16] mb-1">
                  <BellRing className="w-4 h-4 text-[#B45309] shrink-0" />
                  <span>แจ้งเตือนเกินงบ</span>
                </div>
                <p className="text-xs text-[#526057] leading-relaxed">
                  เตือนทันทีเมื่อใช้จ่ายใกล้เต็มหรือเกินงบที่ตั้งไว้
                </p>
              </div>
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-[#141A16] mb-1">
                  <ShieldCheck className="w-4 h-4 text-[#14532D] shrink-0" />
                  <span>ซิงก์เรียลไทม์</span>
                </div>
                <p className="text-xs text-[#526057] leading-relaxed">
                  ข้อมูลปลอดภัยเฉพาะบัญชีของคุณบน Firebase
                </p>
              </div>
            </div>
          </div>

          {/* Right column: Full-height calm editorial visual */}
          <div className="lg:col-span-6 min-h-[280px] lg:min-h-[460px]">
            <div className="w-full h-full rounded-xl overflow-hidden border border-[#E0E5E1] bg-[#E8ECE9]">
              {!imgFailed ? (
                <img
                  src={HERO_IMAGE}
                  alt="สมุดบัญชีรายรับรายจ่ายสีเขียวเข้มและปากกาบนโต๊ะทำงาน"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-10 bg-gradient-to-br from-[#EFF3F0] to-[#DCE4DE] text-[#14532D]">
                  <BookOpen className="w-12 h-12 mb-3 opacity-80" />
                  <p className="text-sm font-medium">สมุดเงิน — บันทึกรายรับ–รายจ่าย</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <footer className="w-full max-w-[1200px] mx-auto px-6 py-5 border-t border-[#E0E5E1] flex flex-wrap items-center justify-between gap-4 text-xs text-[#748379]">
        <span>สมุดเงิน · การเงินส่วนบุคคล</span>
        <span>เชื่อมต่อฐานข้อมูลส่วนตัวแบบเรียลไทม์</span>
      </footer>
    </div>
  );
}
