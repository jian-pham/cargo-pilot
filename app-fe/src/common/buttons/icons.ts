import {
  CalculatorIcon, CheckIcon, CopyIcon, DownloadIcon, ExternalLinkIcon, FileTextIcon, KeyRoundIcon, ListIcon, type LucideIcon, MailIcon, PrinterIcon, RefreshCwIcon, SearchIcon, SendIcon, UploadIcon, UsersIcon,
  XIcon,
} from 'lucide-react';

/** What a button can be given. The names are stored, so one is never renamed. Their texts are in `programButtons.icons`. */
export const BUTTON_ICONS: Record<string, LucideIcon> = {
  key: KeyRoundIcon, printer: PrinterIcon, mail: MailIcon, send: SendIcon, download: DownloadIcon, upload: UploadIcon, copy: CopyIcon, check: CheckIcon, cancel: XIcon, refresh: RefreshCwIcon,
  search: SearchIcon, list: ListIcon, file: FileTextIcon, calculator: CalculatorIcon, users: UsersIcon, open: ExternalLinkIcon,
};
