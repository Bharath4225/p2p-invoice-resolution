// SAP S/4HANA OData V4 Compatible Data Models & Types

export type ExceptionType = 
  | 'Price Variance'
  | 'Quantity Variance'
  | 'Missing Goods Receipt'
  | 'Missing PO'
  | 'Duplicate Invoice'
  | 'Master Data'
  | 'Approval Pending';

export type RiskLevel = 'Low' | 'Medium' | 'High' | 'Critical';
export type PriorityLevel = 'P1' | 'P2' | 'P3' | 'P4';
export type ExceptionStatus = 'New' | 'Open' | 'In Review' | 'Pending Approval' | 'Escalated' | 'Resolved' | 'Closed';
export type SLAStatus = 'On Track' | 'At Risk' | 'Breached';
export type UserRole = 'AP Manager' | 'AP Analyst' | 'Procurement Manager' | 'Approver';

export interface UserProfile {
  id: string;
  name: string;
  role: UserRole;
  email: string;
  department: string;
  avatar: string;
}

export interface POLineItem {
  itemNo: string;
  material: string;
  description: string;
  poQty: number;
  unit: string;
  poUnitPrice: number;
  poNetTotal: number;
  grQty: number;
  grTotal: number;
  costCentre: string;
  plant: string;
  storageLocation: string;
}

export interface InvoiceLineItem {
  itemNo: string;
  material: string;
  description: string;
  invQty: number;
  unit: string;
  invUnitPrice: number;
  invNetTotal: number;
  taxAmount: number;
  poReferenceItem?: string;
  varianceQty?: number;
  variancePrice?: number;
  variancePercentage?: number;
}

export interface PurchaseOrder {
  poNumber: string;
  vendorId: string;
  vendorName: string;
  companyCode: string;
  plant: string;
  purchasingGroup: string;
  createdDate: string;
  totalAmount: number;
  currency: string;
  status: 'Open' | 'Partially Received' | 'Complete';
  lineItems: POLineItem[];
}

export interface GoodsReceipt {
  grNumber: string;
  poNumber: string;
  postingDate: string;
  receivedBy: string;
  items: {
    itemNo: string;
    material: string;
    qtyReceived: number;
    unit: string;
    storageLocation: string;
  }[];
}

export interface TimelineEvent {
  id: string;
  title: string;
  stage: string;
  status: 'completed' | 'current' | 'pending' | 'warning' | 'error';
  timestamp: string;
  documentRef: string;
  description: string;
  performedBy?: string;
}

export interface RiskScoreBreakdown {
  financialScore: number;
  varianceScore: number;
  duplicateScore: number;
  slaScore: number;
  missingPoScore: number;
  ageScore: number;
  totalScore: number;
  level: RiskLevel;
}

export interface InvoiceException {
  id: string;
  invoiceNumber: string;
  invoiceDate: string;
  supplierId: string;
  supplierName: string;
  supplierTaxId: string;
  poNumber: string;
  companyCode: string;
  plant: string;
  storageLocation: string;
  costCentre: string;
  material: string;
  materialDescription: string;
  amount: number;
  poAmount: number;
  currency: string;
  exceptionType: ExceptionType;
  exceptionReason: string;
  risk: RiskLevel;
  riskScore: number;
  riskBreakdown: RiskScoreBreakdown;
  priority: PriorityLevel;
  status: ExceptionStatus;
  owner: string;
  assignedRole: string;
  ageingDays: number;
  slaStatus: SLAStatus;
  slaDueDate: string;
  recommendedAction: string;
  
  // Detailed Line Items
  poLineItems: POLineItem[];
  invoiceLineItems: InvoiceLineItem[];
  
  // SAP Timeline
  timeline: TimelineEvent[];
  
  // Approval state
  pendingApprovalWith?: string;
  approvalJustification?: string;
  
  comments: CommentEntry[];
  resolutionDetails?: {
    resolvedAt: string;
    resolvedBy: string;
    reasonCode: string;
    note: string;
  };
}

export interface CommentEntry {
  id: string;
  author: string;
  role: string;
  timestamp: string;
  text: string;
  isInternal: boolean;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  user: string;
  role: string;
  action: string;
  document: string;
  oldValue: string;
  newValue: string;
  details: string;
}

export interface TaskItem {
  id: string;
  taskTitle: string;
  exceptionId: string;
  invoiceNumber: string;
  supplierName: string;
  priority: PriorityLevel;
  dueDate: string;
  assignedTo: string;
  status: 'Pending' | 'In Progress' | 'Completed';
  createdDate: string;
}

export interface NotificationItem {
  id: string;
  type: 'HIGH_RISK' | 'ASSIGNMENT' | 'SLA_BREACH' | 'APPROVAL_REQUEST' | 'RESOLUTION';
  title: string;
  message: string;
  timestamp: string;
  documentRef: string;
  read: boolean;
  severity: 'info' | 'warning' | 'error' | 'success';
}

export interface SystemSettings {
  priceVarianceTolerancePercent: number;
  priceVarianceToleranceAmount: number;
  quantityVarianceTolerancePercent: number;
  quantityVarianceToleranceUnits: number;
  slaWarningThresholdHours: number;
  slaBreachThresholdHours: number;
  riskThresholdHigh: number;
  riskThresholdCritical: number;
  autoEscalateDays: number;
  emailNotifications: boolean;
  sapODataEndpoint: string;
  enableSimulationMode: boolean;
}

export interface DashboardKPISummary {
  openExceptions: number;
  highRiskCount: number;
  financialExposure: number;
  slaBreaches: number;
  avgResolutionDays: number;
  resolvedThisMonth: number;
  currency: string;
}
