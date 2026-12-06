import type { CrudConfig, CrudField, MutationSpec } from './EntityCrudView'

export const milkTypeOptions = [
  { value: 'COW', label: 'Cow' },
  { value: 'BUFFALO', label: 'Buffalo' },
  { value: 'PANNER', label: 'Panner' },
  { value: 'COW_CURD', label: 'Cow curd' },
  { value: 'BUFFALO_CURD', label: 'Buffalo curd' },
  { value: 'GHEE', label: 'Ghee' }
]

const adminFields: CrudField[] = [
  { name: 'username', label: 'Full name', type: 'text', valuePath: 'username', maxLength: 50 },
  {
    name: 'contactNumber',
    label: 'Contact number',
    type: 'text',
    valuePath: 'contactNumber',
    maxLength: 10,
    placeholder: 'Up to 10 characters'
  },
  {
    name: 'password',
    label: 'Password (required for create and edit)',
    type: 'password',
    minLength: 6,
    maxLength: 100,
    placeholder: 'At least 6 characters'
  }
]

const adminInput = {
  kind: 'object' as const,
  fields: {
    username: { kind: 'field' as const, field: 'username' },
    contactNumber: { kind: 'field' as const, field: 'contactNumber' },
    password: { kind: 'field' as const, field: 'password' },
    userRole: { kind: 'literal' as const, value: 'ADMIN' }
  }
}

const adminSelection = 'id username contactNumber userRole accountStatus'

export const adminCrud: CrudConfig = {
  create: [
    {
      document: `mutation SaveAdmin($admin: AdminRequest!) { saveAdmin(admin: $admin) { ${adminSelection} } }`,
      resultKey: 'saveAdmin',
      variables: { admin: adminInput },
      fields: adminFields
    }
  ],
  update: {
    document: `mutation UpdateAdmin($id: ID!, $admin: AdminRequest!) { updateAdmin(id: $id, admin: $admin) { ${adminSelection} } }`,
    resultKey: 'updateAdmin',
    variables: { id: { kind: 'record', path: 'id' }, admin: adminInput },
    fields: adminFields
  },
  delete: {
    document: 'mutation DeleteAdmin($id: ID!) { deleteAdmin(id: $id) }',
    resultKey: 'deleteAdmin',
    variables: { id: { kind: 'record', path: 'id' } }
  },
  statusMutation: {
    document:
      'mutation SetAdminStatus($id: ID!, $status: AccountStatus!) { updateAdminAccountStatus(id: $id, status: $status) { id accountStatus } }',
    resultKey: 'updateAdminAccountStatus',
    variables: {
      id: { kind: 'record', path: 'id' },
      status: { kind: 'field', field: 'status' }
    },
    fieldPath: 'accountStatus',
    inputField: 'status',
    displayInColumn: true,
    options: [
      { value: 'ACTIVE', label: 'Active' },
      { value: 'INACTIVE', label: 'Inactive' },
      { value: 'SUSPEND', label: 'Suspended' }
    ]
  }
}

const milkFields: CrudField[] = [
  {
    name: 'milkType',
    label: 'Milk type',
    type: 'select',
    options: milkTypeOptions
  },
  { name: 'pricePerQuantity', label: 'Price per quantity', type: 'number', placeholder: '0.00' }
]

const milkInput = {
  kind: 'object' as const,
  fields: {
    milkType: { kind: 'field' as const, field: 'milkType' },
    pricePerQuantity: { kind: 'field' as const, field: 'pricePerQuantity', number: true }
  }
}

const milkSelection = 'id milkType pricePerQuantity'

export const milkCrud: CrudConfig = {
  create: [
    {
      document: `mutation SaveMilk($milk: AdminMilkRequest!) { saveAdminMilk(adminMilk: $milk) { ${milkSelection} } }`,
      resultKey: 'saveAdminMilk',
      variables: { milk: milkInput },
      fields: milkFields
    }
  ],
  update: {
    document: `mutation UpdateMilk($id: ID!, $milk: AdminMilkRequest!) { updateAdminMilk(id: $id, adminMilk: $milk) { ${milkSelection} } }`,
    resultKey: 'updateAdminMilk',
    variables: { id: { kind: 'record', path: 'id' }, milk: milkInput },
    fields: milkFields.map(field => ({ ...field, valuePath: field.name }))
  }
}

const customerLookup = {
  key: 'customers',
  query:
    'query CustomerOptions { customers(first: 100, filter: [{ key: "accountStatus", value: "ACTIVE" }]) { edges { node { id username accountStatus } } } }',
  field: 'customers',
  labelField: 'username'
}

const vendorLookup = {
  key: 'vendors',
  query:
    'query VendorOptions { vendors(first: 100, last: 100, filter: [{ key: "accountStatus", value: "ACTIVE" }]) { edges { node { id username } } } }',
  field: 'vendors',
  labelField: 'username'
}

const streetLookup = {
  key: 'streets',
  query:
    'query StreetOptions { streets(first: 100, last: 100) { edges { node { id streetName vendor { id username } } } } }',
  field: 'streets',
  labelField: 'streetName'
}

const orderSelection =
  'id orderStatus createdAt deliveredTo { id username contactNumber } deliveredBy { id username } street { id streetName } orderMilks { id milkType deliverySession orderQuantity pricePerQuantity }'

const createCustomOrder: MutationSpec = {
  label: 'Create custom order',
  document: `mutation CreateOrder($order: OrderCreationRequest!) { createOrder(order: $order) { ${orderSelection} } }`,
  resultKey: 'createOrder',
  variables: {
    order: {
      kind: 'object',
      fields: {
        deliveredTo: { kind: 'field', field: 'deliveredTo' },
        street: { kind: 'field', field: 'street', emptyIsNull: true },
        deliveredBy: { kind: 'field', field: 'deliveredBy', emptyIsNull: true },
        orderStatus: { kind: 'literal', value: 'PENDING' },
        orderMilks: { kind: 'field', field: 'orderMilks', json: true }
      }
    }
  },
  fields: [
    {
      name: 'deliveredTo',
      label: 'Customer',
      type: 'select',
      optionsKey: 'customers',
      attachRecordAs: 'deliveredTo'
    },
    {
      name: 'street',
      label: 'Street (leave blank to use the customer’s street)',
      type: 'select',
      required: false,
      emptyLabel: 'Use customer’s assigned street',
      optionsKey: 'streets',
      attachRecordAs: 'street'
    },
    {
      name: 'deliveredBy',
      label: 'Vendor (leave blank to use the street’s assigned vendor)',
      type: 'select',
      required: false,
      emptyLabel: 'Use street’s assigned vendor',
      optionsKey: 'vendors',
      attachRecordAs: 'deliveredBy'
    },
    { name: 'orderMilks', label: 'Order items', type: 'orderItems' }
  ]
}

const generateOrder: MutationSpec = {
  label: 'Generate from customer',
  document: `mutation GenerateOrder($customer: ID!) { generateOrder(customer: $customer) { ${orderSelection} } }`,
  resultKey: 'generateOrder',
  variables: { customer: { kind: 'field', field: 'customer' } },
  fields: [
    { name: 'customer', label: 'Customer', type: 'select', optionsKey: 'customers', attachRecordAs: 'deliveredTo' }
  ]
}

export const orderCrud: CrudConfig = {
  note: 'New orders start as pending. Marking an order delivered automatically changes it to invoiced. Custom orders can include any products and quantities; prices are taken from the current milk price list. Leave street or vendor blank to use the customer’s assigned delivery route.',
  create: [createCustomOrder, generateOrder]
}

export const shipmentCrud: CrudConfig = {
  note: 'Shipment status can be changed directly from each order row.',
  create: [generateOrder],
  statusMutation: {
    document:
      'mutation SetDeliveryStatus($id: ID!, $status: OrderStatus!) { updateOrderStatus(id: $id, status: $status) { id orderStatus createdAt } }',
    resultKey: 'updateOrderStatus',
    variables: {
      id: { kind: 'record', path: 'id' },
      status: { kind: 'field', field: 'status' }
    },
    fieldPath: 'orderStatus',
    inputField: 'status',
    displayValueMap: { INVOICED: 'DELIVERED' },
    options: [
      { value: 'PENDING', label: 'Pending' },
      { value: 'SHIPPED', label: 'Shipped' },
      { value: 'DELIVERED', label: 'Delivered' },
      { value: 'CANCELLED', label: 'Cancelled' }
    ]
  }
}

const subscriptionFields: CrudField[] = [
  {
    name: 'customer',
    label: 'Customer',
    type: 'select',
    optionsKey: 'customers',
    valuePath: 'customer.id',
    attachRecordAs: 'customer',
    emptyLabel: 'Select a customer'
  },
  {
    name: 'milkType',
    label: 'Milk type',
    type: 'select',
    valuePath: 'milkType',
    options: milkTypeOptions
  },
  {
    name: 'deliverySession',
    label: 'Delivery session',
    type: 'select',
    valuePath: 'deliverySession',
    options: [
      { value: 'MORNING', label: 'Morning' },
      { value: 'EVENING', label: 'Evening' },
      { value: 'BOTH', label: 'Morning and evening' }
    ]
  },
  { name: 'quantity', label: 'Quantity', type: 'number', valuePath: 'quantity', placeholder: '0.00' }
]

const subscriptionInput = {
  kind: 'object' as const,
  fields: {
    customerId: { kind: 'field' as const, field: 'customer' },
    milkType: { kind: 'field' as const, field: 'milkType' },
    deliverySession: { kind: 'field' as const, field: 'deliverySession' },
    quantity: { kind: 'field' as const, field: 'quantity', number: true }
  }
}

const subscriptionSelection = 'id customer { id username } milkType deliverySession quantity status createdAt updatedAt'

export const subscriptionCrud: CrudConfig = {
  update: {
    document: `mutation UpdateSubscription($id: ID!, $subscription: SubscriptionRequest!) { updateSubscription(id: $id, subscription: $subscription) { ${subscriptionSelection} } }`,
    resultKey: 'updateSubscription',
    variables: { id: { kind: 'record', path: 'id' }, subscription: subscriptionInput },
    fields: subscriptionFields
  },
  delete: {
    document: 'mutation DeleteSubscription($id: ID!) { deleteSubscription(id: $id) }',
    resultKey: 'deleteSubscription',
    variables: { id: { kind: 'record', path: 'id' } }
  },
  statusMutation: {
    document:
      'mutation UpdateSubscriptionStatus($id: ID!, $status: SubscriptionStatus!) { updateSubscriptionStatus(id: $id, status: $status) { id status updatedAt } }',
    resultKey: 'updateSubscriptionStatus',
    variables: {
      id: { kind: 'record', path: 'id' },
      status: { kind: 'field', field: 'status' }
    },
    fieldPath: 'status',
    inputField: 'status',
    displayInColumn: true,
    options: [
      { value: 'ACTIVE', label: 'Active' },
      { value: 'INACTIVE', label: 'Inactive' },
      { value: 'SUSPEND', label: 'On hold' }
    ]
  }
}

const invoiceSelection =
  'id userRole user { ... on Customer { id username } ... on Vendor { id username } } amountToPay amountPaid totalAmount paymentStatus fromDate toDate'

export const invoiceCrud: CrudConfig = {
  create: [
    {
      label: 'Generate customer invoice',
      document: `mutation GenerateCustomerInvoice($customer: ID!) { generateInvoiceForCustomer(customer: $customer) { ${invoiceSelection} } }`,
      resultKey: 'generateInvoiceForCustomer',
      variables: { customer: { kind: 'field', field: 'customer' } },
      fields: [
        {
          name: 'customer',
          label: 'Customer',
          type: 'select',
          optionsKey: 'customers',
          emptyLabel: 'Select a customer'
        }
      ]
    },
    {
      label: 'Generate vendor invoice',
      document: `mutation GenerateVendorInvoice($vendor: ID!) { generateInvoiceForVendor(vendor: $vendor) { ${invoiceSelection} } }`,
      resultKey: 'generateInvoiceForVendor',
      variables: { vendor: { kind: 'field', field: 'vendor' } },
      fields: [
        { name: 'vendor', label: 'Vendor', type: 'select', optionsKey: 'vendors', emptyLabel: 'Select a vendor' }
      ]
    }
  ],
  update: {
    document: `mutation RecordPayment($id: ID!, $amountPaid: BigDecimal!) { updateInvoicePayment(id: $id, amountPaid: $amountPaid) { ${invoiceSelection} } }`,
    resultKey: 'updateInvoicePayment',
    variables: {
      id: { kind: 'record', path: 'id' },
      amountPaid: { kind: 'field', field: 'amountPaid', number: true }
    },
    fields: [{ name: 'amountPaid', label: 'Payment received now', type: 'number', placeholder: '0.00' }]
  }
}

const vendorFields: CrudField[] = [
  { name: 'username', label: 'Full name', type: 'text', valuePath: 'username' },
  {
    name: 'contactNumber',
    label: 'Contact number',
    type: 'text',
    valuePath: 'contactNumber',
    maxLength: 10,
    placeholder: 'Up to 10 characters'
  },
  {
    name: 'password',
    label: 'Password (required for create and edit)',
    type: 'password',
    minLength: 6,
    maxLength: 100,
    placeholder: 'At least 6 characters'
  },
  {
    name: 'commissionPercentage',
    label: 'Commission percentage',
    type: 'number',
    valuePath: 'commissionPercentage',
    placeholder: '0.00'
  },
  {
    name: 'billingCycle',
    label: 'Billing cycle',
    type: 'select',
    valuePath: 'billingCycle',
    options: [
      { value: 'DAILY', label: 'Daily' },
      { value: 'WEEKLY', label: 'Weekly' },
      { value: 'MONTHLY', label: 'Monthly' }
    ]
  }
]

const vendorInput = {
  kind: 'object' as const,
  fields: {
    username: { kind: 'field' as const, field: 'username' },
    contactNumber: { kind: 'field' as const, field: 'contactNumber' },
    password: { kind: 'field' as const, field: 'password' },
    commissionPercentage: { kind: 'field' as const, field: 'commissionPercentage', number: true },
    userRole: { kind: 'literal' as const, value: 'VENDOR' },
    billingCycle: { kind: 'field' as const, field: 'billingCycle' }
  }
}

const vendorSelection = 'id username contactNumber accountStatus commissionPercentage billingCycle'

export const vendorCrud: CrudConfig = {
  create: [
    {
      document: `mutation SaveVendor($vendor: VendorRequest!) { saveVendor(vendor: $vendor) { ${vendorSelection} } }`,
      resultKey: 'saveVendor',
      variables: { vendor: vendorInput },
      fields: vendorFields
    }
  ],
  update: {
    document: `mutation UpdateVendor($id: ID!, $vendor: VendorRequest!) { updateVendor(id: $id, vendor: $vendor) { ${vendorSelection} } }`,
    resultKey: 'updateVendor',
    variables: { id: { kind: 'record', path: 'id' }, vendor: vendorInput },
    fields: vendorFields
  },
  statusMutation: {
    document:
      'mutation SetVendorStatus($id: ID!, $accountStatus: AccountStatus!) { updateVendorAccountStatus(id: $id, accountStatus: $accountStatus) { id username contactNumber accountStatus commissionPercentage billingCycle } }',
    resultKey: 'updateVendorAccountStatus',
    variables: {
      id: { kind: 'record', path: 'id' },
      accountStatus: { kind: 'field', field: 'accountStatus' }
    },
    fieldPath: 'accountStatus',
    inputField: 'accountStatus',
    options: [
      { value: 'ACTIVE', label: 'Active' },
      { value: 'INACTIVE', label: 'Inactive' },
      { value: 'SUSPEND', label: 'Suspended' }
    ]
  }
}

export const customerVendorLookups = [customerLookup, vendorLookup, streetLookup]
export const customerLookupOnly = [customerLookup]
