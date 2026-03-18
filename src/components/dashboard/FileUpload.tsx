import { useRef, useCallback } from "react";
import { Upload, FileUp } from "lucide-react";
import { parseServiceData, ServiceOrder } from "@/lib/parseServiceData";
import { toast } from "sonner";

export interface UploadedFile {
  id: string;
  name: string;
  orders: ServiceOrder[];
  uploadedAt: Date;
}

interface FileUploadProps {
  onFileLoaded: (file: UploadedFile) => void;
}

const FileUpload = ({ onFileLoaded }: FileUploadProps) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((file: File) => {
    if (!file.name.endsWith('.csv')) {
      toast.error("กรุณาอัปโหลดไฟล์ CSV เท่านั้น");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const orders = parseServiceData(text);

        if (orders.length === 0) {
          toast.error("ไม่พบข้อมูลในไฟล์ กรุณาตรวจสอบรูปแบบ CSV");
          return;
        }

        const uploaded: UploadedFile = {
          id: `file-${Date.now()}`,
          name: file.name,
          orders,
          uploadedAt: new Date(),
        };

        onFileLoaded(uploaded);
        toast.success(`อัปโหลดสำเร็จ: ${file.name} (${orders.length} รายการ)`);
      } catch (err) {
        toast.error("เกิดข้อผิดพลาดในการอ่านไฟล์");
        console.error(err);
      }
    };
    reader.readAsText(file);
  }, [onFileLoaded]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  return (
    <div
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onClick={() => inputRef.current?.click()}
      className="flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-primary/30 bg-primary/5 hover:bg-primary/10 hover:border-primary/50 cursor-pointer transition-all duration-200 group"
    >
      <FileUp className="w-4 h-4 text-primary group-hover:scale-110 transition-transform" />
      <span className="text-sm text-primary font-medium whitespace-nowrap">อัปโหลด CSV</span>
      <input
        ref={inputRef}
        type="file"
        accept=".csv"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
          e.target.value = '';
        }}
      />
    </div>
  );
};

export default FileUpload;
