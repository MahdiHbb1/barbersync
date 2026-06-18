/***
 * @Author:xxx
 * @Date:2026-05-26 10:26:24
 * @LastModifiedBy:xxx
 * @Last Modified time:2026-05-26 10:26:24
 */

import { queryAll } from './src/lib/database.js';

const barbers = queryAll('SELECT * FROM barbers');
console.log('BARBERS:', JSON.stringify(barbers, null, 2));

const schedules = queryAll("SELECT * FROM schedules WHERE tanggalJadwal = '2026-05-27' LIMIT 10");
console.log('SCHEDULES 27 Mei:', JSON.stringify(schedules, null, 2));

const dayoffs = queryAll("SELECT * FROM barber_day_offs WHERE tanggalLibur = '2026-05-27'");
console.log('DAY OFFS 27 Mei:', JSON.stringify(dayoffs, null, 2));
