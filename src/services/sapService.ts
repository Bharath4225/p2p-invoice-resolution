// SAP S/4HANA OData V4 Service Contract Interface
import {
  InvoiceException,
  PurchaseOrder,
  GoodsReceipt,
  AuditLogEntry,
  TaskItem,
  NotificationItem,
  SystemSettings,
  DashboardKPISummary,
  ExceptionStatus,
  PriorityLevel,
  UserProfile
} from '../types/sap';

export interface ISapService {
  // Master & Transactional SAP S/4HANA OData Endpoints
  getPurchaseOrders(): Promise<PurchaseOrder[]>;
  getPurchaseOrderByNumber(poNumber: string): Promise<PurchaseOrder | null>;
  getGoodsReceipts(): Promise<GoodsReceipt[]>;
  getGoodsReceiptsByPO(poNumber: string): Promise<GoodsReceipt[]>;
  getSupplierInvoices(): Promise<InvoiceException[]>;
  getInvoiceById(id: string): Promise<InvoiceException | null>;
  getInvoiceByNumber(invoiceNumber: string): Promise<InvoiceException | null>;
  getSuppliers(): Promise<{ id: string; name: string; country: string; rating: string; spendYTD: number }[]>;
  getAccountingDocuments(invoiceNumber: string): Promise<any[]>;

  // Exception Management Operations
  getInvoiceExceptions(filters?: any): Promise<InvoiceException[]>;
  assignException(id: string, newOwner: string, assignedRole: string, user: UserProfile): Promise<InvoiceException>;
  changePriority(id: string, priority: PriorityLevel, user: UserProfile, reason?: string): Promise<InvoiceException>;
  changeStatus(id: string, status: ExceptionStatus, user: UserProfile, note?: string): Promise<InvoiceException>;
  addComment(id: string, text: string, isInternal: boolean, user: UserProfile): Promise<InvoiceException>;
  requestApproval(id: string, approverName: string, justification: string, user: UserProfile): Promise<InvoiceException>;
  approveException(id: string, user: UserProfile, comments?: string): Promise<InvoiceException>;
  rejectException(id: string, reason: string, user: UserProfile): Promise<InvoiceException>;
  escalateException(id: string, escalationTarget: string, reason: string, user: UserProfile): Promise<InvoiceException>;
  markResolved(id: string, reasonCode: string, note: string, user: UserProfile): Promise<InvoiceException>;
  reopenException(id: string, reason: string, user: UserProfile): Promise<InvoiceException>;

  // Approvals & Tasks
  getPendingApprovals(userRole?: string): Promise<InvoiceException[]>;
  getTasks(assignedTo?: string): Promise<TaskItem[]>;
  toggleTaskStatus(taskId: string, completed: boolean, user: UserProfile): Promise<TaskItem>;
  createTask(task: Omit<TaskItem, 'id' | 'createdDate'>, user: UserProfile): Promise<TaskItem>;

  // Audit Logs & Notifications
  getAuditLogs(documentFilter?: string): Promise<AuditLogEntry[]>;
  createAuditEntry(entry: Omit<AuditLogEntry, 'id' | 'timestamp'>): Promise<AuditLogEntry>;
  getNotifications(): Promise<NotificationItem[]>;
  markNotificationRead(notificationId: string): Promise<void>;
  markAllNotificationsRead(): Promise<void>;

  // Settings & KPIs
  getSettings(): Promise<SystemSettings>;
  saveSettings(settings: SystemSettings, user: UserProfile): Promise<SystemSettings>;
  getDashboardKPIs(): Promise<DashboardKPISummary>;
  resetToDefaultData(): Promise<void>;
}
