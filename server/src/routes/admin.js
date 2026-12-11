import express from 'express';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { Quotation } from '../models/Quotation.js';
import { Supplier } from '../models/Supplier.js';
import { User } from '../models/User.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticate, requireRole('admin'));

router.get('/overview', async (_req, res, next) => {
  try {
    const [orders, products, customerCount, supplierCount, quotationCount] = await Promise.all([
      Order.find().sort({ createdAt: -1 }).lean(),
      Product.find({ isActive: true }).lean(),
      User.countDocuments({ role: 'customer' }),
      Supplier.countDocuments({ isActive: true }),
      Quotation.countDocuments(),
    ]);

    const nonCancelledOrders = orders.filter((o) => o.status !== 'Cancelled');
    const totalRevenue = nonCancelledOrders.reduce(
      (sum, o) => sum + (o.pricingBreakdown?.grandTotal || 0),
      0
    );
    const totalHampersSold = nonCancelledOrders.reduce((sum, o) => sum + (o.quantity || 0), 0);

    const statusCounts = {};
    for (const o of orders) {
      statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;
    }

    const categoryMap = {};
    for (const p of products) {
      if (!categoryMap[p.category]) {
        categoryMap[p.category] = { category: p.category, count: 0, stock: 0 };
      }
      categoryMap[p.category].count += 1;
      categoryMap[p.category].stock += p.stock || 0;
    }

    const revenueByMonthMap = new Map();
    for (const o of nonCancelledOrders) {
      const dt = new Date(o.createdAt);
      const key = dt.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
      const prev = revenueByMonthMap.get(key) || { month: key, revenue: 0, orders: 0 };
      prev.revenue += o.pricingBreakdown?.grandTotal || 0;
      prev.orders += 1;
      revenueByMonthMap.set(key, prev);
    }

    const lowStockProducts = products
      .filter((p) => p.stock < 500)
      .sort((a, b) => a.stock - b.stock)
      .slice(0, 6);

    res.json({
      kpis: {
        totalRevenue: Math.round(totalRevenue),
        totalOrders: orders.length,
        pendingOrders: orders.filter((o) => o.status === 'Pending').length,
        totalHampersSold,
        activeProducts: products.length,
        totalCustomers: customerCount,
        totalSuppliers: supplierCount,
        totalQuotations: quotationCount,
      },
      charts: {
        ordersByStatus: Object.entries(statusCounts).map(([status, count]) => ({
          status,
          count,
        })),
        categoryInventory: Object.values(categoryMap),
        revenueByMonth: [...revenueByMonthMap.values()],
      },
      lowStockProducts,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/customers', async (_req, res, next) => {
  try {
    const [customers, orderStats, quoteStats] = await Promise.all([
      User.find({ role: 'customer' }).sort({ createdAt: -1 }).lean(),
      Order.aggregate([
        {
          $group: {
            _id: '$user',
            orderCount: { $sum: 1 },
            totalSpend: {
              $sum: {
                $cond: [{ $ne: ['$status', 'Cancelled'] }, '$pricingBreakdown.grandTotal', 0],
              },
            },
            totalHampers: {
              $sum: {
                $cond: [{ $ne: ['$status', 'Cancelled'] }, '$quantity', 0],
              },
            },
          },
        },
      ]),
      Quotation.aggregate([{ $group: { _id: '$user', quotationCount: { $sum: 1 } } }]),
    ]);

    const orderMap = new Map(orderStats.map((s) => [String(s._id), s]));
    const quoteMap = new Map(quoteStats.map((q) => [String(q._id), q]));

    const enriched = customers.map((c) => {
      const o = orderMap.get(String(c._id));
      const q = quoteMap.get(String(c._id));
      return {
        _id: c._id,
        name: c.name,
        email: c.email,
        companyName: c.companyName,
        phone: c.phone,
        gstin: c.gstin,
        createdAt: c.createdAt,
        orderCount: o?.orderCount || 0,
        totalSpend: Math.round(o?.totalSpend || 0),
        totalHampers: o?.totalHampers || 0,
        quotationCount: q?.quotationCount || 0,
      };
    });

    res.json({ customers: enriched });
  } catch (err) {
    next(err);
  }
});

export default router;
