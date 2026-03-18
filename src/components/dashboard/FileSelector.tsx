import { UploadedFile } from "@/components/dashboard/FileUpload";
import { FileText, ChevronDown, Trash2, Clock } from "lucide-react";
import { format } from "date-fns";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";

interface FileSelectorProps {
  files: UploadedFile[];
  activeFileId: string;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
}

const FileSelector = ({ files, activeFileId, onSelect, onDelete }: FileSelectorProps) => {
  const activeFile = files.find(f => f.id === activeFileId);

  if (files.length <= 1) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-secondary border border-border text-sm">
        <FileText className="w-4 h-4 text-primary" />
        <span className="text-foreground truncate max-w-[200px]">{activeFile?.name || "ไม่มีไฟล์"}</span>
        <span className="text-muted-foreground text-xs">({activeFile?.orders.length || 0} รายการ)</span>
      </div>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="flex items-center gap-2 px-3 py-2 rounded-lg bg-secondary border border-border hover:bg-secondary/80 transition-colors text-sm focus:outline-none focus:ring-2 focus:ring-primary/30">
          <FileText className="w-4 h-4 text-primary" />
          <span className="text-foreground truncate max-w-[180px]">{activeFile?.name || "เลือกไฟล์"}</span>
          <span className="text-muted-foreground text-xs">({activeFile?.orders.length || 0})</span>
          <ChevronDown className="w-3.5 h-3.5 text-muted-foreground ml-1" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="w-[340px] bg-card border-border z-50"
      >
        <DropdownMenuLabel className="text-xs text-muted-foreground">เลือกไฟล์ข้อมูล</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {files.map(file => (
          <DropdownMenuItem
            key={file.id}
            onClick={() => onSelect(file.id)}
            className={`flex items-start gap-3 py-2.5 cursor-pointer ${
              file.id === activeFileId ? 'bg-primary/10' : ''
            }`}
          >
            <FileText className={`w-4 h-4 mt-0.5 shrink-0 ${file.id === activeFileId ? 'text-primary' : 'text-muted-foreground'}`} />
            <div className="flex-1 min-w-0">
              <p className={`text-sm truncate ${file.id === activeFileId ? 'text-primary font-medium' : 'text-foreground'}`}>
                {file.name}
              </p>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xs text-muted-foreground">{file.orders.length} รายการ</span>
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {format(file.uploadedAt, "d/M/yyyy HH:mm")}
                </span>
              </div>
            </div>
            {files.length > 1 && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(file.id);
                }}
                className="p-1 rounded hover:bg-destructive/20 text-muted-foreground hover:text-destructive transition-colors shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default FileSelector;
