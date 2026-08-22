export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  start: number;
  end: number;
  etag?: string;
}

export interface ProblemDetail {
  type?: string;
  title: string;
  status?: number;
  detail?: string;
  instance?: string;
}

export interface Characteristic {
  name: string;
  value: string;
  '@type'?: string;
}

export interface Reference {
  id: string;
  href: string;
  name?: string;
  role?: string;
}

export interface Price {
  unit?: string;
  value?: number;
  taxIncludedAmount?: string | number;
  dutyFreeAmount?: string | number;
  currencyCode?: string;
  percentage?: number;
}

export interface TimePeriod {
  startDateTime?: string;
  endDateTime?: string;
}

export interface Quantity {
  amount?: string | number;
  units?: string;
  value?: string | number;
  unit?: string;
}

// ======= TMF 632 Party (Individual / Users) =======
export interface Individual {
  id: string;
  href?: string;
  name?: string;
  password?: string;
  locale?: string;
  rating?: boolean;
  characteristic?: Characteristic[];
}

// ======= TMF 620 Product Catalog =======
export interface ProductOffering {
  id: string;
  href?: string;
  name: string;
  description?: string;
  isBundle?: boolean;
  lastUpdate?: string;
  lifecycleStatus?: string;
  price?: string;
  startDate?: string;
  endDate?: string;
  validFor?: TimePeriod;
  productSpecification?: Reference;
  productOfferingPrice?: ProductOfferingPrice[];
  bundledProductOffering?: BundledProductOffering[];
  prodSpecCharValueUse?: ProdSpecCharValueUse[];
  characteristic?: Characteristic[];
}

export interface ProductOfferingPrice {
  id?: string;
  href?: string;
  name?: string;
  description?: string;
  price?: Price;
  validFor?: TimePeriod;
  priceType?: string;
  pricingLogicAlgorithm?: Reference[];
  unitOfMeasure?: string | number;
  recurringChargePeriod?: string;
  productOfferPriceAlteration?: ProductOfferingPrice;
  prodSpecCharValueUse?: ProdSpecCharValueUse[];
}

export interface BundledProductOffering {
  id?: string;
  href?: string;
  name?: string;
  validFor?: TimePeriod;
  lifecycleStatus?: string;
}

export interface ProdSpecCharValueUse {
  id?: string;
  name?: string;
  description?: string;
  valueType?: string;
  configurable?: boolean;
  minCardinality?: number;
  maxCardinality?: number;
  '@type'?: string;
  '@schemaLocation'?: string;
  characteristic?: {
    value?: any;
    unitOfMeasure?: string;
    '@type'?: string;
    lowerValue?: { amount?: string | number; units?: string };
    upperValue?: { amount?: string | number; units?: string };
  };
  productSpecification?: Reference;
}

export interface ProductSpecification {
  id: string;
  href?: string;
  name: string;
  description?: string;
  lifecycleStatus?: string;
  version?: string;
  productSpecCharacteristic?: ProductSpecCharacteristic[];
}

export interface ProductSpecCharacteristic {
  name?: string;
  description?: string;
  valueType?: string;
  configurable?: boolean;
  validFor?: TimePeriod;
  productSpecCharacteristicValue?: ProductSpecCharacteristicValue[];
}

export interface ProductSpecCharacteristicValue {
  value?: any;
  unitOfMeasure?: string;
  valueType?: string;
  isDefault?: boolean;
  validFor?: TimePeriod;
  rangeInterval?: {
    lowerBound?: string | number;
    upperBound?: string | number;
  };
}

export interface Catalog {
  id: string;
  href?: string;
  name: string;
  type?: string;
  version?: string;
  lastUpdate?: string;
}

export interface Category {
  id: string;
  href?: string;
  name: string;
  description?: string;
  version?: string;
  lifecycleStatus?: string;
  lastUpdate?: string;
  isRoot?: boolean;
}

// ======= TMF 637 Product Inventory (Subscriber products) =======
export interface Product {
  id: string;
  href?: string;
  name?: string;
  lastUpdate?: string;
  orderItem?: { id?: string };
  '@baseType'?: string;
  '@type'?: string;
  productOffering?: Reference;
  characteristic?: ProductCharacteristic[];
  realizingService?: Reference[];
  status?: string;
  startDate?: string;
  terminationDate?: string;
  relatedParty?: Reference[];
}

export interface ProductCharacteristic {
  name: string;
  value: string;
  valueType?: string;
  '@type'?: string;
}

// ======= TMF 654 Balance Management =======
export interface BucketBalance {
  id: string;
  href?: string;
  name?: string;
  amount?: Quantity;
  remainAmount?: Quantity;
  remainedAmount?: Quantity;
  logicalStatus?: string;
  balanceType?: string;
  validFor?: TimePeriod;
  product?: Reference[];
  price?: string;
}

export interface AccumulatedBalance {
  id: string;
  totalBalance?: Quantity;
  bucket?: Reference[];
  product?: Reference[];
}

export interface BalanceTopupRequest {
  remainedAmount: Quantity;
}

export interface BalanceAdjustmentRequest {
  type?: string;
  amount: Quantity;
  product?: Reference;
  service?: Reference;
}

// ======= TMF 635 Usage Management =======
export type UsageStatus =
  | 'Received'
  | 'Rejected'
  | 'Recycled'
  | 'Guided'
  | 'Rated'
  | 'Rerate'
  | 'Billed';

export interface Usage {
  id: number | string;
  href?: string;
  date?: string;
  type?: string;
  description?: string;
  status?: UsageStatus;
  usageSpecification?: Reference;
  usageCharacteristic?: Characteristic[];
  relatedParty?: Reference[];
  ratedProductUsage?: RatedProductUsage[];
  usageDate?: string;
  name?: string;
  usedAmount?: Quantity;
}

export interface RatedProductUsage {
  ratingDate?: string;
  usageRatingTag?: string;
  isBilled?: boolean;
  ratingAmountType?: string;
  taxIncludedRatingAmount?: Quantity;
  taxExcludedRatingAmount?: Quantity;
  taxRate?: number;
  isTaxExempt?: boolean;
  offerTariffType?: string;
  bucketValueConvertedInAmount?: Quantity;
  currencyCode?: string;
  productRef?: string;
  productName?: string;
  ratingResult?: string | number;
  ratedAmount?: Quantity;
}

// ======= OCS Custom: Clients =======
export type ClientProtocol = 'RADIUS' | 'DIAMETER';

export interface Client {
  id: string;
  href?: string;
  port?: number | null;
  protocol?: ClientProtocol | null;
  identifier?: string | null;
  secret?: string | null;
  passwordRequired?: boolean;
  trusted?: boolean;
}

// ======= Party Role Management (Roles) =======
export interface PartyRole {
  id: string;
  name: string;
  href?: string;
  '@type'?: string;
}

// ======= Health =======
export type HealthStatus = 'pass' | 'fail' | 'warn';

export interface HealthCheck {
  status: HealthStatus;
  serviceId?: string;
  description?: string;
  checks?: {
    application?: HealthComponent[];
    'table:size'?: HealthComponent[];
    uptime?: HealthComponent[];
    'scheduler:utilization'?: HealthComponent[];
    'diameter-base:counters'?: HealthComponent[];
    'diameter-ro:counters'?: HealthComponent[];
    'diameter-gx:counters'?: HealthComponent[];
    'diameter-s6a:counters'?: HealthComponent[];
    'diameter-s6b:counters'?: HealthComponent[];
    'diameter-sta:counters'?: HealthComponent[];
    'diameter-swm:counters'?: HealthComponent[];
    'diameter-swx:counters'?: HealthComponent[];
    'diameter-eap:counters'?: HealthComponent[];
    'diameter-nas:counters'?: HealthComponent[];
    'nrf:counters'?: HealthComponent[];
    [key: string]: HealthComponent[] | undefined;
  };
}

export interface HealthComponent {
  componentId?: string;
  componentType?: string;
  status?: HealthStatus;
  observedValue?: number | string;
  observedUnit?: string;
}

// ======= Log types =======
export interface LogEntry {
  id?: string | number;
  timestamp?: string;
  level?: string;
  source?: string;
  message?: string;
  [key: string]: unknown;
}

// ======= Subscriber aggregate =======
export interface SubscriberSummary {
  id: string;
  imsi?: string;
  msisdn?: string;
  name?: string;
  status?: 'Active' | 'Suspended' | 'Terminated';
  balanceTotal?: string;
  products?: Product[];
  buckets?: BucketBalance[];
  createdAt?: string;
}
