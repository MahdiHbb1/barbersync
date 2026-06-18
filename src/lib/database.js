import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import bcrypt from "bcryptjs";
import initSqlJs from "sql.js";

import { getDailyTimeSlots } from "./timeSlots.js";
import { demoUsers, seedBarbers, seedServices } from "./seed.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbFilePath = path.resolve(__dirname, "../db/barbersync.sqlite");
const schemaPath = path.resolve(__dirname, "../db/001_create_tables.sql");

const SQL = await initSqlJs({
  locateFile: (file) =>
    path.resolve(__dirname, "../../node_modules/sql.js/dist", file),
});

const database = fs.existsSync(dbFilePath)
  ? new SQL.Database(fs.readFileSync(dbFilePath))
  : new SQL.Database();

let inTransaction = false;

const persist = () => {
  fs.writeFileSync(dbFilePath, Buffer.from(database.export()));
};

const queryAll = (sql, params = []) => {
  const statement = database.prepare(sql);
  statement.bind(params);
  const rows = [];
  while (statement.step()) {
    rows.push(statement.getAsObject());
  }
  statement.free();
  return rows;
};

const queryOne = (sql, params = []) => queryAll(sql, params)[0] || null;

const run = (sql, params = []) => {
  database.run(sql, params);
  if (!inTransaction) {
    persist();
  }
};

const transaction = (callback) => {
  database.run("BEGIN TRANSACTION");
  try {
    inTransaction = true;
    const result = callback();
    inTransaction = false;
    database.run("COMMIT");
    persist();
    return result;
  } catch (error) {
    inTransaction = false;
    database.run("ROLLBACK");
    throw error;
  }
};

const normalizeDate = (value = new Date()) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    // Never throw on bad input; callers validate at the boundary and the
    // safe fallback is today's date.
    return new Date().toISOString().split("T")[0];
  }
  return date.toISOString().split("T")[0];
};

const addDays = (value, amount) => {
  const date = new Date(`${normalizeDate(value)}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().split("T")[0];
};

const readSchema = () => fs.readFileSync(schemaPath, "utf8");

const getUserRowByIdentifier = (identifier) =>
  queryOne(`SELECT * FROM users WHERE username = ? OR email = ? LIMIT 1`, [
    identifier,
    identifier,
  ]);

const ensureCustomerForUser = (userRow) => {
  const existing = queryOne(
    `SELECT customerId FROM customers WHERE userId = ? LIMIT 1`,
    [userRow.userId],
  );
  if (existing) {
    return existing.customerId;
  }

  run(`INSERT INTO customers (userId, nama, noHp) VALUES (?, ?, ?)`, [
    userRow.userId,
    userRow.nama,
    userRow.phone || null,
  ]);
  return (
    queryOne(
      `SELECT customerId AS id FROM customers WHERE userId = ? LIMIT 1`,
      [userRow.userId],
    )?.id || null
  );
};

const ensureSchema = () => {
  database.exec(readSchema());
  persist();
};

const ensureSeeded = () => {
  const userCount = queryOne(`SELECT COUNT(*) AS count FROM users`)?.count || 0;
  if (userCount > 0) {
    return;
  }

  transaction(() => {
    for (const user of demoUsers) {
      run(
        `INSERT INTO users (nama, username, email, phone, passwordHash, role, bookingsCount, lastActiveAt)
         VALUES (?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)`,
        [
          user.nama,
          user.username,
          user.email,
          user.phone,
          bcrypt.hashSync(user.password, 10),
          user.role,
        ],
      );
    }

    const userRow = getUserRowByIdentifier("user");
    if (userRow) {
      run(`INSERT INTO customers (userId, nama, noHp) VALUES (?, ?, ?)`, [
        userRow.userId,
        userRow.nama,
        userRow.phone,
      ]);
    }

    for (const barber of seedBarbers) {
      run(
        `INSERT INTO barbers (nama, username, noHp, isAvailableToday, status)
         VALUES (?, ?, ?, ?, ?)`,
        [
          barber.nama,
          barber.username,
          barber.noHp,
          barber.isAvailableToday,
          barber.status,
        ],
      );
    }

    for (const service of seedServices) {
      run(
        `INSERT INTO services (namaService, harga, deskripsi, durasi, isActive)
         VALUES (?, ?, ?, ?, 1)`,
        [service.namaService, service.harga, service.deskripsi, service.durasi],
      );
    }

    const today = normalizeDate();
    const slots = getDailyTimeSlots();
    const activeBarbers = queryAll(
      `SELECT barberId FROM barbers WHERE status = 'aktif'`,
    );
    for (const barber of activeBarbers) {
      for (const slot of slots) {
        run(
          `INSERT INTO schedules (barberId, tanggalJadwal, jamMulai, jamSelesai, status)
           VALUES (?, ?, ?, ?, 'tersedia')`,
          [barber.barberId, today, slot.startTime, slot.endTime],
        );
      }
    }

    const demoBookingDate = today;
    const demoSchedule = queryOne(
      `SELECT s.*, b.nama AS barberName FROM schedules s JOIN barbers b ON b.barberId = s.barberId WHERE s.tanggalJadwal = ? AND s.status = 'tersedia' ORDER BY s.barberId ASC, s.jamMulai ASC LIMIT 1`,
      [demoBookingDate],
    );
    const demoUser = getUserRowByIdentifier("user");
    const demoService = queryOne(
      `SELECT * FROM services WHERE namaService = 'Potong Rambut' LIMIT 1`,
    );
    if (demoUser && demoSchedule && demoService) {
      const customerId = ensureCustomerForUser(demoUser);
      run(
        `INSERT INTO bookings (
          bookingCode, customerId, serviceId, userId, barberId, scheduleId,
          tanggalBooking, jamBooking, nomorAntrian, statusBooking, jenisKedatangan,
          catatan, totalHarga
        ) VALUES (NULL, ?, ?, ?, ?, ?, ?, ?, 1, 'selesai', 'online', ?, ?)`,
        [
          customerId,
          demoService.serviceId,
          demoUser.userId,
          demoSchedule.barberId,
          demoSchedule.scheduleId,
          demoBookingDate,
          demoSchedule.jamMulai,
          null,
          demoService.harga,
        ],
      );
      const bookingId = queryOne(
        `SELECT MAX(bookingId) AS id FROM bookings`,
      )?.id;
      if (bookingId) {
        const bookingCode = `BK-${String(bookingId).padStart(4, "0")}`;
        run(`UPDATE bookings SET bookingCode = ? WHERE bookingId = ?`, [
          bookingCode,
          bookingId,
        ]);
        run(
          `UPDATE schedules SET status = 'penuh', bookingId = ? WHERE scheduleId = ?`,
          [bookingId, demoSchedule.scheduleId],
        );
      }
    }
  });
};

const ensureSchedulesForDate = (date = normalizeDate()) => {
  const targetDate = normalizeDate(date);
  const activeBarbers = queryAll(
    `SELECT b.barberId
     FROM barbers b
     LEFT JOIN barber_day_offs d
       ON d.barberId = b.barberId
      AND d.tanggalLibur = ?
     WHERE b.status = 'aktif'
       AND d.dayOffId IS NULL`,
    [targetDate],
  );
  const slots = getDailyTimeSlots();
  transaction(() => {
    for (const barber of activeBarbers) {
      for (const slot of slots) {
        run(
          `INSERT OR IGNORE INTO schedules (barberId, tanggalJadwal, jamMulai, jamSelesai, status)
           VALUES (?, ?, ?, ?, 'tersedia')`,
          [barber.barberId, targetDate, slot.startTime, slot.endTime],
        );
      }
    }
  });
};

const ensureDemoBookings = () => {
  const demoUser = getUserRowByIdentifier("user");
  if (!demoUser) {
    return;
  }

  const potongService = queryOne(
    `SELECT * FROM services WHERE namaService = 'Potong Rambut' LIMIT 1`,
  );
  const fadeService = queryOne(
    `SELECT * FROM services WHERE namaService = 'Fade Cream' LIMIT 1`,
  );
  if (!potongService || !fadeService) {
    return;
  }

  const today = normalizeDate();
  const tomorrow = addDays(today, 1);
  const dayAfterTomorrow = addDays(today, 2);
  const customerId = ensureCustomerForUser(demoUser);

  const charlie = queryOne(
    `SELECT * FROM barbers WHERE username = 'charlie' LIMIT 1`,
  );
  if (charlie) {
    const existingDayOff = queryOne(
      `SELECT dayOffId FROM barber_day_offs WHERE barberId = ? AND tanggalLibur = ? LIMIT 1`,
      [charlie.barberId, tomorrow],
    );
    if (!existingDayOff) {
      run(
        `INSERT INTO barber_day_offs (barberId, tanggalLibur, reason)
         VALUES (?, ?, ?)`,
        [charlie.barberId, tomorrow, "Libur demo"],
      );
    }
    run(
      `UPDATE schedules SET status = 'libur', bookingId = NULL, updatedAt = CURRENT_TIMESTAMP
       WHERE barberId = ? AND tanggalJadwal = ? AND bookingId IS NULL`,
      [charlie.barberId, tomorrow],
    );
  }

  ensureSchedulesForDate(tomorrow);
  ensureSchedulesForDate(dayAfterTomorrow);

  const demoBookings = [
    {
      barberUsername: "budi",
      date: tomorrow,
      time: "13:30",
      service: potongService,
      catatan: "Booking demo jam sibuk",
    },
    {
      barberUsername: "ahmad",
      date: dayAfterTomorrow,
      time: "15:30",
      service: fadeService,
      catatan: "Slot demo terisi",
    },
  ];

  for (const demoBooking of demoBookings) {
    const barber = queryOne(
      `SELECT * FROM barbers WHERE username = ? LIMIT 1`,
      [demoBooking.barberUsername],
    );
    if (!barber) continue;

    const alreadyBooked = queryOne(
      `SELECT bookingId FROM bookings
       WHERE barberId = ? AND tanggalBooking = ? AND jamBooking = ?
       LIMIT 1`,
      [barber.barberId, demoBooking.date, demoBooking.time],
    );
    if (alreadyBooked) continue;

    const schedule = queryOne(
      `SELECT * FROM schedules
       WHERE barberId = ? AND tanggalJadwal = ? AND jamMulai = ? AND status = 'tersedia'
       LIMIT 1`,
      [barber.barberId, demoBooking.date, demoBooking.time],
    );
    if (!schedule) continue;

    run(
      `INSERT INTO bookings (
        bookingCode, customerId, serviceId, userId, barberId, scheduleId,
        tanggalBooking, jamBooking, nomorAntrian, statusBooking, jenisKedatangan,
        catatan, totalHarga
      ) VALUES (NULL, ?, ?, ?, ?, ?, ?, ?, 1, 'menunggu', 'online', ?, ?)`,
      [
        customerId,
        demoBooking.service.serviceId,
        demoUser.userId,
        barber.barberId,
        schedule.scheduleId,
        demoBooking.date,
        demoBooking.time,
        demoBooking.catatan,
        Number(demoBooking.service.harga),
      ],
    );
    const bookingId = queryOne(
      `SELECT MAX(bookingId) AS id FROM bookings`,
    )?.id;
    if (bookingId) {
      const bookingCode = `BK-${String(bookingId).padStart(4, "0")}`;
      run(`UPDATE bookings SET bookingCode = ? WHERE bookingId = ?`, [
        bookingCode,
        bookingId,
      ]);
      run(
        `UPDATE schedules SET status = 'penuh', bookingId = ?, updatedAt = CURRENT_TIMESTAMP WHERE scheduleId = ?`,
        [bookingId, schedule.scheduleId],
      );
    }
  }
};

const ensurePaymentsBackfill = () => {
  const pending = queryAll(
    `SELECT bk.bookingId, bk.totalHarga, bk.statusBooking
     FROM bookings bk
     LEFT JOIN payments p ON p.bookingId = bk.bookingId
     WHERE p.paymentId IS NULL`,
  );
  if (pending.length === 0) {
    return;
  }

  const methods = ["tunai", "qris", "transfer", "ewallet"];
  transaction(() => {
    for (const booking of pending) {
      const statusPembayaran =
        booking.statusBooking === "selesai"
          ? "sudah_bayar"
          : booking.statusBooking === "dibatalkan"
            ? "dikembalikan"
            : "belum_bayar";
      const method = methods[Number(booking.bookingId) % methods.length];
      run(
        `INSERT OR IGNORE INTO payments (bookingId, jumlahBayar, metodePembayaran, statusPembayaran)
         VALUES (?, ?, ?, ?)`,
        [
          booking.bookingId,
          Number(booking.totalHarga) || 0,
          method,
          statusPembayaran,
        ],
      );
    }
  });
};

ensureSchema();
ensureSeeded();
ensureDemoBookings();
ensureSchedulesForDate();
ensurePaymentsBackfill();

export { database, queryAll, queryOne, run, transaction, normalizeDate };
