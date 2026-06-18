import { queryAll } from "../lib/database.js";
import { formatBookingCode } from "./bookingService.js";

export const getAdminOrders = () =>
  queryAll(
    `SELECT
       p.paymentId,
       p.jumlahBayar,
       p.metodePembayaran,
       p.statusPembayaran,
       p.createdAt AS paymentCreatedAt,
       bk.bookingId,
       bk.bookingCode,
       bk.jamBooking,
       bk.tanggalBooking,
       c.nama AS customerName,
       u.email AS userEmail,
       s.namaService AS serviceName,
       b.nama AS barberName
     FROM payments p
     JOIN bookings bk ON bk.bookingId = p.bookingId
     JOIN customers c ON c.customerId = bk.customerId
     LEFT JOIN users u ON u.userId = bk.userId
     JOIN services s ON s.serviceId = bk.serviceId
     LEFT JOIN barbers b ON b.barberId = bk.barberId
     ORDER BY p.createdAt DESC, p.paymentId DESC`,
  ).map((row) => {
    const code = row.bookingCode || formatBookingCode(row.bookingId);
    const method = String(row.metodePembayaran || "").toUpperCase();
    const isPaid = row.statusPembayaran === "sudah_bayar";
    const isPending = row.statusPembayaran === "belum_bayar";
    return {
      id: code,
      orderId: `TRX-${String(row.paymentId).padStart(4, "0")}`,
      bookingId: code,
      customer: row.customerName,
      customerName: row.customerName,
      userName: row.customerName,
      userEmail: row.userEmail || "",
      service: row.serviceName,
      serviceName: row.serviceName,
      barberName: row.barberName || "-",
      amount: Number(row.jumlahBayar),
      totalHarga: Number(row.jumlahBayar),
      payment: method,
      paymentMethod: method,
      metodePembayaran: method,
      time: row.jamBooking,
      date: row.tanggalBooking,
      createdAt: row.paymentCreatedAt,
      statusPembayaran: row.statusPembayaran,
      statusLabel: isPaid ? "Lunas" : isPending ? "Menunggu" : "Refund",
      statusClass: isPaid
        ? "bg-success/20 text-success border-success/30"
        : isPending
          ? "bg-warning/20 text-warning border-warning/30"
          : "bg-error/20 text-error border-error/30",
    };
  });

export const getAdminOrdersData = () => ({
  orders: getAdminOrders(),
});
