export type Role = 'ADMIN' | 'RETAILER' | 'CUSTOMER';
export type AccountStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'DEACTIVATED';
export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';
export type WarrantyUnit = 'DAYS' | 'MONTHS' | 'YEARS';
export type LinkingStatus = 'UNCLAIMED' | 'PENDING_VERIFICATION' | 'LINKED';
export type WarrantyStatus = 'ACTIVE' | 'EXPIRED';
export type ClaimStatus =
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'ADDITIONAL_INFO_REQUIRED'
  | 'CANCELLED'
  | 'IN_PROGRESS'
  | 'COMPLETED';
export type ResolutionType = 'REPAIR' | 'REPLACEMENT';
export type NotificationType =
  | 'PURCHASE_LINKED'
  | 'CLAIM_SUBMITTED'
  | 'CLAIM_STATUS_CHANGED'
  | 'RETAILER_APPROVED'
  | 'RETAILER_SUSPENDED'
  | 'ADDITIONAL_INFO_REQUESTED'
  | 'ADDITIONAL_INFO_PROVIDED'
  | 'CUSTOMER_ACCOUNT_SUSPENDED'
  | 'CUSTOMER_ACCOUNT_DEACTIVATED'
  | 'CUSTOMER_ACCOUNT_ACTIVATED'
  | 'WARRANTY_EXPIRING_SOON'
  | 'WARRANTY_EXPIRED';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  profilePictureUrl?: string;
  role: Role;
  emailVerified: boolean;
  accountStatus: AccountStatus;
  statusReason?: string;
  statusChangedAt?: string;
  statusChangedBy?: string;
  warrantiesCount?: number;
  claimsCount?: number;
  retailerId?: string;
  retailerApprovalStatus?: ApprovalStatus;
  createdAt?: string;
}

export interface CustomerStatusUpdateRequest {
  status: AccountStatus;
  reason?: string;
}

export interface CustomerLookupResult {
  id?: string;
  name: string;
  email: string;
  phone?: string;
  isRegistered: boolean;
  isEmailVerified: boolean;
  accountStatus: string;
  totalWarranties: number;
  previousPurchasesWithRetailer: number;
  lastPurchaseDate?: string;
  matchType?: string;
}

export interface RetailerDocument {
  name: string;
  url: string;
  type?: string;
  uploadedAt?: string;
}

export interface Retailer {
  id: string;
  userId: string;
  businessName: string;
  registrationNumber: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  description?: string;
  profilePictureUrl?: string;
  ownerName?: string;
  ownerEmail?: string;
  ownerPhone?: string;
  documents?: RetailerDocument[];
  approvalStatus: ApprovalStatus;
  approvedBy?: string;
  approvedAt?: string;
  rejectionReason?: string;
  suspensionReason?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface Product {
  id: string;
  retailerId: string;
  name: string;
  brand: string;
  model: string;
  category: string;
  description?: string;
  warrantyDuration: number;
  warrantyUnit: WarrantyUnit;
  warrantyTerms: string;
  hasWarranty?: boolean;
  price?: number;
  stockQuantity?: number;
  active: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface Purchase {
  id: string;
  retailerId: string;
  productId: string;
  productName: string;
  productBrand?: string;
  productModel?: string;
  customerId?: string;
  customerEmail?: string;
  purchaseDate: string;
  serialNumber?: string;
  invoiceNumber: string;
  purchaseReference: string;
  linkingStatus: LinkingStatus;
  hasWarranty?: boolean;
  unitPrice?: number;
  quantity?: number;
  billId?: string;
  paymentMethod?: string;
  createdAt: string;
  warranty?: Warranty;
}

export interface Warranty {
  id: string;
  purchaseId: string;
  retailerId: string;
  retailerBusinessName?: string;
  customerId?: string;
  productId: string;
  productName: string;
  productBrand?: string;
  productModel?: string;
  serialNumber?: string;
  invoiceNumber?: string;
  startDate: string;
  expiryDate: string;
  status: WarrantyStatus;
  termsSnapshot: string;
  warrantyDurationSnapshot: number;
  warrantyUnitSnapshot: WarrantyUnit;
  qrToken: string;
  eligibleForClaim: boolean;
  createdAt: string;
}

export interface PublicWarranty {
  verificationStatus: string;
  productName: string;
  productBrand: string;
  productModel: string;
  serialNumber?: string;
  retailerBusinessName: string;
  startDate: string;
  expiryDate: string;
  status: WarrantyStatus;
  currentlyValid: boolean;
  termsSummary: string;
}

export interface ServiceNote {
  note: string;
  addedBy: string;
  addedAt: string;
}

export interface ClaimStatusHistory {
  id: string;
  claimId: string;
  previousStatus?: ClaimStatus;
  newStatus: ClaimStatus;
  changedBy: string;
  changedAt: string;
  note?: string;
}

export interface Claim {
  id: string;
  warrantyId: string;
  purchaseId: string;
  retailerId: string;
  retailerBusinessName?: string;
  customerId: string;
  customerName?: string;
  customerEmail?: string;
  productName: string;
  serialNumber?: string;
  issueDescription: string;
  evidenceReferences?: string[];
  currentStatus: ClaimStatus;
  decisionReason?: string;
  decisionBy?: string;
  decisionAt?: string;
  resolutionType?: ResolutionType;
  resolutionNotes?: string;
  cancellationReason?: string;
  customerRating?: number;
  customerFeedback?: string;
  feedbackSubmittedAt?: string;
  serviceNotes?: ServiceNote[];
  statusHistory?: ClaimStatusHistory[];
  createdAt: string;
  updatedAt?: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  type: NotificationType;
  message: string;
  relatedEntityId?: string;
  entityType?: string;
  isRead: boolean;
  read?: boolean;
  createdAt: string;
}

export interface PlatformAnalytics {
  totalRetailers: number;
  approvedRetailers: number;
  pendingRetailers: number;
  suspendedRetailers: number;
  totalCustomers: number;
  totalProducts: number;
  totalPurchases: number;
  totalWarranties: number;
  totalClaims: number;
  claimsByStatus: Record<string, number>;
  monthlyCustomerRegistrations?: Record<string, number>;
}

export interface RetailerAnalytics {
  totalProducts: number;
  activeProducts: number;
  totalPurchases: number;
  totalWarranties: number;
  totalClaims: number;
  pendingClaims: number;
  claimsByStatus: Record<string, number>;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

export interface PagedResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export type PaymentMethod = 'CASH' | 'CARD' | 'LANKA_QR' | 'BANK_TRANSFER' | 'ONLINE' | 'UPI' | 'OTHER';

export interface BillItem {
  productId?: string;
  productName: string;
  brand?: string;
  category?: string;
  serialNumber?: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  hasWarranty: boolean;
  warrantyDuration?: number;
  warrantyUnit?: WarrantyUnit;
  warrantyTerms?: string;
  purchaseId?: string;
  warrantyId?: string;
  qrToken?: string;
  warrantyExpiryDate?: string;
}

export interface Bill {
  id: string;
  invoiceNumber: string;
  retailerId: string;
  retailerBusinessName?: string;
  retailerContactEmail?: string;
  retailerContactPhone?: string;
  retailerAddress?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  items: BillItem[];
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  grandTotal: number;
  receivedAmount?: number;
  changeAmount?: number;
  paymentMethod: PaymentMethod;
  paymentNotes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface BillItemRequest {
  productId?: string;
  productName: string;
  brand?: string;
  category?: string;
  serialNumber?: string;
  serialNumbers?: string[];
  quantity: number;
  unitPrice: number;
  hasWarranty?: boolean;
  warrantyDuration?: number;
  warrantyUnit?: WarrantyUnit;
  warrantyTerms?: string;
}

export interface CreateBillRequest {
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  items: BillItemRequest[];
  discountAmount?: number;
  taxAmount?: number;
  receivedAmount?: number;
  changeAmount?: number;
  paymentMethod?: PaymentMethod;
  paymentNotes?: string;
}

// Find & Link Purchases via Alternative Email
export type AltPurchaseLinkingStatus = 'AVAILABLE_TO_LINK' | 'ALREADY_LINKED' | 'LINKED_TO_OTHER';

export interface AltPurchaseWarrantySummary {
  id: string;
  status: string;
  startDate: string;
  expiryDate: string;
  duration: number;
  unit?: string;
  qrToken?: string;
}

export interface AltPurchaseItem {
  id: string;
  retailerId?: string;
  retailerBusinessName?: string;
  productId?: string;
  productName: string;
  productBrand?: string;
  productModel?: string;
  unitPrice?: number;
  quantity?: number;
  purchaseDate: string;
  invoiceNumber?: string;
  purchaseReference: string;
  serialNumber?: string;
  hasWarranty: boolean;
  customerEmail: string;
  linkingStatus: AltPurchaseLinkingStatus;
  statusLabel: string;
  statusDescription: string;
  canLink: boolean;
  warranty?: AltPurchaseWarrantySummary;
}

export interface FindPurchasesResult {
  email: string;
  isSavedSecondary: boolean;
  totalCount: number;
  availableCount: number;
  alreadyLinkedCount: number;
  linkedToOtherCount: number;
  purchases: AltPurchaseItem[];
}

export interface AltEmailOtpResponse {
  email: string;
  message: string;
  cooldownSeconds: number;
  expiryMinutes: number;
}

export interface AltEmailVerificationResponse {
  email: string;
  verificationToken: string;
  savedAsSecondary: boolean;
  message: string;
}

export interface SecondaryEmailRecord {
  email: string;
  verifiedAt: string;
  linkedPurchasesCount: number;
  availablePurchasesCount: number;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  timestamp: string;
  details?: string;
}

export interface PlatformReview {
  id: string;
  userId: string;
  authorName: string;
  authorRole: Role;
  authorRoleLabel: string;
  authorProfilePictureUrl?: string;
  rating: number;
  comment: string;
  createdAt: string;
  updatedAt: string;
}

export interface PlatformReviewSummary {
  averageRating: number;
  totalReviews: number;
  ratingBreakdown: Record<string, number>;
  reviews: PlatformReview[];
}


