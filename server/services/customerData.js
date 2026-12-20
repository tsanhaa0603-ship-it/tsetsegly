import Customer from '../models/Customer.js'
import Occasion from '../models/Occasion.js'
import Coupon from '../models/Coupon.js'
import Order from '../models/Order.js'

/* Бүртгэлийг бүрмөсөн устгана: профайл, календарь, хямдралын кодууд.
   Захиалгууд нягтлан бодох бүртгэлд хэрэгтэй тул үлдэнэ, зөвхөн бүртгэлээс салгана. */
export async function deleteCustomerData(customerId) {
  await Promise.all([
    Occasion.deleteMany({ customer: customerId }),
    Coupon.deleteMany({ customer: customerId, usedAt: null }),
    Coupon.updateMany({ customer: customerId }, { $unset: { customer: 1, occasion: 1 } }),
    Order.updateMany({ customer: customerId }, { $unset: { customer: 1 } }),
  ])
  await Customer.deleteOne({ _id: customerId })
}
