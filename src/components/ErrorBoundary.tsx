import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    let readable = 'เกิดข้อผิดพลาดที่ไม่คาดคิด กรุณาลองโหลดหน้าใหม่อีกครั้ง';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string };
      if (parsed?.error?.includes('Missing or insufficient permissions')) {
        readable = 'ไม่มีสิทธิ์เข้าถึงข้อมูลในส่วนนี้ กรุณาตรวจสอบการเข้าสู่ระบบหรือสิทธิ์ฐานข้อมูล';
      } else if (parsed?.error?.includes('Quota exceeded')) {
        readable = 'ใช้งานโควตาฐานข้อมูลครบกำหนดประจำวันแล้ว กรุณาลองใหม่อีกครั้งในวันถัดไป';
      }
    } catch {
      if (error.message && error.message.length < 200) {
        readable = error.message;
      }
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F7F6] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E0E5E1] rounded-xl p-8 text-center">
            <div className="w-12 h-12 rounded-full bg-red-50 text-[#B91C1C] flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-lg font-semibold text-[#141A16] mb-2">เกิดข้อผิดพลาดในระบบ</h1>
            <p className="text-sm text-[#526057] mb-6 leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              โหลดหน้าใหม่
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
