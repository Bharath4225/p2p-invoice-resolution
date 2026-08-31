// Client-side Mock SAP S/4HANA OData V4 Service with LocalStorage persistence
import { ISapService } from './sapService';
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
  UserProfile,
  RiskLevel,
  RiskScoreBreakdown
} from '../types/sap';
import {
  initialExceptions,
  initialAuditLogs,
  initialTasks,
  initialNotifications,
  defaultSettings
} from '../data/mockData';

const STORAGE_KEYS = {
  EXCEPTIONS: 'sap_p2p_exceptions_v1',
  AUDIT_LOGS: 'sap_p2p_audit_logs_v1',
  TASKS: 'sap_p2p_tasks_v1',
  NOTIFICATIONS: 'sap_p2p_notifications_v1',
  SETTINGS: 'sap_p2p_settings_v1'
};

export class MockSapService implements ISapService {
  private exceptions: InvoiceException[] = [];
  private auditLogs: AuditLogEntry[] = [];
  private tasks: TaskItem[] = [];
  private notifications: NotificationItem[] = [];
  private settings: SystemSettings = { ...defaultSettings };
  private listeners: (() => void)[] = [];

  constructor() {
    this.loadFromStorage();
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  private notify() {
    this.saveToStorage();
    this.listeners.forEach(l => l());
  }

  private loadFromStorage() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const storedExc = localStorage.getItem(STORAGE_KEYS.EXCEPTIONS);
        const storedLogs = localStorage.getItem(STORAGE_KEYS.AUDIT_LOGS);
        const storedTasks = localStorage.getItem(STORAGE_KEYS.TASKS);
        const storedNotifs = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
        const storedSet = localStorage.getItem(STORAGE_KEYS.SETTINGS);

        this.exceptions = storedExc ? JSON.parse(storedExc) : [...initialExceptions];
        this.auditLogs = storedLogs ? JSON.parse(storedLogs) : [...initialAuditLogs];
        this.tasks = storedTasks ? JSON.parse(storedTasks) : [...initialTasks];
        this.notifications = storedNotifs ? JSON.parse(storedNotifs) : [...initialNotifications];
        this.settings = storedSet ? JSON.parse(storedSet) : { ...defaultSettings };
        return;
      }
    } catch (e) {
      console.warn('LocalStorage not accessible, using memory state:', e);
    }
    this.exceptions = [...initialExceptions];
    this.auditLogs = [...initialAuditLogs];
    this.tasks = [...initialTasks];
    this.notifications = [...initialNotifications];
    this.settings = { ...defaultSettings };
  }

  private saveToStorage() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem(STORAGE_KEYS.EXCEPTIONS, JSON.stringify(this.exceptions));
        localStorage.setItem(STORAGE_KEYS.AUDIT_LOGS, JSON.stringify(this.auditLogs));
        localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(this.tasks));
        localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(this.notifications));
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(this.settings));
      }
    } catch (e) {
      console.warn('LocalStorage save failed:', e);
    }
  }

  private calculateRiskScore(exc: InvoiceException): { score: number; breakdown: RiskScoreBreakdown; level: RiskLevel } {
    let financialScore = 0;
    if (exc.amount >= 50000) financialScore = 32;
    else if (exc.amount >= 25000) financialScore = 26;
    else if (exc.amount >= 10000) financialScore = 18;
    else financialScore = 8;

    let varianceScore = 0;
    if (exc.exceptionType === 'Price Variance' || exc.exceptionType === 'Quantity Variance') {
      const variancePct = exc.invoiceLineItems[0]?.variancePercentage || 0;
      if (variancePct >= 30) varianceScore = 28;
      else if (variancePct >= 15) varianceScore = 20;
      else if (variancePct >= 5) varianceScore = 12;
      else varianceScore = 6;
    }

    let duplicateScore = exc.exceptionType === 'Duplicate Invoice' ? 35 : 0;
    let missingPoScore = exc.exceptionType === 'Missing PO' ? 25 : 0;

    let slaScore = 0;
    if (exc.slaStatus === 'Breached') slaScore = 20;
    else if (exc.slaStatus === 'At Risk') slaScore = 12;
    else slaScore = 4;

    let ageScore = 0;
    if (exc.ageingDays >= 14) ageScore = 18;
    else if (exc.ageingDays >= 7) ageScore = 12;
    else ageScore = 6;

    const totalScore = Math.min(100, financialScore + varianceScore + duplicateScore + slaScore + missingPoScore + ageScore);
    let level: RiskLevel = 'Low';
    if (totalScore >= this.settings.riskThresholdCritical) level = 'Critical';
    else if (totalScore >= this.settings.riskThresholdHigh) level = 'High';
    else if (totalScore >= 45) level = 'Medium';
    else level = 'Low';

    return {
      score: totalScore,
      breakdown: {
        financialScore,
        varianceScore,
        duplicateScore,
        slaScore,
        missingPoScore,
        ageScore,
        totalScore,
        level
      },
      level
    };
  }

  private createTimestamp(): string {
    const now = new Date();
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  }

  // --- Master & Transactional Data API ---
  async getPurchaseOrders(): Promise<PurchaseOrder[]> {
    return this.exceptions
      .filter(e => e.poNumber && e.poNumber !== 'NON-PO')
      .map(e => ({
        poNumber: e.poNumber,
        vendorId: e.supplierId,
        vendorName: e.supplierName,
        companyCode: e.companyCode,
        plant: e.plant,
        purchasingGroup: 'P01',
        createdDate: '2026-08-12',
        totalAmount: e.poAmount,
        currency: e.currency,
        status: 'Open',
        lineItems: e.poLineItems
      }));
  }

  async getPurchaseOrderByNumber(poNumber: string): Promise<PurchaseOrder | null> {
    const exc = this.exceptions.find(e => e.poNumber === poNumber);
    if (!exc) return null;
    return {
      poNumber: exc.poNumber,
      vendorId: exc.supplierId,
      vendorName: exc.supplierName,
      companyCode: exc.companyCode,
      plant: exc.plant,
      purchasingGroup: 'P01',
      createdDate: '2026-08-12',
      totalAmount: exc.poAmount,
      currency: exc.currency,
      status: 'Open',
      lineItems: exc.poLineItems
    };
  }

  async getGoodsReceipts(): Promise<GoodsReceipt[]> {
    return [
      {
        grNumber: 'GR-500291',
        poNumber: 'PO-460025',
        postingDate: '2026-08-20',
        receivedBy: 'Warehouse Manchester 1107',
        items: [{ itemNo: '00010', material: 'MAT-99201', qtyReceived: 10, unit: 'EA', storageLocation: 'SL14' }]
      }
    ];
  }

  async getGoodsReceiptsByPO(poNumber: string): Promise<GoodsReceipt[]> {
    const all = await this.getGoodsReceipts();
    return all.filter(g => g.poNumber === poNumber);
  }

  async getSupplierInvoices(): Promise<InvoiceException[]> {
    return [...this.exceptions];
  }

  async getInvoiceById(id: string): Promise<InvoiceException | null> {
    const found = this.exceptions.find(e => e.id === id || e.invoiceNumber === id);
    return found ? { ...found } : null;
  }

  async getInvoiceByNumber(invoiceNumber: string): Promise<InvoiceException | null> {
    const found = this.exceptions.find(e => e.invoiceNumber === invoiceNumber);
    return found ? { ...found } : null;
  }

  async getSuppliers() {
    const set = new Map<string, { id: string; name: string; country: string; rating: string; spendYTD: number }>();
    this.exceptions.forEach(e => {
      if (!set.has(e.supplierId)) {
        set.set(e.supplierId, {
          id: e.supplierId,
          name: e.supplierName,
          country: 'UK',
          rating: 'Tier 1 Preferred',
          spendYTD: Math.round(e.amount * 4.2)
        });
      }
    });
    return Array.from(set.values());
  }

  async getAccountingDocuments(invoiceNumber: string) {
    return [
      {
        docNumber: 'FI-1900041209',
        docType: 'RE (Supplier Invoice)',
        fiscalYear: '2026',
        companyCode: '1000',
        postingDate: '2026-08-25',
        status: 'Blocked for Payment',
        amount: 46875.00,
        currency: 'GBP'
      }
    ];
  }

  // --- Exception Management Operations ---
  async getInvoiceExceptions(filters?: any): Promise<InvoiceException[]> {
    let result = [...this.exceptions];
    if (filters) {
      if (filters.supplier) {
        result = result.filter(e => e.supplierName.toLowerCase().includes(filters.supplier.toLowerCase()));
      }
      if (filters.companyCode) {
        result = result.filter(e => e.companyCode === filters.companyCode);
      }
      if (filters.plant) {
        result = result.filter(e => e.plant === filters.plant);
      }
      if (filters.exceptionType) {
        result = result.filter(e => e.exceptionType === filters.exceptionType);
      }
      if (filters.risk) {
        result = result.filter(e => e.risk === filters.risk);
      }
      if (filters.status) {
        result = result.filter(e => e.status === filters.status);
      }
      if (filters.owner) {
        result = result.filter(e => e.owner.toLowerCase().includes(filters.owner.toLowerCase()));
      }
      if (filters.search) {
        const q = filters.search.toLowerCase();
        result = result.filter(e =>
          e.invoiceNumber.toLowerCase().includes(q) ||
          e.supplierName.toLowerCase().includes(q) ||
          e.poNumber.toLowerCase().includes(q) ||
          e.material.toLowerCase().includes(q) ||
          e.exceptionReason.toLowerCase().includes(q)
        );
      }
    }
    return result;
  }

  async assignException(id: string, newOwner: string, assignedRole: string, user: UserProfile): Promise<InvoiceException> {
    const idx = this.exceptions.findIndex(e => e.id === id || e.invoiceNumber === id);
    if (idx === -1) throw new Error(`Exception ${id} not found.`);
    
    const exc = this.exceptions[idx];
    const oldOwner = exc.owner;
    exc.owner = newOwner;
    exc.assignedRole = assignedRole;
    if (exc.status === 'New' || exc.status === 'Open') {
      exc.status = 'In Review';
    }

    // Add Timeline step
    exc.timeline.push({
      id: `TL-ASN-${Date.now()}`,
      title: `Assigned to ${newOwner}`,
      stage: 'Review',
      status: 'completed',
      timestamp: this.createTimestamp().substring(0, 16),
      documentRef: exc.invoiceNumber,
      description: `Ownership transferred from ${oldOwner} to ${newOwner} (${assignedRole}).`,
      performedBy: user.name
    });

    // Create Audit Log
    await this.createAuditEntry({
      user: user.name,
      role: user.role,
      action: 'ASSIGN_OWNER',
      document: exc.invoiceNumber,
      oldValue: `Owner: ${oldOwner}`,
      newValue: `Owner: ${newOwner} (${assignedRole})`,
      details: `Exception ownership reassigned by ${user.name}.`
    });

    // Add notification
    this.notifications.unshift({
      id: `NOTIF-${Date.now()}`,
      type: 'ASSIGNMENT',
      title: `Exception Assigned: ${exc.invoiceNumber}`,
      message: `${user.name} assigned ${exc.invoiceNumber} (${exc.supplierName}) to ${newOwner}.`,
      timestamp: this.createTimestamp().substring(0, 16),
      documentRef: exc.invoiceNumber,
      read: false,
      severity: 'info'
    });

    this.notify();
    return { ...exc };
  }

  async changePriority(id: string, priority: PriorityLevel, user: UserProfile, reason?: string): Promise<InvoiceException> {
    const idx = this.exceptions.findIndex(e => e.id === id || e.invoiceNumber === id);
    if (idx === -1) throw new Error(`Exception ${id} not found.`);
    
    const exc = this.exceptions[idx];
    const oldPriority = exc.priority;
    exc.priority = priority;

    await this.createAuditEntry({
      user: user.name,
      role: user.role,
      action: 'CHANGE_PRIORITY',
      document: exc.invoiceNumber,
      oldValue: `Priority: ${oldPriority}`,
      newValue: `Priority: ${priority}`,
      details: reason || `Priority adjusted to ${priority} by ${user.name}.`
    });

    this.notify();
    return { ...exc };
  }

  async changeStatus(id: string, status: ExceptionStatus, user: UserProfile, note?: string): Promise<InvoiceException> {
    const idx = this.exceptions.findIndex(e => e.id === id || e.invoiceNumber === id);
    if (idx === -1) throw new Error(`Exception ${id} not found.`);
    
    const exc = this.exceptions[idx];
    const oldStatus = exc.status;
    exc.status = status;

    await this.createAuditEntry({
      user: user.name,
      role: user.role,
      action: 'CHANGE_STATUS',
      document: exc.invoiceNumber,
      oldValue: `Status: ${oldStatus}`,
      newValue: `Status: ${status}`,
      details: note || `Status updated to ${status} by ${user.name}.`
    });

    this.notify();
    return { ...exc };
  }

  async addComment(id: string, text: string, isInternal: boolean, user: UserProfile): Promise<InvoiceException> {
    const idx = this.exceptions.findIndex(e => e.id === id || e.invoiceNumber === id);
    if (idx === -1) throw new Error(`Exception ${id} not found.`);
    
    const exc = this.exceptions[idx];
    const comment = {
      id: `CMT-${Date.now()}`,
      author: user.name,
      role: user.role,
      timestamp: this.createTimestamp().substring(0, 16),
      text,
      isInternal
    };
    exc.comments.push(comment);

    await this.createAuditEntry({
      user: user.name,
      role: user.role,
      action: 'ADD_COMMENT',
      document: exc.invoiceNumber,
      oldValue: `${exc.comments.length - 1} comments`,
      newValue: `${exc.comments.length} comments`,
      details: text.length > 50 ? `${text.substring(0, 50)}...` : text
    });

    this.notify();
    return { ...exc };
  }

  async requestApproval(id: string, approverName: string, justification: string, user: UserProfile): Promise<InvoiceException> {
    const idx = this.exceptions.findIndex(e => e.id === id || e.invoiceNumber === id);
    if (idx === -1) throw new Error(`Exception ${id} not found.`);
    
    const exc = this.exceptions[idx];
    exc.status = 'Pending Approval';
    exc.pendingApprovalWith = approverName;
    exc.approvalJustification = justification;

    // Timeline step
    exc.timeline.push({
      id: `TL-APPR-REQ-${Date.now()}`,
      title: `Approval Requested from ${approverName}`,
      stage: 'Approval',
      status: 'warning',
      timestamp: this.createTimestamp().substring(0, 16),
      documentRef: exc.invoiceNumber,
      description: `Tolerance override justification submitted: "${justification}"`,
      performedBy: user.name
    });

    await this.createAuditEntry({
      user: user.name,
      role: user.role,
      action: 'REQUEST_APPROVAL',
      document: exc.invoiceNumber,
      oldValue: 'Status: In Review',
      newValue: `Status: Pending Approval (Approver: ${approverName})`,
      details: `Justification: ${justification}`
    });

    // Create task for approver
    this.tasks.unshift({
      id: `TSK-APPR-${Date.now()}`,
      taskTitle: `Approve Price/Tolerance Exception for ${exc.supplierName} (${exc.invoiceNumber})`,
      exceptionId: exc.id,
      invoiceNumber: exc.invoiceNumber,
      supplierName: exc.supplierName,
      priority: exc.priority,
      dueDate: exc.slaDueDate,
      assignedTo: approverName,
      status: 'Pending',
      createdDate: this.createTimestamp().substring(0, 10)
    });

    // Add notification
    this.notifications.unshift({
      id: `NOTIF-REQ-${Date.now()}`,
      type: 'APPROVAL_REQUEST',
      title: `Approval Request: ${exc.invoiceNumber}`,
      message: `${user.name} requested approval for ${exc.invoiceNumber} (£${exc.amount.toLocaleString()}). Justification: ${justification}`,
      timestamp: this.createTimestamp().substring(0, 16),
      documentRef: exc.invoiceNumber,
      read: false,
      severity: 'warning'
    });

    this.notify();
    return { ...exc };
  }

  async approveException(id: string, user: UserProfile, comments?: string): Promise<InvoiceException> {
    const idx = this.exceptions.findIndex(e => e.id === id || e.invoiceNumber === id);
    if (idx === -1) throw new Error(`Exception ${id} not found.`);
    
    const exc = this.exceptions[idx];
    exc.status = 'In Review';
    const approver = exc.pendingApprovalWith || user.name;
    exc.pendingApprovalWith = undefined;

    // Timeline
    exc.timeline.push({
      id: `TL-APPR-OK-${Date.now()}`,
      title: `Approved by ${user.name}`,
      stage: 'Approval',
      status: 'completed',
      timestamp: this.createTimestamp().substring(0, 16),
      documentRef: exc.invoiceNumber,
      description: `Variance accepted and signed off. ${comments ? `Note: "${comments}"` : ''}`,
      performedBy: user.name
    });

    await this.createAuditEntry({
      user: user.name,
      role: user.role,
      action: 'APPROVE_VARIANCE',
      document: exc.invoiceNumber,
      oldValue: 'Status: Pending Approval',
      newValue: 'Status: Approved (Ready for Resolution)',
      details: comments || `Variance approved by ${user.name} (${user.role}).`
    });

    this.notifications.unshift({
      id: `NOTIF-APPR-${Date.now()}`,
      type: 'RESOLUTION',
      title: `Exception Approved: ${exc.invoiceNumber}`,
      message: `${user.name} approved the variance for ${exc.invoiceNumber} (${exc.supplierName}). Ready for payment clearance.`,
      timestamp: this.createTimestamp().substring(0, 16),
      documentRef: exc.invoiceNumber,
      read: false,
      severity: 'success'
    });

    this.notify();
    return { ...exc };
  }

  async rejectException(id: string, reason: string, user: UserProfile): Promise<InvoiceException> {
    const idx = this.exceptions.findIndex(e => e.id === id || e.invoiceNumber === id);
    if (idx === -1) throw new Error(`Exception ${id} not found.`);
    
    const exc = this.exceptions[idx];
    exc.status = 'Escalated';
    exc.pendingApprovalWith = undefined;

    exc.timeline.push({
      id: `TL-REJ-${Date.now()}`,
      title: `Rejected by ${user.name}`,
      stage: 'Approval',
      status: 'error',
      timestamp: this.createTimestamp().substring(0, 16),
      documentRef: exc.invoiceNumber,
      description: `Approval rejected: "${reason}". Sent back for dispute / credit note request.`,
      performedBy: user.name
    });

    await this.createAuditEntry({
      user: user.name,
      role: user.role,
      action: 'REJECT_VARIANCE',
      document: exc.invoiceNumber,
      oldValue: 'Status: Pending Approval',
      newValue: 'Status: Escalated / Rejected',
      details: `Rejection reason: ${reason}`
    });

    this.notify();
    return { ...exc };
  }

  async escalateException(id: string, escalationTarget: string, reason: string, user: UserProfile): Promise<InvoiceException> {
    const idx = this.exceptions.findIndex(e => e.id === id || e.invoiceNumber === id);
    if (idx === -1) throw new Error(`Exception ${id} not found.`);
    
    const exc = this.exceptions[idx];
    exc.status = 'Escalated';
    exc.priority = 'P1';

    exc.timeline.push({
      id: `TL-ESC-${Date.now()}`,
      title: `Escalated to ${escalationTarget}`,
      stage: 'Review',
      status: 'warning',
      timestamp: this.createTimestamp().substring(0, 16),
      documentRef: exc.invoiceNumber,
      description: `Escalation raised: "${reason}"`,
      performedBy: user.name
    });

    await this.createAuditEntry({
      user: user.name,
      role: user.role,
      action: 'ESCALATE_EXCEPTION',
      document: exc.invoiceNumber,
      oldValue: `Status: ${exc.status}`,
      newValue: `Status: Escalated (To: ${escalationTarget})`,
      details: `Escalation note: ${reason}`
    });

    this.notifications.unshift({
      id: `NOTIF-ESC-${Date.now()}`,
      type: 'HIGH_RISK',
      title: `Exception Escalated: ${exc.invoiceNumber}`,
      message: `${user.name} escalated ${exc.invoiceNumber} to ${escalationTarget}. Reason: ${reason}`,
      timestamp: this.createTimestamp().substring(0, 16),
      documentRef: exc.invoiceNumber,
      read: false,
      severity: 'error'
    });

    this.notify();
    return { ...exc };
  }

  async markResolved(id: string, reasonCode: string, note: string, user: UserProfile): Promise<InvoiceException> {
    const idx = this.exceptions.findIndex(e => e.id === id || e.invoiceNumber === id);
    if (idx === -1) throw new Error(`Exception ${id} not found.`);
    
    const exc = this.exceptions[idx];
    const oldStatus = exc.status;
    exc.status = 'Resolved';
    exc.resolutionDetails = {
      resolvedAt: this.createTimestamp(),
      resolvedBy: user.name,
      reasonCode,
      note
    };

    // Timeline resolution
    exc.timeline.push({
      id: `TL-RES-${Date.now()}`,
      title: `Resolved & Cleared for Payment`,
      stage: 'Resolution',
      status: 'completed',
      timestamp: this.createTimestamp().substring(0, 16),
      documentRef: `FI-CLR-${Date.now().toString().substring(7)}`,
      description: `Resolution code: ${reasonCode}. SAP Payment block removed. Note: "${note}"`,
      performedBy: user.name
    });

    await this.createAuditEntry({
      user: user.name,
      role: user.role,
      action: 'RESOLVE_EXCEPTION',
      document: exc.invoiceNumber,
      oldValue: `Status: ${oldStatus}`,
      newValue: 'Status: Resolved (Block Released)',
      details: `Code: ${reasonCode} | Note: ${note}`
    });

    // Complete any pending tasks for this exception
    this.tasks.forEach(t => {
      if (t.exceptionId === exc.id || t.invoiceNumber === exc.invoiceNumber) {
        t.status = 'Completed';
      }
    });

    this.notifications.unshift({
      id: `NOTIF-RES-${Date.now()}`,
      type: 'RESOLUTION',
      title: `Exception Resolved: ${exc.invoiceNumber}`,
      message: `Invoice ${exc.invoiceNumber} (${exc.supplierName}) resolved by ${user.name}. SAP clearing doc generated.`,
      timestamp: this.createTimestamp().substring(0, 16),
      documentRef: exc.invoiceNumber,
      read: false,
      severity: 'success'
    });

    this.notify();
    return { ...exc };
  }

  async reopenException(id: string, reason: string, user: UserProfile): Promise<InvoiceException> {
    const idx = this.exceptions.findIndex(e => e.id === id || e.invoiceNumber === id);
    if (idx === -1) throw new Error(`Exception ${id} not found.`);
    
    const exc = this.exceptions[idx];
    exc.status = 'Open';
    exc.resolutionDetails = undefined;

    exc.timeline.push({
      id: `TL-REOP-${Date.now()}`,
      title: `Exception Reopened by ${user.name}`,
      stage: 'Review',
      status: 'warning',
      timestamp: this.createTimestamp().substring(0, 16),
      documentRef: exc.invoiceNumber,
      description: `Reopened reason: "${reason}". Payment block re-applied.`,
      performedBy: user.name
    });

    await this.createAuditEntry({
      user: user.name,
      role: user.role,
      action: 'REOPEN_EXCEPTION',
      document: exc.invoiceNumber,
      oldValue: 'Status: Resolved',
      newValue: 'Status: Open',
      details: `Reopen reason: ${reason}`
    });

    this.notify();
    return { ...exc };
  }

  // --- Approvals & Tasks ---
  async getPendingApprovals(userRole?: string): Promise<InvoiceException[]> {
    return this.exceptions.filter(e => e.status === 'Pending Approval');
  }

  async getTasks(assignedTo?: string): Promise<TaskItem[]> {
    if (assignedTo) {
      return this.tasks.filter(t => t.assignedTo.toLowerCase().includes(assignedTo.toLowerCase()));
    }
    return [...this.tasks];
  }

  async toggleTaskStatus(taskId: string, completed: boolean, user: UserProfile): Promise<TaskItem> {
    const task = this.tasks.find(t => t.id === taskId);
    if (!task) throw new Error(`Task ${taskId} not found.`);
    const oldStatus = task.status;
    task.status = completed ? 'Completed' : 'In Progress';

    await this.createAuditEntry({
      user: user.name,
      role: user.role,
      action: 'TASK_STATUS_CHANGE',
      document: task.invoiceNumber,
      oldValue: `Task Status: ${oldStatus}`,
      newValue: `Task Status: ${task.status}`,
      details: `Task "${task.taskTitle}" updated by ${user.name}.`
    });

    this.notify();
    return { ...task };
  }

  async createTask(taskData: Omit<TaskItem, 'id' | 'createdDate'>, user: UserProfile): Promise<TaskItem> {
    const newTask: TaskItem = {
      ...taskData,
      id: `TSK-${Date.now()}`,
      createdDate: this.createTimestamp().substring(0, 10)
    };
    this.tasks.unshift(newTask);

    await this.createAuditEntry({
      user: user.name,
      role: user.role,
      action: 'CREATE_TASK',
      document: newTask.invoiceNumber,
      oldValue: '-',
      newValue: `Task Created for ${newTask.assignedTo}`,
      details: newTask.taskTitle
    });

    this.notify();
    return newTask;
  }

  // --- Audit Logs & Notifications ---
  async getAuditLogs(documentFilter?: string): Promise<AuditLogEntry[]> {
    if (documentFilter) {
      return this.auditLogs.filter(a => a.document.toLowerCase().includes(documentFilter.toLowerCase()));
    }
    return [...this.auditLogs];
  }

  async createAuditEntry(entryData: Omit<AuditLogEntry, 'id' | 'timestamp'>): Promise<AuditLogEntry> {
    const entry: AuditLogEntry = {
      ...entryData,
      id: `AUD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: this.createTimestamp()
    };
    this.auditLogs.unshift(entry);
    this.notify();
    return entry;
  }

  async getNotifications(): Promise<NotificationItem[]> {
    return [...this.notifications];
  }

  async markNotificationRead(notificationId: string): Promise<void> {
    const notif = this.notifications.find(n => n.id === notificationId);
    if (notif) {
      notif.read = true;
      this.notify();
    }
  }

  async markAllNotificationsRead(): Promise<void> {
    this.notifications.forEach(n => n.read = true);
    this.notify();
  }

  // --- Settings & KPIs ---
  async getSettings(): Promise<SystemSettings> {
    return { ...this.settings };
  }

  async saveSettings(settings: SystemSettings, user: UserProfile): Promise<SystemSettings> {
    this.settings = { ...settings };
    // Recalculate risk scores for all open exceptions based on new settings
    this.exceptions.forEach(exc => {
      const { score, breakdown, level } = this.calculateRiskScore(exc);
      exc.riskScore = score;
      exc.riskBreakdown = breakdown;
      exc.risk = level;
    });

    await this.createAuditEntry({
      user: user.name,
      role: user.role,
      action: 'UPDATE_SETTINGS',
      document: 'GLOBAL_CONFIG',
      oldValue: 'Prior Thresholds',
      newValue: `Price Tol: ${settings.priceVarianceTolerancePercent}%, Qty Tol: ${settings.quantityVarianceTolerancePercent}%`,
      details: `Tolerance and Risk calculation settings modified by ${user.name}.`
    });

    this.notify();
    return { ...this.settings };
  }

  async getDashboardKPIs(): Promise<DashboardKPISummary> {
    const openExceptions = this.exceptions.filter(e => e.status !== 'Resolved' && e.status !== 'Closed');
    const highRisk = openExceptions.filter(e => e.risk === 'High' || e.risk === 'Critical');
    const totalExposure = openExceptions.reduce((sum, e) => sum + e.amount, 0);
    const slaBreaches = openExceptions.filter(e => e.slaStatus === 'Breached').length;
    const resolvedThisMonth = this.exceptions.filter(e => e.status === 'Resolved').length + 39; // 2 in mock + 39 baseline

    return {
      openExceptions: openExceptions.length,
      highRiskCount: highRisk.length,
      financialExposure: totalExposure,
      slaBreaches,
      avgResolutionDays: 3.2,
      resolvedThisMonth,
      currency: 'GBP'
    };
  }

  async resetToDefaultData(): Promise<void> {
    this.exceptions = [...initialExceptions];
    this.auditLogs = [...initialAuditLogs];
    this.tasks = [...initialTasks];
    this.notifications = [...initialNotifications];
    this.settings = { ...defaultSettings };
    this.saveToStorage();
    this.notify();
  }
}

export const sapService = new MockSapService();
