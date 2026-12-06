export type CustomerProfile = {
  id: string
  username: string
  contactNumber: string
  userRole: string
  accountStatus: string
  billingCycle: string
  streetId: string | null
}

export type CustomerProduct = { id: string; milkType: string; pricePerQuantity: string | number }
export type CustomerVendor = { username: string; contactNumber: string } | null
export type CustomerStreet = { streetName: string; vendor: CustomerVendor } | null
export type CustomerOrder = {
  id: string
  orderStatus: string
  createdAt: string
  deliveredBy: CustomerVendor
  orderMilks: { milkType: string; deliverySession: string; orderQuantity: string | number }[]
}
export type CustomerInvoice = {
  id: string
  totalAmount: string | number
  amountPaid: string | number
  amountToPay: string | number
  paymentStatus: string
  fromDate: string
  toDate: string
}
export type CustomerSubscription = {
  id: string
  milkType: string
  deliverySession: string
  quantity: string | number
  status: string
}
